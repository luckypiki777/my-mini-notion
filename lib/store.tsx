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
import { supabase } from "./supabase";
import { pageRepo, type PagePatch, type PageRepo } from "./pageRepo";
import { profileRepo, type ProfileRepo, type ProfileUser } from "./profileRepo";

const DEFAULT_NICKNAME = "아이비";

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

  // auth
  login: () => void;
  logout: () => void;

  // pages
  createPage: (title?: string) => string;
  updatePage: (id: string, patch: PagePatch) => void;
  deletePage: (id: string) => void;

  // profile
  setNickname: (value: string) => void;
  saveProfile: (name: string) => Promise<boolean>;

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
  const [pages, setPages] = useState<Page[]>([]);
  const [pagesLoaded, setPagesLoaded] = useState(false);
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
        const name = await profile.loadOrCreateName(user);
        if (name) setNicknameState(name);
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
    (title?: string) => {
      const id = "p" + Date.now();
      const page: Page = {
        id,
        icon: "📄",
        title: (title || "").trim() || "제목 없음",
        content: "",
        updatedAt: Date.now(),
      };
      setPages((prev) => [page, ...prev]);
      showToast("새 글이 만들어졌어요");
      return id;
    },
    [showToast],
  );

  const updatePage = useCallback((id: string, patch: PagePatch) => {
    setPages((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  }, []);

  const deletePage = useCallback(
    (id: string) => {
      setPages((prev) => prev.filter((p) => p.id !== id));
      setConfirmId(null);
      showToast("글이 삭제되었어요");
    },
    [showToast],
  );

  const setNickname = useCallback((value: string) => setNicknameState(value), []);

  const saveProfile = useCallback(
    async (name: string) => {
      if (!userId) return false;
      const trimmed = name.trim();
      const ok = await profile
        .saveName(userId, trimmed || null)
        .catch(() => false);
      if (!ok) return false;
      setNicknameState(trimmed);
      return true;
    },
    [userId, profile],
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
    login,
    logout,
    createPage,
    updatePage,
    deletePage,
    setNickname,
    saveProfile,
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
