# UI Contract: Dark Mode Toggle

**Feature**: 003-dark-mode | **Date**: 2026-07-16

이 기능이 앱의 다른 부분(CSS·컴포넌트·저장소)과 맺는 계약. 구현·테스트는 이 계약을 기준으로 한다.

## C1. DOM 계약

| 항목 | 계약 |
| --- | --- |
| 속성 | `document.documentElement`의 `data-theme` |
| 값 | `"dark"` (다크) / `"light"` (라이트) |
| 설정 주체 | ① `layout.tsx` 인라인 스크립트(첫 페인트 전) ② `applyTheme()`(토글 시) |
| 소비 주체 | `app/globals.css`의 `html[data-theme="dark"]` 셀렉터 |

## C2. CSS 토큰 계약 (`app/globals.css`)

- `html[data-theme="dark"]` 블록은 **시맨틱 별칭만** 오버라이드한다:
  `--text-title` `--text-body` `--text-muted` `--text-faint` `--text-link`
  `--surface-page` `--surface-panel` `--surface-card` `--surface-hover` `--surface-active`
  `--surface-selected` `--border-default` `--border-strong`
  (값 표는 [research.md R2](../research.md) → 확정 시 DESIGN.md §3)
- 원시 토큰(`--nt-*`)·상태색·그림자·모션·타이포 토큰은 오버라이드하지 않는다.
- 컴포넌트/클래스는 표면·텍스트 색을 별칭으로만 참조한다. 이번에 토큰화되는 하드코딩:
  `.mn-slash` `.mn-nick` `.mn-recent`(globals.css), `ConfirmDialog` 카드,
  `app/my` 카드, `app/login` 카드 — 모두 `background: var(--surface-card)`.

## C3. 저장소 계약

| 항목 | 계약 |
| --- | --- |
| 키 | `localStorage["mininotion.theme"]` |
| 값 | `"light"` \| `"dark"` (평문, JSON 아님) |
| 읽기 규칙 | 두 값 외(부재 포함) → 저장 없음으로 간주, `prefers-color-scheme`으로 결정 |
| 쓰기 규칙 | 토글 클릭 시에만 기록; 예외 발생 시 무시(동작은 계속) |

## C4. `lib/theme.ts` 모듈 계약

```ts
export type Theme = "light" | "dark";
export const THEME_STORAGE_KEY = "mininotion.theme";

/** 저장값과 시스템 선호로 초기 테마를 결정하는 순수 함수 (FR-005) */
export function resolveInitialTheme(stored: string | null, systemDark: boolean): Theme;

/** DOM(data-theme) + localStorage에 테마를 적용/기록 (저장 실패는 무시) */
export function applyTheme(theme: Theme): void;

/** 첫 페인트 전 실행될 인라인 스크립트 소스 (layout.tsx <head>에 삽입) */
export const themeInitScript: string;
```

## C5. `ThemeToggle` 컴포넌트 계약 (FR-001·002·003·008)

| 항목 | 계약 |
| --- | --- |
| 위치 | `components/ThemeToggle.tsx`, 사이드바 푸터(마이페이지 행 위)에서 렌더 |
| 렌더 | 기존 DS `Button`(ghost·sm·fullWidth) 재사용, 이모지 아이콘 + 텍스트 라벨 |
| 라이트 상태 | 아이콘 `🌙`, 라벨 `다크모드`, `aria-pressed="false"` |
| 다크 상태 | 아이콘 `☀️`, 라벨 `라이트모드`, `aria-pressed="true"` |
| 접근 이름 | `aria-label`: `다크모드로 전환` / `라이트모드로 전환` |
| 클릭/Enter/Space | `applyTheme(반대 테마)` 호출 후 자신의 상태 갱신 |
| 하이드레이션 | mounted-gate — 마운트 전엔 라이트 기준 표시, 마운트 후 DOM 테마로 동기화 |

## C6. `app/layout.tsx` 계약 (FR-007)

- `<html lang="ko" suppressHydrationWarning>` — 인라인 스크립트가 `data-theme`을 먼저 설정하므로.
- `<body>` 이전(`<head>` 영역)에 `themeInitScript`를 `dangerouslySetInnerHTML`로 삽입 —
  첫 페인트 전에 동기 실행되어 깜빡임 0회(SC-005).
