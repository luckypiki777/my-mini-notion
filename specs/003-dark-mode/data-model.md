# Data Model: Dark Mode Toggle

**Feature**: 003-dark-mode | **Date**: 2026-07-16

## Entity: Theme Preference (테마 선호)

사용자가 명시적으로 선택한 화면 모드. 이 기능의 유일한 영속 데이터.

| 속성 | 값 | 설명 |
| --- | --- | --- |
| 저장소 | `localStorage` (브라우저 단위) | 계정/서버 저장 없음 (Clarification 확정) |
| 키 | `mininotion.theme` | 기존 `mininotion.*` 네임스페이스 관례 |
| 값 | `"light"` \| `"dark"` (평문 문자열) | 그 외 값·부재는 "선택 안 함"으로 취급 |
| 쓰기 시점 | 토글 클릭 시에만 | 시스템 기본값으로 표시 중일 때는 기록하지 않음 |

## TypeScript 타입 (`lib/theme.ts`)

```ts
type Theme = "light" | "dark";
```

## 런타임 상태: 적용된 테마 (Applied Theme)

| 위치 | 값 | 역할 |
| --- | --- | --- |
| `document.documentElement.dataset.theme` | `"light"` \| `"dark"` | **단일 진실(source of truth)** — CSS `html[data-theme="dark"]` 셀렉터가 이 값으로 전 화면을 전환 |
| `ThemeToggle` 로컬 state | `Theme` | 아이콘·aria 표시용 미러 (mounted-gate 후 DOM과 동기화) |

## 상태 전이 (State Transitions)

```text
[페이지 로드]
  저장값 "dark"  ──────────────────────────▶ 다크 적용
  저장값 "light" ──────────────────────────▶ 라이트 적용
  저장값 없음/그 외 ─ 시스템 다크 선호? ─ 예 ─▶ 다크 적용   (저장하지 않음)
                                └───── 아니오 ▶ 라이트 적용 (저장하지 않음)

[토글 클릭]
  라이트 ──▶ 다크  : dataset.theme="dark"  + localStorage="dark"
  다크  ──▶ 라이트 : dataset.theme="light" + localStorage="light"
```

- 결정 로직은 순수 함수 `resolveInitialTheme(stored: string | null, systemDark: boolean): Theme`으로 고정.
- 저장 실패(사생활 보호 모드 등)는 무시하고 세션 내 전환은 유지한다 (스펙 Edge Case).

## 검증 규칙

- 읽기: `"light"`/`"dark"` 외의 저장값은 `null`(선택 안 함)과 동일하게 처리 (FR-005).
- 쓰기: `Theme` 타입 값만 기록 — TypeScript로 컴파일 타임 보장.
