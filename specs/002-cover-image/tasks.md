---

description: "Task list for Document Cover Image (002-cover-image)"
---

# Tasks: Document Cover Image

**Input**: Design documents from `/specs/002-cover-image/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/cover-image.md, quickstart.md

**Tests**: MANDATORY per Constitution v1.0.0 Principle I (Test-Driven Development). Every test task below MUST be written and watched FAILING (RED) before its implementation task, and driven with real DOM events + fake timers (no network mocks) per `testing-anti-patterns.md`.

**Organization**: Grouped by user story (P1→P2→P3) for independent, incremental delivery.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: US1 / US2 / US3
- Exact file paths included.

## Path Conventions

Single Next.js project at repo root: `app/`, `components/`, plus design tokens in `app/globals.css` and the design doc `DESIGN.md`.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Establish a clean, attributable starting point.

- [X] T001 Confirm baseline is green before changes: run `npm test` and `npm run lint` and verify pristine output (records the pre-change state so any regression is attributable).

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Shared cover dimension used by every state (loading/loaded/error) and every story. Guarantees the fixed-height container that keeps layout shift at zero (SC-002).

**⚠️ CRITICAL**: Complete before starting any user story.

- [X] T002 Add layout token `--cover-h: 200px` to the `:root` block in `app/globals.css` AND document it under §5.3 (Layout) in `DESIGN.md` — in the **same commit** (Constitution II).

**Checkpoint**: Cover height token available — user stories can begin.

---

## Phase 3: User Story 1 - Cover image above the title (Priority: P1) 🎯 MVP

**Goal**: 문서를 열면 제목 입력창 위쪽에 고정 높이 커버 배너가 나타나고, 고양이 이미지가 로드되면 표시된다. 편집으로 리렌더되면 커버가 새로 조회된다(FR-006).

**Independent Test**: 문서 페이지를 렌더하면 커버 컨테이너가 `.mn-title-in`보다 DOM 상 앞에 있고, `<img>` 로드(`fireEvent.load`) 후 이미지가 표시되며 `alt=""`이다. `refreshKey` 변경 시 요청 URL의 nonce가 증가한다.

### Tests for User Story 1 (write FIRST, watch FAIL) ⚠️

- [X] T003 [P] [US1] Add failing unit tests in `components/CoverImage.test.tsx`: (a) on mount, a fixed-height cover container renders an `<img>` whose `src` is `https://cataas.com/cat/cute?n=<nonce>` with `alt=""`; (b) after `fireEvent.load(img)` the image is shown; (c) when the `refreshKey` prop changes on rerender, a new request is made (img `src` nonce increments). Query the image via `container.querySelector("img")` (decorative `alt=""` → not a role match).
- [X] T004 [P] [US1] Add failing integration test in `app/(workspace)/doc/[id]/page.test.tsx`: the cover container appears BEFORE the `.mn-title-in` input in document order (assert via `compareDocumentPosition`), rendered within the scrollable editor region.

### Implementation for User Story 1

- [X] T005 [US1] Create `components/CoverImage.tsx` (`"use client"`): props `refreshKey: string`, `endpoint?: string` (default `https://cataas.com/cat/cute`), `timeoutMs?: number` (default `5000`); local `status: "loading" | "loaded" | "error"` and `nonce: number`; render a container of height `var(--cover-h)` holding `<img alt="" src={`${endpoint}?n=${nonce}`} onLoad={…}>` with `object-fit: cover`, width/height 100%; `onLoad`→`loaded`; on `refreshKey` change increment `nonce` and reset to `loading` (loop-free: `onLoad` does not change `refreshKey`). Loading state may render a plain neutral container for now (skeleton added in US2; error/timeout added in US3). Makes T003 pass.
- [X] T006 [US1] In `app/(workspace)/doc/[id]/page.tsx`, render `<CoverImage refreshKey={page.id} />` as the FIRST child of the editor scroll region (`<div style={{ flex: 1, overflow: "auto" }}>`), above the icon/title block. Keyed by `page.id` so the cover is fixed per document and refetches only on doc switch (FR-006). Makes T004 pass.

**Checkpoint**: US1 delivers a working cover above the title (MVP) — validate independently.

---

## Phase 4: User Story 2 - Skeleton placeholder while loading (Priority: P2)

**Goal**: 로딩 중 스피너가 아닌 스켈레톤(펄스)을 커버 크기 그대로 표시하고, 이미지 도착 시 교체하되 레이아웃은 흔들리지 않는다.

**Independent Test**: 로딩 상태(로드 이벤트 전)에서 `.mn-skeleton` 요소가 존재하고 회전 스피너는 없다. `fireEvent.load` 후 `.mn-skeleton`이 사라진다. `refreshKey` 변경 시 스켈레톤이 다시 나타난다.

### Tests for User Story 2 (write FIRST, watch FAIL) ⚠️

- [X] T007 [P] [US2] Add failing unit tests in `components/CoverImage.test.tsx`: (a) while loading, `container.querySelector(".mn-skeleton")` is present and there is no spinner element; (b) after `fireEvent.load(img)`, `.mn-skeleton` is removed; (c) after a `refreshKey` change, `.mn-skeleton` reappears (loading re-entered).

### Implementation for User Story 2

- [X] T008 [US2] Add skeleton design assets to `app/globals.css` AND document them in `DESIGN.md` (§5.4 Motion: `--dur-slow: 1200ms` + `@keyframes mn-skeleton { 0%,100%{opacity:1} 50%{opacity:.55} }`; §7 Page patterns: `.mn-skeleton { background: var(--surface-hover); animation: mn-skeleton var(--dur-slow) var(--ease-standard) infinite; }` with a `@media (prefers-reduced-motion: reduce)` rule disabling the animation) — in the **same commit** (Constitution II). Reuses `--surface-hover` and `--ease-standard`.
- [X] T009 [US2] In `components/CoverImage.tsx`, render a `.mn-skeleton` element filling the cover container while `status === "loading"` (replacing the plain neutral container), ensuring NO spinner is used. Makes T007 pass.

**Checkpoint**: US1 + US2 — cover loads through a skeleton with no layout shift.

---

## Phase 5: User Story 3 - Graceful handling when the image is unavailable (Priority: P3)

**Goal**: 이미지가 5초 내 미도착하거나 실패하면 깨진 이미지·무한 로딩 없이 중립 배경 + "다시 시도" 버튼을 표시하고, 제목·본문은 계속 편집 가능하다. 버튼을 누르면 재요청한다.

**Independent Test**: `fireEvent.error(img)` 후 "다시 시도" 버튼(role button)이 보이고 깨진 이미지·스피너가 없다. fake timer로 `timeoutMs` 경과 시 error 상태가 된다. "다시 시도" 클릭 시 로딩(스켈레톤)으로 돌아가고 요청 nonce가 증가한다.

### Tests for User Story 3 (write FIRST, watch FAIL) ⚠️

- [X] T010 [P] [US3] Add failing unit tests in `components/CoverImage.test.tsx`: (a) after `fireEvent.error(img)`, `screen.getByRole("button", { name: "다시 시도" })` is present and no broken image / spinner is shown; (b) with `vi.useFakeTimers()`, if neither load nor error fires within `timeoutMs`, advancing `vi.advanceTimersByTime(5000)` transitions to the error state (retry button shown); (c) clicking "다시 시도" returns to the loading state (`.mn-skeleton` present) and increments the img `src` nonce (re-request).

### Implementation for User Story 3

- [X] T011 [US3] In `components/CoverImage.tsx`, add the error state: on `onError` → `error`; start a `setTimeout(…, timeoutMs)` on entering `loading` that transitions to `error`, and `clearTimeout` on load/error/refetch/unmount (prevent leaks & act warnings); in the error state render a neutral-background container (height `var(--cover-h)`) with the design-system `Button` (`variant="secondary"`, `size="sm"`) labeled "다시 시도" whose handler increments `nonce` and sets `status="loading"`. Reuses `components/ds/Button`. Makes T010 pass.

**Checkpoint**: All three stories independently functional.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Documentation completeness and full verification gates.

- [X] T012 [P] Document the `CoverImage` composite in `DESIGN.md` §6.5 (structure, props, states) and its placement in §8.2 (글 상세 = doc detail: full-bleed cover banner atop the editor scroll region).
- [X] T013 Run the full completion gate — `npm test`, `npm run lint`, `npm run build` — and confirm all green with pristine output (Constitution V).
- [ ] T014 Execute `specs/002-cover-image/quickstart.md` manual validation scenarios 1–5 (cover display, skeleton via throttle, refetch-on-edit, failure + retry via request blocking, decorative alt).

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (T001)**: none — start immediately.
- **Foundational (T002)**: after Setup. Blocks all stories (provides `--cover-h`).
- **US1 (T003–T006)**: after Foundational. MVP.
- **US2 (T007–T009)**: after US1 — extends the same `CoverImage.tsx` (loading state) created in US1.
- **US3 (T010–T011)**: after US1 — extends the same `CoverImage.tsx` (error/timeout/retry). Independent of US2, but both touch `CoverImage.tsx`, so sequence US2 then US3 to avoid same-file conflicts.
- **Polish (T012–T014)**: after all desired stories.

> Note: This feature centers on a single component, so US2/US3 build on US1's `CoverImage.tsx` rather than being fully parallelizable. US1 is a self-contained MVP; US2 and US3 are additive increments.

### Within Each User Story

- Test task(s) MUST be written and FAIL before the implementation task(s).
- US1: T003/T004 (tests) → T005 (component) → T006 (page integration; depends on T005).
- US2: T007 (tests) → T008 (tokens) → T009 (component; depends on T008's `.mn-skeleton`).
- US3: T010 (tests) → T011 (component).

### Parallel Opportunities

- **US1 tests**: T003 (`CoverImage.test.tsx`) and T004 (`page.test.tsx`) are different files → run in parallel.
- **Polish**: T012 (docs) is [P] and independent of the test/build gate.
- Implementation tasks that share `components/CoverImage.tsx` (T005, T009, T011) are NOT parallel with each other.

---

## Parallel Example: User Story 1

```bash
# Write these two failing test tasks together (different files):
Task T003: "Unit tests for CoverImage in components/CoverImage.test.tsx"
Task T004: "Integration test (cover above title) in app/(workspace)/doc/[id]/page.test.tsx"
# Watch both FAIL, then implement T005 → T006.
```

---

## Implementation Strategy

### MVP First (User Story 1 only)

1. T001 Setup → T002 Foundational (`--cover-h`).
2. US1: T003/T004 (RED) → T005 → T006 (GREEN).
3. **STOP and VALIDATE**: cover renders above the title and loads. Demo-ready MVP.

### Incremental Delivery

1. Setup + Foundational → foundation ready.
2. US1 → skeleton-less cover above title (MVP).
3. US2 → skeleton loading state (no spinner, no layout shift).
4. US3 → failure UX (5s timeout + neutral background + "다시 시도").
5. Polish → docs + full gate + manual quickstart.

---

## Notes

- [P] = different files, no incomplete-task dependency.
- Every new token task updates `app/globals.css` AND `DESIGN.md` in the **same commit** (Constitution II): T002 (`--cover-h`), T008 (skeleton assets).
- TDD is non-negotiable (Constitution I): verify RED before GREEN; drive image load/error with `fireEvent`, timeout with fake timers; no network mocks.
- Commit after each task or logical green step; keep output pristine.
- `Page`/`PersistedState` schema and `localStorage` are unchanged (cover is ephemeral).
