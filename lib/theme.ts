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

/**
 * 초기 테마 결정 규칙 (FR-005): 저장된 명시적 선호가 항상 우선하고,
 * 그 외 값·부재는 "선택 안 함"으로 취급한다.
 */
export function resolveInitialTheme(
  stored: string | null,
  systemDark: boolean,
): Theme {
  if (stored === "dark" || stored === "light") {
    return stored;
  }
  return systemDark ? "dark" : "light";
}

/**
 * 첫 페인트 전에 실행될 렌더링 차단 인라인 스크립트 (FR-007, layout.tsx <body> 최상단).
 * resolveInitialTheme과 같은 규칙을 구버전 브라우저도 안전한 문법으로 내장한다.
 */
export const themeInitScript = `(function () {
  var stored = null;
  try {
    stored = localStorage.getItem("${THEME_STORAGE_KEY}");
  } catch (e) {}
  var theme;
  if (stored === "dark" || stored === "light") {
    theme = stored;
  } else {
    var systemDark = false;
    try {
      systemDark =
        typeof matchMedia === "function" &&
        matchMedia("(prefers-color-scheme: dark)").matches;
    } catch (e) {}
    theme = systemDark ? "dark" : "light";
  }
  document.documentElement.setAttribute("data-theme", theme);
})();`;
