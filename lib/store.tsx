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
import type { Page, PersistedState } from "./types";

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
  const [hydrated, setHydrated] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [nickname, setNicknameState] = useState(DEFAULT_NICKNAME);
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
      setAuthed(!!saved.authed);
    } else {
      setPages(seedPages());
    }
    setHydrated(true);
  }, []);

  // ---- persist ----
  useEffect(() => {
    if (!hydrated) return;
    try {
      const payload: PersistedState = { pages, nickname, authed };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      /* ignore quota / private-mode errors */
    }
  }, [hydrated, pages, nickname, authed]);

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

  const login = useCallback(() => setAuthed(true), []);
  const logout = useCallback(() => setAuthed(false), []);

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

  const askDelete = useCallback((id: string) => setConfirmId(id), []);
  const cancelDelete = useCallback(() => setConfirmId(null), []);

  const confirmTitle = pages.find((p) => p.id === confirmId)?.title ?? "";

  const value: Store = {
    hydrated,
    authed,
    nickname,
    pages,
    login,
    logout,
    createPage,
    updatePage,
    deletePage,
    setNickname,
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
