export type Theme = "light" | "dark";

export const THEME_STORAGE_KEY = "mininotion.theme";

/**
 * 테마를 DOM(`html[data-theme]`, 단일 진실)과 localStorage에 적용한다.
 * 저장이 불가능한 환경(사생활 보호 모드 등)에서도 세션 내 전환은 유지된다.
 */
export function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // 저장 실패는 무시 — 다음 방문 시 기본 규칙(FR-005)으로 되돌아간다
  }
}
