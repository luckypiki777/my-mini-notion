# Tasks: 사이드바 접기/펼치기

**Input**: Design documents from `/specs/003-sidebar-toggle/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/ui-contract.md, quickstart.md

**Tests**: MANDATORY per Constitution v1.0.0 Principle I (Test-Driven Development). Every unit of production code MUST have a test that is written and watched failing (RED) before implementation. Test tasks below are required, not optional, and MUST precede the implementation tasks they cover.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

기존 단일 Next.js 앱 구조 (plan.md Structure Decision):
- 컴포넌트: `components/`, 스토어: `lib/store.tsx`, 테스트: 대상 옆 콜로케이션
- 이 기능의 모든 테스트는 `components/Sidebar.test.tsx` 한 파일에 스토리별 `describe` 블록으로 누적

> **TDD 시퀀싱 노트 (research.md D1과의 관계)**: 최종 설계는 상태를 전역 스토어에 두는 것(D1)이지만,
> Iron Law를 지키기 위해 스토어 이전은 **US2의 RED 테스트(재마운트 후 상태 유지 실패)가 강제하는
> 시점**에 수행한다. US1은 현재 실패 중인 테스트를 통과시키는 최소 구현(Sidebar 로컬 state)으로
> GREEN을 만든다. US2에서 스토어로 이전하면 contracts/ui-contract.md §1의 스토어 API 계약이 충족된다.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: 프로젝트는 이미 존재(의존성 설치·33개 테스트 green 확인됨). 깨끗한 기준선만 재확인한다.

- [X] T001 Verify clean baseline: run `npm test` and `npm run lint` at repo root, confirm all existing tests pass with pristine output before starting (record counts)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: 없음 — 스토어(`lib/store.tsx`), DS 컴포넌트, Vitest 인프라, `next/navigation` 모킹
컨벤션(`app/(workspace)/doc/[id]/page.test.tsx` 참조)이 모두 이미 존재한다. 유저 스토리 작업을
막는 선행 인프라가 없다.

**Checkpoint**: T001 완료 즉시 유저 스토리 구현 시작 가능

---

## Phase 3: User Story 1 - 버튼 하나로 사이드바 접고 펼치기 (Priority: P1) 🎯 MVP

**Goal**: 사이드바 헤더의 토글 버튼 클릭으로 사이드바 전체를 접고(완전 숨김 + 좌상단 `»` 펼치기
버튼만 노출), 다시 클릭하면 접기 직전 내용(검색어 포함) 그대로 펼친다. (FR-001~004, FR-007)

**Independent Test**: `npm test components/Sidebar.test.tsx` — 접기→펼치기 왕복·검색어 보존·연타
교대가 UI 레벨에서 검증됨. 수동으로는 quickstart.md 시나리오 1~3.

### Tests for User Story 1 (MANDATORY — write FIRST, watch them FAIL) ⚠️

> **NOTE: Per Constitution Principle I, write these tests FIRST and confirm they FAIL (RED) before any implementation task in this story.**

- [X] T002 [US1] Create `components/Sidebar.test.tsx` with the shared harness (real `StoreProvider` wrapper, `vi.mock("next/navigation")` for `useRouter`/`usePathname` only, `localStorage.clear()` in `beforeEach` — follow the convention in `app/(workspace)/doc/[id]/page.test.tsx`) and the US1 `describe` block covering contract C1/C2/C3/C5 (contracts/ui-contract.md §2): (a) clicking button named "사이드바 접기" hides the aside content (검색 input·"＋ 새 페이지"·글 목록 부재) and shows button named "사이드바 펼치기"; (b) clicking "사이드바 펼치기" restores the aside and the "사이드바 접기" button; (c) typing "회의" in 검색 then collapse→expand preserves the input value and filtered list; (d) 3 consecutive toggle clicks end collapsed (exact alternation, no other state). Query buttons via `getByRole("button", { name: ... })` so accessible names are part of the contract. Run `npm test components/Sidebar.test.tsx` and **observe every test FAIL for the expected reason** (toggle button not found — feature missing, not a typo/compile error)

### Implementation for User Story 1

- [X] T003 [US1] Implement minimal toggle in `components/Sidebar.tsx` to pass T002: add local collapsed state (`useState(false)`); render collapse `<button aria-label="사이드바 접기">«</button>` at the right end of the workspace header row; when collapsed, render ONLY a fixed top-left `<button aria-label="사이드바 펼치기">»</button>` (`position: fixed`, top/left ≈ 10px) instead of the `aside` — the conditional branch stays INSIDE Sidebar so the `search` state survives (research.md D2). Style with existing tokens only: `--surface-hover`, `--radius-sm`, `--text-muted`, `--dur-fast` + `--ease-standard` (research.md D3, no new tokens). Run `npm test components/Sidebar.test.tsx` → all US1 tests PASS, then `npm test` → full suite green with pristine output
- [X] T004 [US1] Update `DESIGN.md` §6.5 (Sidebar composite row: 접기 버튼 + 접힘 시 좌상단 펼치기 버튼) and §8.1 (셸: 사이드바 접힘 상태 언급) in the SAME commit as T003 (Constitution Principle II); commit US1 (test + impl + DESIGN.md together)

**Checkpoint**: 사이드바 접기/펼치기 MVP 완결 — 독립 배포/시연 가능 (quickstart 시나리오 1~3)

---

## Phase 4: User Story 2 - 문서를 오가도 접힘 상태 유지 (Priority: P2)

**Goal**: 접힘/펼침 상태를 전역 스토어로 옮겨 문서·마이페이지 이동(Sidebar 언마운트→재마운트)
후에도 세션 내에서 유지한다. 새로고침 시 펼침으로 초기화(비영속). (FR-005, Clarifications)

**Independent Test**: `components/Sidebar.test.tsx`의 US2 블록 — 동일 `StoreProvider` 아래에서
Sidebar를 unmount→remount(RTL `rerender`)해도 접힘 유지. 수동으로는 quickstart 시나리오 4~5.

### Tests for User Story 2 (MANDATORY — write FIRST, watch them FAIL) ⚠️

- [X] T005 [US2] Add US2 `describe` block to `components/Sidebar.test.tsx` covering contract C4 + 비영속 (contracts/ui-contract.md §2, data-model.md): (a) collapse the sidebar, `rerender` WITHOUT `<Sidebar>` then `rerender` WITH `<Sidebar>` again (same `StoreProvider` — simulates route change per research.md D5) → still collapsed ("사이드바 펼치기" button present, aside absent); (b) expanded state likewise survives remount; (c) within test (a), assert `localStorage.getItem("mininotion.v2")` contains no sidebar-collapse field (비영속 가드, data-model.md 검증 규칙). Run `npm test components/Sidebar.test.tsx` and **observe (a) FAIL** (T003's local state resets on remount — expected reason); (b)/(c) may pass, that is acceptable as they guard existing behavior within the same contract

### Implementation for User Story 2

- [X] T006 [US2] Move collapse state to the global store to pass T005: in `lib/store.tsx` add `sidebarCollapsed: boolean` (initial `false`) + `toggleSidebar: () => void` (functional update `prev => !prev`) to the `Store` interface and provider value per contracts/ui-contract.md §1; do NOT add to `PersistedState` (`lib/types.ts` unchanged, localStorage payload unchanged); in `components/Sidebar.tsx` replace the T003 local `useState` with `sidebarCollapsed`/`toggleSidebar` from `useStore()`. Run `npm test components/Sidebar.test.tsx` → US1+US2 all PASS, then `npm test` → full suite green, pristine output; commit US2

**Checkpoint**: US1 + US2 동작 — 이동 간 상태 유지 완성, 스토어 API가 계약 §1과 일치

---

## Phase 5: User Story 3 - 키보드·보조기술로도 토글 가능 (Priority: P3)

**Goal**: 키보드만으로 접기/펼치기 과업을 완료할 수 있고, 토글 버튼이 수행할 동작을 설명하는
접근 가능한 이름을 가진다. (FR-006, contract C6/C7)

**Independent Test**: US3 `describe` 블록 — Tab 포커스 + Enter/Space 활성화, 접근 가능한 이름 검증.
수동으로는 quickstart 시나리오 6.

### Tests for User Story 3 (MANDATORY — write FIRST, watch them FAIL) ⚠️

- [X] T007 [US3] Add US3 `describe` block to `components/Sidebar.test.tsx` covering contract C6/C7: (a) `userEvent.tab()` until the "사이드바 접기" button has focus, then `userEvent.keyboard("{Enter}")` → collapsed; (b) same with `" "` (Space) on the "사이드바 펼치기" button → expanded; (c) both toggle buttons expose action-describing accessible names ("사이드바 접기"/"사이드바 펼치기"). Run `npm test components/Sidebar.test.tsx` and observe each test's first run: if a test FAILS (e.g., a non-button element or missing label), proceed to T008; if a test PASSES immediately because T003's native `<button>` + `aria-label` already provide the behavior, record that observation in the test file header comment and keep the test as a regression guard for the a11y contract (the behavior was itself test-driven via T002's role+name queries)

### Implementation for User Story 3

- [X] T008 [US3] (조건 미충족 — T007 전부 즉시 통과, 프로덕션 변경 없음) ONLY if any T007 test failed: fix `components/Sidebar.tsx` so both toggles are native `<button>` elements with `aria-label` "사이드바 접기"/"사이드바 펼치기" (no `div onClick`), keyboard-operable with visible focus (browser default focus ring acceptable per DESIGN.md §6.1 "버튼 :focus 미확인"). Re-run `npm test components/Sidebar.test.tsx` → PASS; `npm test` → full suite green; commit US3 (skip commit if T007 all passed with no production change — tests-only commit)

**Checkpoint**: 모든 유저 스토리 독립 동작 — 계약 C1~C7 전부 테스트로 커버

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: 완료 게이트(Constitution V) 및 스펙 검증 마무리

- [X] T009 Run completion gates at repo root and observe pristine output: `npm test` (전체 green), `npm run lint` (무경고·타입 에러 없음), `npm run build` (UI 변경이므로 필수) — record actual output before claiming done
  - 관찰 결과(2026-07-16): `npm test` 43/43 green pristine ✓ · `npm run build` 성공(7/7 페이지) ✓ · `npm run lint`는 **프로젝트에 ESLint가 미설정**(eslint/eslint-config-next 미설치, 대화형 설정 프롬프트 발생 — 이 기능과 무관한 기존 격차)이라 실행 불가 → 대체 게이트 `npx tsc --noEmit` 클린 ✓. ESLint 도입 여부는 사용자 결정 필요.
- [ ] T010 (사용자 수행 필요 — `.env.local` 복사와 구글 로그인이 필요해 에이전트 자율 수행 불가) Execute quickstart.md manual validation (시나리오 1~7) with `npm run dev` — requires `.env.local` (Supabase) copied into the worktree; verify SC-001~SC-005 including 새로고침 초기화(시나리오 5) and DevTools 확인(localStorage 비영속); note any deviations back into spec/plan
- [X] T011 Final review pass: (확인됨 — DESIGN.md §6.5/§8.1 일치, `app/globals.css` 무변경·신규 토큰 0, `any`/`@ts-ignore`/`console.log` 없음) confirm DESIGN.md §6.5/§8.1 matches shipped visuals (same-commit rule already satisfied in T004), no new tokens introduced, no `any`/`@ts-ignore`, remove any leftover debug code in `components/Sidebar.tsx`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: 즉시 시작 가능
- **Foundational (Phase 2)**: 없음 (기존 인프라 충분)
- **User Stories (Phase 3~5)**: T001 이후. **이 기능은 스토리 간 순차 실행이 필수** — 세 스토리가
  같은 파일들(`components/Sidebar.tsx`, `components/Sidebar.test.tsx`)을 수정하고, US2의 RED가
  US1의 최소 구현에 의존하므로 P1 → P2 → P3 순서를 지킨다
- **Polish (Phase 6)**: 모든 스토리 완료 후

### User Story Dependencies

- **US1 (P1)**: T001만 선행 — 독립 MVP
- **US2 (P2)**: US1 완료 후 (T005의 RED는 T003의 로컬 state 구현이 있어야 관찰됨)
- **US3 (P3)**: US1 완료 후 (버튼이 존재해야 키보드 테스트 가능); US2와는 독립이지만 같은 테스트
  파일을 수정하므로 순차 진행

### Within Each User Story

- 테스트 작성 → **RED 관찰** → 최소 구현 → **GREEN 관찰**(단일 파일 + 전체 스위트) → 리팩터 →
  커밋 (Red-Green-Refactor, Constitution I)
- 시각 변경 커밋에는 DESIGN.md 갱신 동반 (T003+T004 같은 커밋)

### Parallel Opportunities

- 이 기능은 파일 2개(+테스트 1개)를 세 스토리가 공유하므로 **[P] 병렬 태스크가 없다**. 순차가
  가장 빠른 경로다 (총 11개 태스크, 소규모)
- 굳이 병렬화한다면: T010(수동 검증)과 T011(코드 리뷰 패스)은 T009 이후 동시 수행 가능

---

## Parallel Example

```bash
# 이 기능은 공유 파일 특성상 병렬 실행 예시가 적용되지 않는다.
# 각 스토리 내 RED → GREEN을 순차로:
npm test components/Sidebar.test.tsx   # T002 직후: FAIL 관찰 (RED)
npm test components/Sidebar.test.tsx   # T003 직후: PASS 관찰 (GREEN)
npm test                               # 전체 스위트 회귀 확인
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1 (T001) 기준선 확인
2. Phase 3 (T002~T004): US1 완성 — **이 시점에서 배포/시연 가능한 MVP**
3. **STOP and VALIDATE**: quickstart 시나리오 1~3으로 독립 검증

### Incremental Delivery

1. US1 (토글 MVP) → 독립 검증 → 시연
2. US2 (이동 간 유지, 스토어 이전) → 독립 검증 — 여기서 최종 아키텍처(D1) 도달
3. US3 (접근성 계약 확정) → 독립 검증
4. Polish (T009~T011) → 완료 게이트 관찰 후 완료 선언

---

## Notes

- 커밋 단위: 스토리별 1커밋 (테스트+구현+문서 동반), T004는 T003과 같은 커밋
- RED를 건너뛴 구현 코드는 삭제 후 테스트부터 재시작 (Iron Law)
- 모킹은 `next/navigation` 경계만 — 스토어·DOM은 실제 사용 (안티패턴 정책)
- 검증 없이 "완료" 선언 금지 — T009의 출력 관찰이 근거 (Constitution V)
