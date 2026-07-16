import { describe, it, expect, beforeEach, vi } from "vitest";
import { applyTheme, THEME_STORAGE_KEY } from "@/lib/theme";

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
