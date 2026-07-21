"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { Page } from "./types";
import { normalizeIntro } from "./intro";
import { supabase } from "./supabase";
import { pageRepo, type PagePatch, type PageRepo } from "./pageRepo";
import { profileRepo, type ProfileRepo, type ProfileUser } from "./profileRepo";

const DEFAULT_NICKNAME = "아이비";

// 입력이 멈춘 뒤 이 시간이 지나면 자동 저장된다 (research R4).
export const SAVE_DEBOUNCE_MS = 800;

// 스토어가 사용하는 인증 표면만 구조적으로 요구 — 실제 supabase.auth가 이
// 타입을 만족하고, 테스트는 같은 모양의 fake를 주입한다.
export interface AuthSession {
  user: ProfileUser;
}

export interface AuthApi {
  getSession(): Promise<{ data: { session: AuthSession | null } }>;
  onAuthStateChange(
    callback: (event: string, session: AuthSession | null) => void,
  ): { data: { subscription: { unsubscribe: () => void } } };
  signInWithOAuth(options: {
    provider: "google";
    options: { redirectTo: string };
  }): Promise<unknown>;
  signOut(): Promise<unknown>;
}

interface Store {
  hydrated: boolean;
  authed: boolean;
  email: string | null;
  nickname: string;
  pages: Page[];
  /** 자동 저장 진행 중 여부 (문서 화면의 저장 인디케이터용) */
  saving: boolean;

  // auth
  login: () => void;
  logout: () => void;

  // pages
  createPage: (title?: string) => Promise<string | null>;
  updatePage: (id: string, patch: PagePatch) => void;
  deletePage: (id: string) => Promise<void>;

  // profile
  setNickname: (value: string) => void;
  introduction: string;
  setIntroduction: (value: string) => void;
  saveProfile: (name: string, introduction: string) => Promise<boolean>;
  /** 프로필 이미지 공개 URL 뒷부분(profile.image_path) — 없으면 null */
  imagePath: string | null;
  updateProfileImage: (file: File) => Promise<boolean>;

  // sidebar (세션 내 UI 상태 — localStorage 비영속)
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;

  // toast
  toast: string | null;
  showToast: (msg: string) => void;

  // delete confirmation
  confirmId: string | null;
  confirmTitle: string;
  askDelete: (id: string) => void;
  cancelDelete: () => void;
}

const StoreContext = createContext<Store | null>(null);

interface StoreProviderProps {
  children: ReactNode;
  /** 글 데이터 접근 계층 — 테스트에서 인메모리 fake 주입 (기본: Supabase) */
  repo?: PageRepo;
  /** 인증 표면 — 테스트에서 fake 세션 주입 (기본: supabase.auth) */
  auth?: AuthApi;
  /** 프로필(닉네임) 접근 계층 (기본: Supabase) */
  profile?: ProfileRepo;
}

export function StoreProvider({
  children,
  repo = pageRepo,
  auth = supabase.auth,
  profile = profileRepo,
}: StoreProviderProps) {
  const [authReady, setAuthReady] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [email, setEmail] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [nickname, setNicknameState] = useState(DEFAULT_NICKNAME);
  const [introduction, setIntroductionState] = useState("");
  const [imagePath, setImagePathState] = useState<string | null>(null);
  const [pages, setPages] = useState<Page[]>([]);
  const [pagesLoaded, setPagesLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 1900);
  }, []);

  useEffect(
    () => () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    },
    [],
  );

  // ---- profile (auth.users 1:1, 닉네임) ----
  const loadedProfileFor = useRef<string | null>(null);

  const loadProfile = useCallback(
    async (user: ProfileUser) => {
      if (loadedProfileFor.current === user.id) return;
      loadedProfileFor.current = user.id;
      try {
        const data = await profile.loadOrCreateProfile(user);
        if (data.name) setNicknameState(data.name);
        setIntroductionState(data.introduction ?? "");
        setImagePathState(data.imagePath ?? null);
      } catch {
        loadedProfileFor.current = null;
      }
    },
    [profile],
  );

  // ---- auth session ----
  useEffect(() => {
    let disposed = false;
    const apply = (session: AuthSession | null) => {
      setAuthed(!!session);
      setEmail(session?.user.email ?? null);
      setUserId(session?.user.id ?? null);
      if (session) void loadProfile(session.user);
      else loadedProfileFor.current = null;
    };
    void auth.getSession().then(({ data: { session } }) => {
      if (disposed) return;
      apply(session);
      setAuthReady(true);
    });
    const {
      data: { subscription },
    } = auth.onAuthStateChange((_event, session) => {
      if (!disposed) apply(session);
    });
    return () => {
      disposed = true;
      subscription.unsubscribe();
    };
  }, [auth, loadProfile]);

  // ---- pages: 세션 사용자의 글 목록 로드 (본인 글 스코프는 RLS가 보장) ----
  /* eslint-disable react-hooks/set-state-in-effect -- 세션(외부 시스템) 변화에 맞춰
     목록을 초기화·재로드하는 구독 패턴: 로그아웃 시 동기 리셋이 불가피하다 */
  useEffect(() => {
    if (!userId) {
      setPages([]);
      setPagesLoaded(false);
      return;
    }
    let cancelled = false;
    setPagesLoaded(false);
    repo
      .listPages()
      .then((list) => {
        if (cancelled) return;
        setPages(list);
        setPagesLoaded(true);
      })
      .catch(() => {
        if (cancelled) return;
        setPagesLoaded(true);
        showToast("글 목록을 불러오지 못했어요");
      });
    return () => {
      cancelled = true;
    };
  }, [userId, repo, showToast]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const hydrated = authReady && (!authed || pagesLoaded);

  const login = useCallback(() => {
    void auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin },
    });
  }, [auth]);
  const logout = useCallback(() => {
    void auth.signOut();
  }, [auth]);

  const createPage = useCallback(
    async (title?: string) => {
      if (!userId) return null;
      try {
        const page = await repo.createPage(title ?? "", userId);
        setPages((prev) => [page, ...prev]);
        showToast("새 글이 만들어졌어요");
        return page.id;
      } catch {
        showToast("글을 만들지 못했어요");
        return null;
      }
    },
    [userId, repo, showToast],
  );

  // ---- 자동 저장: 낙관적 로컬 반영 + 페이지별 디바운스 ----
  const pendingSaves = useRef(
    new Map<string, { patch: PagePatch; timer: ReturnType<typeof setTimeout> }>(),
  );
  const inflightSaves = useRef(0);

  const flushSave = useCallback(
    (id: string, patch: PagePatch) => {
      inflightSaves.current += 1;
      setSaving(true);
      void repo
        .updatePage(id, patch)
        .catch(() => showToast("저장에 실패했어요"))
        .finally(() => {
          inflightSaves.current -= 1;
          if (inflightSaves.current === 0) setSaving(false);
        });
    },
    [repo, showToast],
  );

  const updatePage = useCallback(
    (id: string, patch: PagePatch) => {
      setPages((prev) =>
        prev.map((p) => (p.id === id ? { ...p, ...patch } : p)),
      );
      const pending = pendingSaves.current.get(id);
      if (pending) clearTimeout(pending.timer);
      const merged = { ...pending?.patch, ...patch };
      const timer = setTimeout(() => {
        pendingSaves.current.delete(id);
        flushSave(id, merged);
      }, SAVE_DEBOUNCE_MS);
      pendingSaves.current.set(id, { patch: merged, timer });
    },
    [flushSave],
  );

  // 언마운트 시 대기 중 타이머 정리 (테스트·페이지 전환 안전망)
  useEffect(() => {
    const saves = pendingSaves.current;
    return () => {
      for (const { timer } of saves.values()) clearTimeout(timer);
    };
  }, []);

  const deletePage = useCallback(
    async (id: string) => {
      setConfirmId(null);
      try {
        await repo.deletePage(id);
        setPages((prev) => prev.filter((p) => p.id !== id));
        showToast("글이 삭제되었어요");
      } catch {
        // 삭제 실패 — 글은 보존하고 알림만 (FR-009)
        showToast("삭제에 실패했어요");
      }
    },
    [repo, showToast],
  );

  const setNickname = useCallback((value: string) => setNicknameState(value), []);
  const setIntroduction = useCallback(
    (value: string) => setIntroductionState(value),
    [],
  );

  const saveProfile = useCallback(
    async (name: string, intro: string) => {
      if (!userId) return false;
      const trimmed = name.trim();
      const normalizedIntro = normalizeIntro(intro);
      const ok = await profile
        .saveProfile(userId, {
          name: trimmed || null,
          introduction: normalizedIntro,
        })
        .catch(() => false);
      if (!ok) return false;
      setNicknameState(trimmed);
      setIntroductionState(normalizedIntro ?? "");
      return true;
    },
    [userId, profile],
  );

  const updateProfileImage = useCallback(
    async (file: File) => {
      if (!userId) return false;
      try {
        const path = await profile.saveProfileImage(userId, file, imagePath);
        setImagePathState(path);
        return true;
      } catch {
        return false;
      }
    },
    [userId, profile, imagePath],
  );

  const toggleSidebar = useCallback(
    () => setSidebarCollapsed((prev) => !prev),
    [],
  );

  const askDelete = useCallback((id: string) => setConfirmId(id), []);
  const cancelDelete = useCallback(() => setConfirmId(null), []);

  const confirmTitle = pages.find((p) => p.id === confirmId)?.title ?? "";

  const value: Store = {
    hydrated,
    authed,
    email,
    nickname,
    pages,
    saving,
    login,
    logout,
    createPage,
    updatePage,
    deletePage,
    setNickname,
    introduction,
    setIntroduction,
    saveProfile,
    imagePath,
    updateProfileImage,
    sidebarCollapsed,
    toggleSidebar,
    toast,
    showToast,
    confirmId,
    confirmTitle,
    askDelete,
    cancelDelete,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used within a StoreProvider");
  return ctx;
}
