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
import type { User } from "@supabase/supabase-js";
import type { Page, PersistedState } from "./types";
import { normalizeIntro } from "./intro";
import { supabase } from "./supabase";

const STORAGE_KEY = "mininotion.v2";
const DEFAULT_NICKNAME = "아이비";

function seedPages(): Page[] {
  const now = Date.now();
  return [
    {
      id: "p1",
      icon: "📄",
      title: "회의 노트",
      content: "- 다음 스프린트 범위 확정\n- 디자인 리뷰 수요일 오후\n- QA 일정 공유하기",
      updatedAt: now - 3600e3,
    },
    {
      id: "p2",
      icon: "🎯",
      title: "이번 주 할 일",
      content: "1. PRD 검토\n2. 구글 로그인 연동 테스트\n3. 무료 배포 준비",
      updatedAt: now - 7200e3,
    },
    {
      id: "p3",
      icon: "📚",
      title: "읽을거리",
      content: "노션 API 문서, 무료 호스팅 비교 글, 슬래시 명령 UX 사례",
      updatedAt: now - 86400e3,
    },
  ];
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
  updatePage: (id: string, patch: Partial<Pick<Page, "title" | "content">>) => void;
  deletePage: (id: string) => void;

  // profile
  setNickname: (value: string) => void;
  introduction: string;
  setIntroduction: (value: string) => void;
  saveProfile: (name: string, introduction: string) => Promise<boolean>;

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

export function StoreProvider({ children }: { children: ReactNode }) {
  const [localHydrated, setLocalHydrated] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [email, setEmail] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [nickname, setNicknameState] = useState(DEFAULT_NICKNAME);
  const [introduction, setIntroductionState] = useState("");
  const [pages, setPages] = useState<Page[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ---- hydrate from localStorage (client only) ----
  useEffect(() => {
    let saved: Partial<PersistedState> | null = null;
    try {
      saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    } catch {
      saved = null;
    }
    if (saved && Array.isArray(saved.pages)) {
      setPages(saved.pages);
      setNicknameState(saved.nickname || DEFAULT_NICKNAME);
    } else {
      setPages(seedPages());
    }
    setLocalHydrated(true);
  }, []);

  // ---- Supabase profile (auth.users 1:1 profile) ----
  const loadedProfileFor = useRef<string | null>(null);

  const loadProfile = useCallback(async (user: User) => {
    if (loadedProfileFor.current === user.id) return;
    loadedProfileFor.current = user.id;
    const { data, error } = await supabase
      .from("profile")
      .select("name, introduction")
      .eq("user_id", user.id)
      .maybeSingle();
    if (error) {
      loadedProfileFor.current = null;
      return;
    }
    if (data) {
      if (data.name) setNicknameState(data.name);
      setIntroductionState(data.introduction ?? "");
      return;
    }
    // DB 트리거가 프로필을 만들기 전에 가입한 계정 대비: 구글 표시 이름으로 생성
    const meta = user.user_metadata as Record<string, unknown>;
    const displayName =
      (typeof meta.full_name === "string" && meta.full_name) ||
      (typeof meta.name === "string" && meta.name) ||
      user.email?.split("@")[0] ||
      null;
    const { data: created } = await supabase
      .from("profile")
      .upsert({ user_id: user.id, name: displayName }, { onConflict: "user_id" })
      .select("name")
      .single();
    if (created?.name) setNicknameState(created.name);
  }, []);

  // ---- Supabase auth session ----
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setAuthed(!!session);
      setEmail(session?.user.email ?? null);
      setUserId(session?.user.id ?? null);
      if (session) void loadProfile(session.user);
      setAuthReady(true);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setAuthed(!!session);
      setEmail(session?.user.email ?? null);
      setUserId(session?.user.id ?? null);
      if (session) void loadProfile(session.user);
      else loadedProfileFor.current = null;
    });
    return () => subscription.unsubscribe();
  }, [loadProfile]);

  const hydrated = localHydrated && authReady;

  // ---- persist ----
  useEffect(() => {
    if (!hydrated) return;
    try {
      const payload: PersistedState = { pages, nickname };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      /* ignore quota / private-mode errors */
    }
  }, [hydrated, pages, nickname]);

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

  const login = useCallback(() => {
    void supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin },
    });
  }, []);
  const logout = useCallback(() => {
    void supabase.auth.signOut();
  }, []);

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

  const updatePage = useCallback(
    (id: string, patch: Partial<Pick<Page, "title" | "content">>) => {
      setPages((prev) =>
        prev.map((p) =>
          p.id === id ? { ...p, ...patch, updatedAt: Date.now() } : p,
        ),
      );
    },
    [],
  );

  const deletePage = useCallback(
    (id: string) => {
      setPages((prev) => prev.filter((p) => p.id !== id));
      setConfirmId(null);
      showToast("글이 삭제되었어요");
    },
    [showToast],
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
      const { error } = await supabase
        .from("profile")
        .upsert(
          { user_id: userId, name: trimmed || null, introduction: normalizedIntro },
          { onConflict: "user_id" },
        );
      if (error) return false;
      setNicknameState(trimmed);
      setIntroductionState(normalizedIntro ?? "");
      return true;
    },
    [userId],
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
    introduction,
    setIntroduction,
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
