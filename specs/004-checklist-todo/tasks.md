---
description: "Task list for 004-checklist-todo"
---

# Tasks: 체크리스트 / 할 일 본문

**Input**: Design documents from `/specs/004-checklist-todo/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/markdown-parser.md, contracts/body-view-ui.md, quickstart.md

**Tests**: MANDATORY (Constitution v1.0.0 Principle I — TDD). 각 프로덕션 코드 유닛은 **먼저
실패하는 테스트(RED)를 관찰**한 뒤 최소 구현(GREEN)한다. 아래 테스트 태스크는 그것이 커버하는
구현 태스크보다 반드시 앞선다. (`/test-driven-development`로 요청됨)

**Organization**: 유저 스토리별 단계로 묶어 각 스토리를 독립적으로 구현·테스트한다.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 병렬 가능(다른 파일, 미완료 의존 없음)
- **[Story]**: US1/US2/US3
- 각 태스크에 정확한 파일 경로 포함

## Path Conventions

기존 Next.js 단일 앱(리포지토리 루트 기준): `lib/`, `components/`, `app/`. DB 마이그레이션·신규
런타임 의존성 없음(자체 파서).

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: 이후 RED가 의미 있으려면 시작 시점이 green이어야 한다.

- [X] T001 기준선 확인: `npm test`와 `npm run lint`가 green(pristine)임을 관찰해 착수 전 상태를 고정한다(신규 의존성·설정 추가 없음).

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: 순수 파서 `lib/markdown.ts`. US1(토글)·US2(렌더) 모두가 의존한다.

**⚠️ CRITICAL**: 이 단계가 끝나기 전에는 어떤 유저 스토리도 시작할 수 없다.

- [X] T002 [P] `parseBlocks`의 실패하는 단위 테스트를 `lib/markdown.test.ts`에 작성하고 RED 확인 — contracts/markdown-parser.md의 parseBlocks 시나리오 1–7(체크박스 미완료/완료/대문자/빈텍스트, `#`/`##`/`###`, 불릿 vs 체크박스 우선순위, 불완전 체크박스, 평문·빈 줄·`line` 0..N-1).
- [X] T003 `lib/markdown.ts`에 `Block` 타입(data-model.md의 판별 유니온)과 `parseBlocks`를 구현해 T002를 GREEN으로 만든다(줄당 정규식 우선순위 매칭).
- [X] T004 `toggleTaskLine`의 실패하는 단위 테스트를 `lib/markdown.test.ts`에 추가하고 RED 확인 — 시나리오 1–5(미완료→완료, 완료/대문자→미완료, 동일 문구 중 지정 줄만, 비체크박스/범위밖 no-op, 줄 수 보존).
- [X] T005 `lib/markdown.ts`에 `toggleTaskLine(content, line)`을 구현해 T004를 GREEN으로 만든다(split→해당 줄만 치환→join, 완료는 소문자 `[x]`).

**Checkpoint**: 파서 green. 유저 스토리 착수 가능.

---

## Phase 3: User Story 1 - 할 일을 눌러 완료 처리한다 (Priority: P1) 🎯 MVP

**Goal**: 저장된 글이 보기 모드로 열리고, 체크박스 클릭으로 완료/미완료가 토글되어 기존 자동
저장으로 저장·유지된다.

**Independent Test**: `- [ ]` 포함 글을 열면 보기 모드로 렌더되고, 체크박스 클릭 시 주입한 fake
repo의 `updatePage`가 토글된 본문으로 호출되며 재렌더 시 완료 상태가 반영된다.

### Tests for User Story 1 (MANDATORY — write FIRST, watch them FAIL) ⚠️

- [X] T006 [P] [US1] `components/BodyView.test.tsx`에 실패하는 테스트 작성(RED) — body-view-ui.md 시나리오 1·2·3·5: 미완료 체크박스 `aria-checked=false`, 완료는 `aria-checked=true`+라벨 `line-through`, 클릭 시 정확한 `line`으로 `onToggle` 1회, 동일 문구 두 항목이 서로 다른 `line`으로 통지.
- [X] T007 [P] [US1] `app/(workspace)/doc/[id]/page.test.tsx`에 실패하는 통합 테스트 추가(RED): 비어 있지 않은 글은 **보기 모드**로 시작(textarea 없음, 체크박스 존재)하고, 보기 모드에서 체크박스 클릭 시 fake repo `updatePage`가 `toggleTaskLine` 결과 본문으로 호출되며 완료가 반영된다(SC-002).

### Implementation for User Story 1

- [X] T008 [US1] `components/BodyView.tsx` 구현 — `parseBlocks(content)`를 렌더, 체크박스는 `role="checkbox"`/`aria-checked`+클릭 시 `onToggle(block.line)`, 완료 라벨 `line-through`+`--text-faint`, 비체크박스 줄은 우선 문단으로. 기존 토큰만 인라인 스타일로 사용. → T006 GREEN.
- [X] T009 [US1] `app/(workspace)/doc/[id]/page.tsx`에 보기/편집 모드 통합: `mode` 상태 + 글 id별 1회 기본 모드 초기화(FR-014: 본문 비었으면 편집, 아니면 보기, `useRef` 가드), 본문 영역을 조건부 렌더(보기=BodyView / 편집=기존 `.mn-body-in` textarea), 토글 콜백을 `updatePage(page.id, { content: toggleTaskLine(page.content, line) })`로 연결. 커버·아이콘·제목·메타·글자 수 카운터·저장 표시·삭제는 두 모드 공통 유지. → T007 GREEN.
- [X] T010 [US1] 상단 액션 바에 "보기/편집" 토글 버튼 추가(`app/(workspace)/doc/[id]/page.tsx`) — DS `Button`(sm) 재사용, 접근 이름은 전환 대상, `aria-pressed`로 현재 편집 여부 노출(ThemeToggle 관례). 클릭 시 `mode` 전환.
- [X] T011 [US1] 기존 `app/(workspace)/doc/[id]/page.test.tsx`의 본문 textarea 사용 테스트(글자 수 US1/US2·자동 저장·"본인 글 렌더")를 **편집 모드 진입 후** textarea에 접근하도록 조정한다(커버·"만든 날짜" 라벨 테스트는 공통 요소라 무변경). 전체 GREEN 확인.

**Checkpoint**: MVP — 저장된 글에서 할 일 체크·저장·유지가 독립적으로 동작한다.

---

## Phase 4: User Story 2 - 본문을 제목·목록으로 구조화해 읽는다 (Priority: P2)

**Goal**: 보기 모드에서 `#`/`##`/`- `가 제목·소제목·불릿으로, 평문이 문단으로 렌더된다.

**Independent Test**: `#`/`##`/`- item`/평문이 섞인 글을 보기 모드로 보면 각각 다른 서식으로 구분된다.

### Tests for User Story 2 (MANDATORY — write FIRST, watch them FAIL) ⚠️

- [X] T012 [P] [US2] `components/BodyView.test.tsx`에 실패하는 테스트 추가(RED) — body-view-ui.md 시나리오 4: level1(`#`)과 level2(`##`) 헤딩이 서로 다른 크기/역할로, `- 항목`이 불릿으로, 평문이 문단으로 렌더된다(빈 줄은 여백).

### Implementation for User Story 2

- [X] T013 [US2] `components/BodyView.tsx` 확장 — 헤딩(level1 `--fs-h2` / level2 `--fs-h3`, `--text-title`), 불릿(마커 + `--text-body`), 문단(15px/1.7 `--text-body`), 빈 줄(수직 여백) 렌더. 기존 토큰만 사용. → T012 GREEN.

**Checkpoint**: US1 + US2 모두 독립 동작(체크 + 구조화 보기).

---

## Phase 5: User Story 3 - 보기와 편집을 오가며 본문을 작성한다 (Priority: P2)

**Goal**: 빈 글은 편집으로 시작하고, 토글 버튼으로 왕복하며, 편집 내용이 보기에 반영된다.

**Independent Test**: 빈 글을 열면 편집 모드(textarea)로 시작하고, 본문 입력 후 보기로 전환하면
입력이 서식으로 반영되며, 토글 버튼이 `aria-pressed`로 현재 모드를 노출한다.

### Tests for User Story 3 (MANDATORY — write FIRST, watch them FAIL) ⚠️

- [X] T014 [P] [US3] `app/(workspace)/doc/[id]/page.test.tsx`에 실패하는 테스트 추가(RED): 본문이 빈 글은 **편집 모드**로 시작(textarea 존재), 토글 버튼이 보기↔편집을 전환하고 `aria-pressed`가 갱신되며, 편집 모드에서 체크박스 문법을 입력한 뒤 보기로 전환하면 렌더 결과에 반영된다(입력→자동 저장 동작 유지).

### Implementation for User Story 3

- [X] T015 [US3] `app/(workspace)/doc/[id]/page.tsx`가 T014를 만족하도록 마무리 — 빈→편집 기본 분기(T009 로직)·토글 버튼 상태(T010)를 검증/보강하고, 편집↔보기 왕복 반영과 입력 자동 저장이 함께 성립함을 GREEN으로 확인한다.

**Checkpoint**: 세 스토리 모두 독립적으로 동작.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: 문서화·검증 등 스토리 공통 마무리.

- [ ] T016 [P] `DESIGN.md` §6.5(합성 컴포넌트)에 `BodyView`(보기 모드 렌더러)와 글 상세 액션 바의 "보기/편집" 토글을 문서화한다 — UI 구현과 **같은 커밋**에 포함(헌법 II). 신규 토큰이 없으므로 `globals.css`/토큰 표 변경은 없다.
- [ ] T017 로컬 앱 검증: `npm run dev`로 quickstart.md 시나리오(빈 글 편집 시작 → 문법 입력 → 보기 전환 렌더 → 체크박스 토글·저장·새로고침 유지 → 저장 글 보기 시작 → 평문 호환 → 카운터)를 육안 확인한다.
- [ ] T018 완료 게이트: `npm test`·`npm run lint`·`npm run build`가 모두 green(pristine)임을 관찰한다(헌법 V).

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (P1)**: 의존 없음.
- **Foundational (P2)**: Setup 후. 모든 스토리를 **차단**.
- **US1 (P3)**: Foundational 후. MVP.
- **US2 (P4)**: Foundational + US1(BodyView 존재) 후. `components/BodyView.*`만 건드림.
- **US3 (P5)**: Foundational + US1(DocPage 모드 인프라) 후. `app/.../page.*`만 건드림.
- **Polish (P6)**: 원하는 스토리 완료 후.

### User Story Dependencies

- **US1 (P1)**: 파서에만 의존. 독립 테스트 가능(MVP).
- **US2 (P2)**: US1의 BodyView를 확장하지만 DocPage와 무관 — US1과 독립 검증.
- **US3 (P2)**: US1의 DocPage 모드 인프라 위에서 왕복·기본 모드를 검증 — US1과 독립 검증.

### Within Each User Story

- 테스트(RED) → 구현(GREEN) 순서 엄수.
- BodyView(표현)는 파서(로직) 이후.
- 스토리 완료 후 다음 우선순위로 이동.

### Parallel Opportunities

- Foundational: T002는 단일 테스트 파일이라 순차. (T002→T003→T004→T005)
- US1 테스트: T006(BodyView.test)과 T007(page.test)은 다른 파일 → 병렬 가능.
- US1 이후 **US2와 US3는 서로 다른 파일**(BodyView vs page)이라 병렬 가능.
- Polish: T016은 문서 파일이라 코드 태스크와 병렬 가능.

---

## Parallel Example: User Story 1

```bash
# US1 테스트를 함께 작성하고 먼저 실패시키기(RED):
Task: "BodyView 체크박스 렌더·클릭·완료 스타일 테스트 (components/BodyView.test.tsx)"   # T006 [P]
Task: "DocPage 보기 기본·토글 저장 통합 테스트 (app/(workspace)/doc/[id]/page.test.tsx)" # T007 [P]
```

## Parallel Example: US2 ↔ US3 (US1 완료 후)

```bash
Task: "BodyView 헤딩/불릿/문단 렌더 (components/BodyView.tsx)"        # US2 (T012→T013)
Task: "DocPage 빈→편집 기본·왕복 검증 (app/(workspace)/doc/[id]/page.tsx)" # US3 (T014→T015)
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1 Setup → 2. Phase 2 Foundational(파서) → 3. Phase 3 US1 → **STOP & VALIDATE**:
   `- [ ]` 글에서 체크·저장·유지 확인 → 배포/데모 가능(MVP).

### Incremental Delivery

1. Setup + Foundational → 파서 준비.
2. US1 → 독립 검증 → 배포(MVP: 할 일 체크).
3. US2 → 구조화 보기 추가 → 독립 검증.
4. US3 → 왕복·빈 글 편집 시작 검증.
5. Polish → DESIGN.md 문서화 + quickstart + 게이트.

---

## Notes

- [P] = 다른 파일·무의존. 같은 파일(`lib/markdown.test.ts`, `page.tsx`) 태스크는 순차.
- DB 마이그레이션·신규 런타임 의존성 없음. `page` 테이블·RLS 무변경.
- 각 태스크/논리적 green 단계마다 커밋.
- 게이트: `npm test`·`npm run lint`·`npm run build` green(pristine) 확인 후 완료 처리.
