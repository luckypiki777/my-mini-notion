import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  applyTheme,
  resolveInitialTheme,
  themeInitScript,
  THEME_STORAGE_KEY,
} from "@/lib/theme";

describe("applyTheme", () => {
  beforeEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset.theme;
  });

  it("sets html data-theme to dark", () => {
    applyTheme("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
  });

  it("sets html data-theme to light", () => {
    applyTheme("light");
    expect(document.documentElement.dataset.theme).toBe("light");
  });

  it("stores the chosen theme in localStorage", () => {
    applyTheme("dark");
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
  });

  it("keeps the DOM theme applied even when storage writes fail", () => {
    // 사생활 보호 모드 등 저장 불가 환경은 jsdom에서 재현할 수 없어
    // setItem 실패만 스텁으로 흉내낸다 (spec Edge Case: 세션 내 전환은 유지).
    const setItem = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new Error("QuotaExceededError");
      });
    try {
      applyTheme("dark");
      expect(document.documentElement.dataset.theme).toBe("dark");
    } finally {
      setItem.mockRestore();
    }
  });
});

describe("resolveInitialTheme", () => {
  it("returns the stored dark preference", () => {
    expect(resolveInitialTheme("dark", false)).toBe("dark");
  });

  it("returns the stored light preference even when the system prefers dark", () => {
    expect(resolveInitialTheme("light", true)).toBe("light");
  });

  it("treats an unknown stored value as no preference", () => {
    expect(resolveInitialTheme("banana", false)).toBe("light");
  });

  it("follows a dark system preference when nothing is stored", () => {
    expect(resolveInitialTheme(null, true)).toBe("dark");
  });

  it("follows a light system preference when nothing is stored", () => {
    expect(resolveInitialTheme(null, false)).toBe("light");
  });
});

describe("themeInitScript", () => {
  beforeEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset.theme;
  });

  it("applies the stored theme to html before paint", () => {
    localStorage.setItem(THEME_STORAGE_KEY, "dark");
    new Function(themeInitScript)();
    expect(document.documentElement.dataset.theme).toBe("dark");
  });

  it("falls back to light when nothing is stored", () => {
    new Function(themeInitScript)();
    expect(document.documentElement.dataset.theme).toBe("light");
  });

  it("does not throw when storage access is blocked", () => {
    // 사생활 보호 모드의 SecurityError를 스텁으로 재현 (jsdom에서 유일한 방법)
    const getItem = vi
      .spyOn(Storage.prototype, "getItem")
      .mockImplementation(() => {
        throw new Error("SecurityError");
      });
    try {
      expect(() => new Function(themeInitScript)()).not.toThrow();
      expect(document.documentElement.dataset.theme).toBe("light");
    } finally {
      getItem.mockRestore();
    }
  });

  it("follows the dark system preference when nothing is stored", () => {
    // jsdom은 matchMedia를 구현하지 않아 스텁이 불가피하다 — 결정 규칙 자체는
    // resolveInitialTheme 순수 함수 테스트가 담보하고, 여기서는 연결만 확인한다.
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: query === "(prefers-color-scheme: dark)",
    }));
    try {
      new Function(themeInitScript)();
      expect(document.documentElement.dataset.theme).toBe("dark");
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("prefers the stored theme over the system preference", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    try {
      localStorage.setItem(THEME_STORAGE_KEY, "light");
      new Function(themeInitScript)();
      expect(document.documentElement.dataset.theme).toBe("light");
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("falls back to light when matchMedia is unavailable", () => {
    // jsdom 기본 상태 = matchMedia 부재. 스크립트가 예외 없이 라이트로 동작해야 한다.
    new Function(themeInitScript)();
    expect(document.documentElement.dataset.theme).toBe("light");
  });
});
