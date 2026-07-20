# Tasks: Dark Mode Toggle

**Input**: Design documents from `/specs/003-dark-mode/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/theme-contract.md, quickstart.md

**Tests**: MANDATORY per Constitution v1.0.0 Principle I (Test-Driven Development). Every unit of production code MUST have a test that is written and watched failing (RED) before implementation. Test tasks below are required, not optional, and MUST precede the implementation tasks they cover.

> **CSS 예외 참고**: `globals.css`의 토큰/셀렉터 변경은 jsdom이 CSS 변수 캐스케이드를 해석하지 못해
> 단위 테스트가 불가능하다(순수 선언 구성). 로직(테마 결정·적용·토글)은 전부 TDD로 커버하고,
> CSS의 시각 효과는 기존 테스트 그린 유지 + quickstart.md 수동 시나리오 + 대비 검증으로 확인한다.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

Next.js App Router 단일 프로젝트 (plan.md 구조): `app/`, `components/`, `lib/` at repository root. 테스트는 대상 파일 옆에 콜로케이션.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: 기준선 확보 — 이후 RED 관찰이 "기능 부재" 때문임을 보장

- [x] T001 기준선 그린 확인: `npm test`와 `npm run lint`를 실행해 기존 33개 테스트 통과·무경고를 관찰 (증거 기록)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: 별칭 오버라이드가 전 화면에 효과를 내기 위한 전제 — 하드코딩 표면 토큰화 + 다크 토큰 블록 (research R2·R3, contracts C2)

**⚠️ CRITICAL**: US1이 "앱 전체" 전환(FR-002)을 충족하려면 이 페이즈가 먼저 완료되어야 한다

- [x] T002 [P] `app/globals.css`의 `.mn-slash`·`.mn-nick`·`.mn-recent`에서 `background: #fff` → `background: var(--surface-card)` 치환 (라이트 모드 동일 색 — 시각 변화 없음)
- [x] T003 [P] `components/ConfirmDialog.tsx` 카드 `background: "#fff"` → `"var(--surface-card)"` 치환
- [x] T004 [P] `app/my/page.tsx`·`app/login/page.tsx` 카드 `background: "#fff"` → `"var(--surface-card)"` 치환
- [x] T005 `app/globals.css`에 `html[data-theme="dark"]` 시맨틱 별칭 오버라이드 블록 추가 (research.md R2 표의 13개 별칭 값) **+ 같은 커밋에서 `DESIGN.md` §3에 다크 팔레트 표 추가** (헌법 원칙 II)
- [x] T006 회귀 확인: `npm test`·`npm run lint` 그린 유지 관찰, `npm run dev`로 라이트 모드 외관이 기존과 동일한지 확인 (quickstart.md 회귀 포인트)

**Checkpoint**: DevTools에서 `document.documentElement.dataset.theme = "dark"` 수동 설정 시 전 화면이 다크로 보이면 준비 완료

---

## Phase 3: User Story 1 - Toggle dark mode from the sidebar (Priority: P1) 🎯 MVP

**Goal**: 사이드바 해/달 아이콘 버튼 클릭으로 앱 전체가 라이트 ↔ 다크 즉시 전환 (FR-001·002·003·008)

**Independent Test**: 토글 클릭 → 전 화면 다크 전환 + 아이콘 ☀️ 변경, 재클릭 → 라이트 복귀 (quickstart 시나리오 1·2)

### Tests for User Story 1 (MANDATORY — write FIRST, watch them FAIL) ⚠️

> **NOTE: Per Constitution Principle I, write these tests FIRST and confirm they FAIL (RED) before any implementation task in this story.**

- [x] T007 [P] [US1] `lib/theme.test.ts` 신규 — `applyTheme` 단위 테스트: `"dark"` 적용 시 `document.documentElement.dataset.theme === "dark"` + `localStorage["mininotion.theme"] === "dark"`, `"light"`도 동일, localStorage 예외 발생 시에도 DOM 적용은 유지 (jsdom 실제 DOM·localStorage 사용, 모킹 없음). RED 관찰
- [x] T008 [P] [US1] `components/ThemeToggle.test.tsx` 신규 — RTL 테스트: 라이트 상태 렌더(🌙 아이콘·`다크모드` 라벨·`aria-pressed="false"`·접근 이름 `다크모드로 전환`), 클릭 → `html[data-theme]="dark"` + ☀️·`라이트모드`·`aria-pressed="true"`, 재클릭 → 라이트 복귀, `<button>`으로 렌더(키보드 접근). RED 관찰
- [x] T009 [P] [US1] `components/Sidebar.test.tsx` 신규 — 사이드바 푸터에 테마 토글 버튼이 렌더되는지 확인 (`next/navigation`은 jsdom에 없어 최소 모킹 — 모킹 정책상 불가피한 프레임워크 경계, 테스트 내 주석으로 사유 명시; store는 실제 `StoreProvider` 사용). RED 관찰

### Implementation for User Story 1

- [x] T010 [US1] `lib/theme.ts` 신규 — `Theme` 타입, `THEME_STORAGE_KEY = "mininotion.theme"`, `applyTheme()` 최소 구현 (contracts C4) → T007 GREEN 관찰
- [x] T011 [US1] `components/ThemeToggle.tsx` 신규 — DS `Button`(ghost·sm·fullWidth) 재사용, 이모지 아이콘+라벨, `aria-pressed`/`aria-label`, mounted-gate 하이드레이션 처리 (contracts C5) → T008 GREEN 관찰
- [x] T012 [US1] `components/Sidebar.tsx` 수정 — 푸터(마이페이지 행 위)에 `<ThemeToggle />` 배치 → T009 GREEN 관찰, 전체 `npm test` 그린 확인
- [x] T013 [US1] `DESIGN.md` §6.5 합성 컴포넌트 표에 ThemeToggle 행 추가 (같은 커밋 — 헌법 원칙 II)

**Checkpoint**: quickstart 시나리오 1·2 수동 확인 — MVP 완성 (세션 내 전환 동작)

---

## Phase 4: User Story 2 - Theme preference persists (Priority: P2)

**Goal**: 선택한 테마가 새로고침·재방문 후에도 깜빡임 없이 유지 (FR-004·007)

**Independent Test**: 다크 전환 → 새로고침 → 다크로 로드, 라이트 깜빡임 없음 (quickstart 시나리오 3)

### Tests for User Story 2 (MANDATORY — write FIRST, watch them FAIL) ⚠️

- [x] T014 [P] [US2] `lib/theme.test.ts` 확장 — `resolveInitialTheme` 저장값 우선 케이스: `("dark", *)→"dark"`, `("light", *)→"light"`, 잘못된 값(`"banana"`)은 저장 없음으로 취급 (순수 함수, 모킹 없음). RED 관찰
- [x] T015 [P] [US2] `lib/theme.test.ts` 확장 — `themeInitScript` 실행 테스트: jsdom에서 `new Function(themeInitScript)()` 실행 시 localStorage 저장값이 `html[data-theme]`에 반영, localStorage 접근 불가 시에도 예외 없이 동작. RED 관찰
- [x] T016 [US2] `lib/theme.ts` 확장 — `resolveInitialTheme(stored, systemDark)` 시그니처 도입·저장값 우선 로직 + `themeInitScript` 상수(저장값 읽기, try/catch) 구현 → T014·T015 GREEN 관찰
- [x] T017 [US2] `app/layout.tsx` 수정 — `<html lang="ko" suppressHydrationWarning>` + `<head>`에 `themeInitScript` 인라인 삽입 (contracts C6), `npm run dev`로 quickstart 시나리오 3(새로고침 유지·깜빡임 없음) 관찰

**Checkpoint**: US1 + US2 — 전환·유지 모두 동작, 깜빡임 0회

---

## Phase 5: User Story 3 - First visit follows the device setting (Priority: P3)

**Goal**: 저장된 선호가 없으면 기기(OS) 화면 모드를 따르고, 명시적 선택이 항상 우선 (FR-005)

**Independent Test**: 저장값 삭제 + OS 다크 → 다크로 로드; OS 라이트 → 라이트; 저장값 있으면 OS 무시 (quickstart 시나리오 4·5)

### Tests for User Story 3 (MANDATORY — write FIRST, watch them FAIL) ⚠️

- [x] T018 [P] [US3] `lib/theme.test.ts` 확장 — `resolveInitialTheme` 시스템 선호 케이스: `(null, true)→"dark"`, `(null, false)→"light"`, `("light", true)→"light"`(명시 선택 우선). RED 관찰
- [x] T019 [P] [US3] `lib/theme.test.ts` 확장 — `themeInitScript` 저장값 부재 시: `window.matchMedia` 스텁 주입 후 스크립트 실행 → 시스템 다크면 `data-theme="dark"`, `matchMedia` 부재 시 라이트 폴백 (jsdom 미구현 API라 스텁 불가피 — 규칙 자체는 T018 순수 함수가 담보). RED 관찰
- [x] T020 [US3] `lib/theme.ts` 확장 — `resolveInitialTheme` systemDark 분기 + `themeInitScript`에 `prefers-color-scheme` 폴백 반영 → T018·T019 GREEN 관찰, 전체 `npm test` 그린

**Checkpoint**: 세 스토리 모두 독립적으로 검증 가능

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: 품질 게이트·접근성·문서 마무리

- [x] T021 [P] 다크 팔레트 대비 검증 (SC-003): research.md R2 값의 텍스트/배경 조합 WCAG AA 계산·확인, 미달 시 값 조정 후 `app/globals.css` + `DESIGN.md` 같은 커밋 동기화
- [x] T022 quickstart.md 수동 시나리오 전체 실행 (1–8: 전환·복귀·새로고침·최초 방문 기본값·명시 선택 우선·사이드바 없는 화면·키보드 접근·대비) 및 결과 기록
- [x] T023 헌법 완료 게이트 관찰: `npm test`·`npm run lint`·`npm run build` 모두 pristine 통과 확인 (원칙 V — 증거 확보 후 완료 선언)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: 없음 — 즉시 시작
- **Foundational (Phase 2)**: Phase 1 완료 후 — **US1의 "전 화면 전환"이 이 페이즈에 의존**
- **User Stories (Phase 3–5)**: Phase 2 완료 후 우선순위 순서(P1 → P2 → P3)로 진행
  - ⚠️ 이 기능은 세 스토리가 **같은 파일**(`lib/theme.ts`, `lib/theme.test.ts`)을 증분 확장하므로
    병렬 분담보다 순차 진행이 안전하다. 각 스토리는 완료 시점마다 독립 검증 가능.
- **Polish (Phase 6)**: 모든 스토리 완료 후

### User Story Dependencies

- **US1 (P1)**: Phase 2만 의존 — 완료 시 독립 MVP (세션 내 전환)
- **US2 (P2)**: US1의 `lib/theme.ts`·`applyTheme` 저장 동작 위에 초기화 로직 추가 — US1 없이도 테스트 가능하나 파일 공유로 순차 권장
- **US3 (P3)**: US2의 `resolveInitialTheme`·`themeInitScript`를 분기 확장 — US2 이후 진행

### Within Each User Story

- 테스트 작성 → **RED 관찰** → 최소 구현 → **GREEN 관찰** → 리팩터 (그린 유지) — 관찰 없이 다음 단계 금지
- 커밋 단위: 각 태스크 또는 논리적 그린 단계마다 (T005·T013·T021은 DESIGN.md와 같은 커밋 필수)

### Parallel Opportunities

- Phase 2: T002·T003·T004 (서로 다른 파일) 동시 진행 가능
- US1 테스트: T007·T008·T009 (서로 다른 테스트 파일) 동시 작성 가능
- US2 테스트: T014·T015 동시 작성 가능 / US3 테스트: T018·T019 동시 작성 가능
- Polish: T021은 T022·T023과 병렬 가능

---

## Parallel Example: User Story 1

```bash
# US1 테스트 3개를 동시에 작성한 뒤, 한 번에 RED 관찰:
Task: "applyTheme 단위 테스트 in lib/theme.test.ts"
Task: "ThemeToggle RTL 테스트 in components/ThemeToggle.test.tsx"
Task: "Sidebar 토글 렌더 테스트 in components/Sidebar.test.tsx"
npm test lib/theme.test.ts components/ThemeToggle.test.tsx components/Sidebar.test.tsx  # 전부 FAIL 확인
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1 (기준선) → Phase 2 (토큰화 + 다크 블록) 완료
2. Phase 3 (US1) 완료 → **STOP & VALIDATE**: quickstart 시나리오 1·2
3. 이 시점에 데모 가능 — 새로고침 시 리셋되는 것만 한계 (US2가 해결)

### Incremental Delivery

1. Phase 1+2 → 다크 렌더링 기반 완성 (DevTools로 확인 가능)
2. +US1 → 토글 동작 (MVP!) → 커밋
3. +US2 → 새로고침 유지 + 깜빡임 제거 → 커밋
4. +US3 → 최초 방문 시스템 기본값 → 커밋
5. Polish → 대비 검증·전 시나리오·빌드 게이트 → 완료

---

## 구현 검증 기록 (2026-07-16)

- **게이트 증거 (T023)**: `npm test` 58/58 통과(기존 33 + 신규 25), `npm run lint` 무출력 청정(exit 0),
  `npx tsc --noEmit` 청정, `npm run build` 성공(7/7 페이지). 워크트리에 `.env.local`이 없어
  빌드/서버 실행에는 더미 `NEXT_PUBLIC_SUPABASE_*` env를 명령줄로만 주입했다.
- **T021**: 다크 팔레트 전 조합 WCAG AA 통과 (최저 4.98:1 — faint on card). research.md R2 제안값에서
  `--text-faint`를 `#92918d`로 상향, 선택 텍스트용 별칭 `--text-selected`(`#6cb0f5`, 5.84:1) 신설.
- **T022**: 자동화 가능한 시나리오는 전부 테스트로 검증(1·2=RTL 클릭, 3=init 스크립트 실행 테스트+서빙 HTML 확인,
  4·5=resolveInitialTheme·matchMedia 스텁, 7=네이티브 버튼+aria, 8=대비 계산). 프로드 서버를 띄워
  `/login` HTML에 인라인 스크립트, 빌드 CSS에 `html[data-theme=dark]` 블록 포함을 확인. **실브라우저
  육안 확인(색감·깜빡임 없음 체감)만 사용자 확인 대기.**
- **계획 대비 변경 2건** (연구 문서에 반영):
  1. ThemeToggle은 mounted-gate 대신 `useSyncExternalStore`로 DOM을 구독 —
     `react-hooks/set-state-in-effect` 린트 규칙(신규 코드 예외 불가) 때문 (research R5 갱신).
  2. 인라인 스크립트는 `<head>`가 아닌 `<body>` 최상단 삽입 — Next.js App Router는 수동 `<head>`를
     지원하지 않으며, body 최상단 동기 스크립트도 콘텐츠 파싱 전에 실행되어 FR-007을 동일하게 충족.
- **부수 정비**: ESLint가 프로젝트에 미설정 상태였어서 flat config로 도입(헌법 게이트 III 실효화),
  기존 코드 2건은 사유 주석과 함께 지역 예외 처리.

## Notes

- [P] tasks = 서로 다른 파일·의존 없음
- 각 스토리는 체크포인트에서 독립 검증 (quickstart.md 시나리오 매핑)
- **RED를 보지 않은 구현 코드는 삭제하고 테스트부터 다시** (헌법 원칙 I)
- 모킹 최소화: jsdom 실제 DOM·localStorage 사용; `next/navigation`(T009)·`matchMedia` 스텁(T019)만 불가피 — 테스트 내 사유 주석
- 완료 선언 전 반드시 T023 게이트 통과 증거 확보 (원칙 V)
