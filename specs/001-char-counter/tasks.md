---
description: "Task list for 내용 글자 수 실시간 표시 (Content Character Counter)"
---

# Tasks: 내용 글자 수 실시간 표시 (Content Character Counter)

**Input**: Design documents from `/specs/001-char-counter/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/count.md, contracts/char-counter-ui.md, quickstart.md

**Tests**: MANDATORY per Constitution v1.0.0 Principle I (TDD). Every unit of production code has a test written and watched failing (RED) before implementation.

**Organization**: Grouped by user story (US1 P1 → US2 P2 → US3 P3) for independent implementation and testing.

## Format: `[ID] [P?] [Story?] Description`

- **[P]**: Can run in parallel (different files, no dependency on an incomplete task)
- **[Story]**: US1/US2/US3 (user-story phases only)

## Path Conventions

Existing Next.js App Router app. New logic in `lib/`, presentation in `components/`, wiring in `app/(workspace)/doc/[id]/page.tsx`. Vitest + `@testing-library/react` (jsdom) per `vitest.config.ts`.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Design prerequisites and a clean test baseline before any code.

- [X] T001 [P] Read `DESIGN.md` §7 (page patterns) and §8.2 (글 상세 구성) and confirm the reusable tokens exist in `app/globals.css` (`--text-faint`, `--surface-page`, `--border-default`, `--shadow-xs`, `--radius-md`/`--radius-full`, `--fs-caption`) — no new tokens will be added (Constitution II). No code change.
- [X] T002 [P] Establish a clean baseline: run `npm test` and confirm the existing suite is GREEN with pristine output before adding new tests.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The shared, pure code-point counting utility that US1 and US2 depend on.

**⚠️ CRITICAL**: No user story work begins until this phase is complete.

- [X] T003 [P] Write FAILING unit tests for `countChars` covering contract C1–C7 in `lib/count.test.ts`: `""`→0, `"안녕하세요"`→5, `"hello"`→5, `"a b\nc"`→5, `"😀"`→1, `"👨‍👩‍👧‍👦"` (ZWJ family)→7, `"a😀b"`→3. Run `npm test lib/count.test.ts` and watch it FAIL because `lib/count.ts` does not exist (RED). Ref: [contracts/count.md](./contracts/count.md).
- [X] T004 Implement `export function countChars(text: string): number` as `Array.from(text).length` in `lib/count.ts` (code-point count; NOT `text.length`, NOT grapheme segmentation). Run `npm test lib/count.test.ts` → GREEN (C5 `😀`→1 forces the code-point implementation). Depends on T003.

**Checkpoint**: Correct code-point counting exists and is unit-tested.

---

## Phase 3: User Story 1 - 타이핑하며 글자 수를 실시간으로 본다 (Priority: P1) 🎯 MVP

**Goal**: 내용 칸에 타이핑하면 편집 영역 우측 하단에 현재 글자 수가 실시간으로 표시된다.

**Independent Test**: 문서 편집 화면을 열고 내용 칸에 텍스트를 입력하며, 우측 하단 숫자가 입력 글자 수와 일치하게 즉시 갱신되는지 관찰.

### Tests for User Story 1 (write FIRST, watch FAIL) ⚠️

- [X] T005 [P] [US1] Write FAILING render test for the counter in `components/CharCounter.test.tsx`: `<CharCounter count={0} />` shows `0자`, `<CharCounter count={5} />` shows `5자`. Run and watch FAIL (component missing) — RED. Ref: [contracts/char-counter-ui.md](./contracts/char-counter-ui.md) U1.
- [X] T006 [P] [US1] Write FAILING integration test in `app/(workspace)/doc/[id]/page.test.tsx`: render `DocPage` inside `StoreProvider` (mock `next/navigation` `useParams`→`{id:"p1"}`, `useRouter`→no-op), clear the 내용 `textarea`, type `안녕하세요` via `user-event`, assert the displayed count becomes `5자`; assert adding/removing characters updates it. Watch FAIL (counter not wired) — RED. Ref U2/U3.

### Implementation for User Story 1

- [X] T007 [US1] Implement presentational `CharCounter({ count }: { count: number })` rendering `` `${count}자` `` in `components/CharCounter.tsx` (no internal state/calculation). Run `npm test components/CharCounter.test.tsx` → GREEN. Depends on T005.
- [X] T008 [US1] Wire the counter into `app/(workspace)/doc/[id]/page.tsx`: derive `const count = countChars(page.content)` and render `<CharCounter count={count} />` in the editor's bottom-right region. Run `npm test app/(workspace)/doc/[id]/page.test.tsx` → GREEN. Depends on T004, T007, T006.

**Checkpoint**: MVP — typing shows a live, correct count at the bottom-right. Deliverable/demoable on its own.

---

## Phase 4: User Story 2 - 모든 편집 방식에서 정확한 값을 본다 (Priority: P2)

**Goal**: 붙여넣기·전체 삭제·문서 재열람·문서 전환 등 어떤 방식이든 표시 값이 현재 내용의 실제 글자 수와 정확히 일치.

**Independent Test**: 긴 텍스트 붙여넣기/전체 삭제 후, 그리고 저장된 문서를 다시 열었을 때, 표시 숫자가 실제 글자 수와 정확히 같은지 확인.

### Tests for User Story 2 (write FIRST, watch FAIL) ⚠️

- [X] T009 [US2] Add accuracy behavior tests to `app/(workspace)/doc/[id]/page.test.tsx`: (a) paste a 100-char string into 내용 → `100자` (U4); (b) select-all + delete → `0자` (FR-005); (c) mount `DocPage` for a seeded page that already has content → count shown immediately on load (U5/FR-004); (d) switch the mocked `useParams` id from one page to another and re-render → count updates to the new page with no stale value (U6/FR-009). All GREEN on first run — US1's derive-from-content design already satisfies them (characterization/regression tests, no RED because no new production code). Depends on T008 (shares the page test harness).

### Implementation for User Story 2

- [X] T010 [US2] Confirmed the count derives directly from the live `page.content` (no cached local count state) in `app/(workspace)/doc/[id]/page.tsx` — no production change needed; T009's paste/clear/load/switch cases all pass. `npm test app/(workspace)/doc/[id]/page.test.tsx` → all GREEN. Ref: [research.md](./research.md) R2/R3.

**Checkpoint**: US1 + US2 both pass — count is provably accurate across every edit method (SC-001).

---

## Phase 5: User Story 3 - 카운터가 편집을 방해하지 않는다 (Priority: P3)

**Goal**: 카운터가 우측 하단에 은은하게 고정되어 본문 스크롤에도 계속 보이고, 본문·커서를 가리지 않는다.

**Independent Test**: 내용을 길게 입력해 스크롤이 생기게 한 뒤, 카운터가 계속 우측 하단에 보이며 본문을 가리지 않는지 확인.

### Tests for User Story 3 (write FIRST, watch FAIL) ⚠️

- [X] T011 [US3] Add a FAILING structural test to `app/(workspace)/doc/[id]/page.test.tsx` asserting the counter element is rendered OUTSIDE the scrollable editor region (i.e., it is NOT a descendant of the `overflow:auto` scroll container), which is what keeps it visible during scroll (FR-003). Watched FAIL (expected true→false) — RED. Depends on T008. (Scroll/visual persistence itself is validated manually — see quickstart.)

### Implementation for User Story 3

- [X] T012 [US3] In `app/(workspace)/doc/[id]/page.tsx`, made the editor root `position: relative` and render `<CharCounter>` outside the `overflow:auto` scroll `div` in a `position: absolute; right: 24; bottom: 18; pointer-events: none` wrapper; applied subtle non-obstructing styling to `components/CharCounter.tsx` using existing tokens only (`--text-faint`, `--surface-page`, `1px solid var(--border-default)`, `--shadow-xs`, `--radius-full`, `--fs-caption`), so it does not cover body text or the caret (FR-008). Page tests → GREEN. Depends on T011.
- [X] T013 [US3] Documented the counter badge pattern in `DESIGN.md` §6.5 (composite components) and §8.2 (글 상세 구성), listing the reused tokens (code is truth, docs follow — Constitution II). Depends on T012.

**Checkpoint**: All three stories independently functional; placement polished and documented.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [X] T014 [P] Accessibility (visual-only, 2026-07-10 clarification = Option C, no special handling): added a regression-guard test in `components/CharCounter.test.tsx` asserting the counter is NOT an `aria-live` region (no automatic per-keystroke announcement). No production change — the counter is already a plain visual badge with no `aria-live`; `aria-hidden` deliberately NOT added (that would be extra handling beyond Option C). GREEN. Ref: [research.md](./research.md) R6.
- [X] T015 Verification gate (Constitution V): `npm test` → 21/21 GREEN, pristine. `npm run lint` is NOT runnable here — `next lint` is deprecated and drops into an interactive ESLint-setup prompt because the project has no ESLint config (pre-existing gap, not introduced by this feature). Substituted the equivalent static gates: `npx tsc --noEmit` clean under `strict` (Constitution III, no `any`/`@ts-ignore`) + `npx next build` success (Constitution V).
- [ ] T016 Manual browser validation per `quickstart.md` (`npm run dev`) — **NOT performed by the agent** (requires human eyeballing of visual scroll-persistence + real Korean IME composition). Automated equivalents are covered by the 21 tests (live typing, delete, empty→`0자`, 100-char paste, doc switch, reopen, counter-outside-scroll placement). Remaining manual items for the user: visual scroll-persistence, real IME feel, on-screen emoji/ZWJ rendering.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: no dependencies.
- **Foundational (Phase 2)**: after Setup — BLOCKS all user stories (provides `countChars`).
- **US1 (Phase 3)**: after Foundational. The MVP.
- **US2 (Phase 4)**: after US1 (shares the wired page + page test harness).
- **US3 (Phase 5)**: after US1 (refines placement of the wired counter). Independent of US2.
- **Polish (Phase 6)**: after the desired stories.

### Within Each Story

- Tests written and watched FAILING before implementation (Constitution I).
- Foundational `countChars` before UI wiring; component before page wiring.

### Parallel Opportunities

- Setup: T001, T002 in parallel.
- Foundational: T003 authored independently (single function → T004 follows).
- US1: T005 (component test) and T006 (page test) in parallel — different files.
- Polish: T014 in parallel with itself only; T015/T016 are sequential gates.

---

## Parallel Example: User Story 1

```bash
# Author both failing tests together (different files), then watch them FAIL:
Task: "T005 render test in components/CharCounter.test.tsx"
Task: "T006 integration test in app/(workspace)/doc/[id]/page.test.tsx"
```

---

## Implementation Strategy

### MVP First (User Story 1 only)

1. Phase 1 Setup → 2. Phase 2 Foundational (`countChars`) → 3. Phase 3 US1 → **STOP & VALIDATE**: typing shows a live correct count bottom-right → demo.

### Incremental Delivery

1. Setup + Foundational → counting ready.
2. US1 → live typing counter (MVP) → demo.
3. US2 → provable accuracy across paste/delete/reopen/switch → demo.
4. US3 → fixed bottom-right, scroll-persistent, non-obstructing + DESIGN.md → demo.
5. Polish → a11y + full verification gate + manual quickstart.

---

## Notes

- [P] = different files, no dependency on an incomplete task.
- Derive-from-`content` design means US2's behaviors largely emerge from US1's wiring; T009 tests still assert them explicitly to prove SC-001 and guard against regression (e.g., accidental cached count state).
- No new design tokens, no new store state, no new dependencies.
- Commit after each task or logical green step; T012 + T013 (styling + DESIGN.md) land in the same commit.
