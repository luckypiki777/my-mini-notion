# Tasks: My Page Self-Introduction (자기소개)

**Input**: Design documents from `/specs/003-user-bio/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/my-page-introduction.md, quickstart.md

**Tests**: MANDATORY per Constitution v1.0.0 Principle I (Test-Driven Development). 모든 프로덕션 코드는 실패를 관찰한(RED) 테스트가 선행되어야 한다. 구현 시작 시 superpowers `test-driven-development` 스킬을 따른다. 이미 구현된 공유 동작을 검증하는 스토리 수용 테스트가 즉시 통과하는 경우는 회귀 가드로 유지하되, **새 프로덕션 코드가 필요한 갭이 발견되면 반드시 그 실패(RED)를 먼저 관찰한 후 최소 구현(GREEN)한다.**

**Organization**: 사용자 스토리별 그룹화. US1이 스토어·UI의 공유 구현을 전달하고(MVP), US2·US3는 같은 화면 위의 독립 검증 가능한 증분이다.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 병렬 실행 가능 (다른 파일, 미완료 태스크에 대한 의존 없음)
- **[Story]**: 태스크가 속한 사용자 스토리 (US1, US2, US3)

## Path Conventions

단일 Next.js App Router 프로젝트 (레포 루트 기준): `app/`, `lib/`, `components/`. plan.md Project Structure 참조.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: 깨끗한 베이스라인 확보 — 신규 버그와 기존 이슈를 구분할 수 있게 한다.

- [X] T001 베이스라인 검증: 레포 루트에서 `npm test`와 `npm run lint`를 실행해 전부 green·무경고임을 관찰하고 기록 (실패 시 진행 전 사용자에게 보고) — `npm test` 33/33 green. ⚠️ ESLint는 저장소에 미설정(기존 상태, 001·002도 동일)이라 lint 게이트는 `npm run build`의 타입 검사로 대체

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: 모든 스토리가 의존하는 순수 정규화 로직. mock 없이 단위 테스트한다.

**⚠️ CRITICAL**: 이 페이즈 완료 전에는 어떤 사용자 스토리 작업도 시작하지 않는다.

- [X] T002 [RED] `lib/intro.test.ts` 신규 작성 — `INTRO_MAX_LENGTH === 500`, `clampIntro`(500 경계 유지·501 코드 포인트 절단·이모지(서로게이트 쌍) 1자 취급·빈 문자열), `normalizeIntro`(앞뒤 공백 trim·공백/줄바꿈만 → `null`·내부 줄바꿈 보존) 단위 테스트. `npm test lib/intro.test.ts` 실행해 모듈 부재로 **FAIL함을 관찰** (data-model.md §3 규약)
- [X] T003 [GREEN] `lib/intro.ts` 신규 구현 — `INTRO_MAX_LENGTH`/`clampIntro`/`normalizeIntro`를 테스트를 통과하는 최소 코드로 작성(코드 포인트 기준 `Array.from`, research R5). `npm test lib/intro.test.ts` **PASS(pristine) 관찰** 후 커밋

**Checkpoint**: 정규화 규약 확정 — 사용자 스토리 구현 시작 가능

---

## Phase 3: User Story 1 - 자기소개 등록과 조회 (Priority: P1) 🎯 MVP

**Goal**: 마이페이지에서 자기소개를 입력·저장하고, 재진입(새로고침·재로그인) 시 그대로 조회된다. 저장 성공/실패 피드백과 500자 카운터 포함.

**Independent Test**: 자기소개가 없는 계정 상태(fake 세션)로 마이페이지를 렌더해 placeholder를 확인하고, 입력·저장 후 upsert 페이로드와 성공 토스트, 저장된 값 로드 표시를 확인 (quickstart 시나리오 1).

### Tests for User Story 1 (MANDATORY — write FIRST, watch them FAIL) ⚠️

- [X] T004 [US1] [RED] `app/my/page.test.tsx` 신규 작성 — 실제 `StoreProvider`+실제 `MyPage`를 렌더하고 `@/lib/supabase` 모듈만 완전한 응답 형태로 대체(fake 세션 포함), `next/navigation`은 기존 doc 테스트 패턴대로 mock (research R7, contract 검증 매핑). 테스트: (1) 미등록 시 "자기소개" 라벨 + placeholder "자기소개를 입력하세요" + 카운터 `0/500` 표시(AC1·FR-008), (2) `select("name, introduction")` 응답의 자기소개가 textarea에 표시(AC3·FR-004), (3) 입력 후 저장 → upsert 페이로드 `{ user_id, name, introduction }`(trim 규약) + 토스트 "프로필이 저장되었어요"(AC2), (4) upsert 실패 응답 → 토스트 "저장에 실패했어요. 다시 시도해 주세요" + 입력값 화면 보존(FR-005), (5) 501코드포인트 붙여넣기 → 값이 500으로 clamp되고 카운터 `500/500`(FR-006), (6) 별명 공백 시 "별명을 입력해 주세요" + 네트워크 호출 없음(FR-009 회귀 가드 — 기존 동작이라 즉시 통과 허용). `npm test app/my/page.test.tsx` 실행해 (1)~(5)가 **기능 부재로 FAIL함을 관찰**

### Implementation for User Story 1

- [X] T005 [US1] [GREEN] `lib/store.tsx` 확장 — `Store`에 `introduction: string`·`setIntroduction` 추가, `loadProfile`의 select를 `"name, introduction"`으로 확장해 상태 반영(null→`""`), `saveProfile(name, introduction)` 시그니처 확장(단일 upsert에 `normalizeIntro` 적용, 실패 시 상태 불변·`false`) — data-model.md §2, contract B·C 준수. 관련 테스트 GREEN 전환 관찰
- [X] T006 [P] [US1] `app/globals.css`에 `.mn-intro` 페이지 레벨 클래스 추가(기존 토큰만: `--border-strong`·`--radius-sm`·`--focus-ring` 등, contract A 스타일 계약) **그리고 같은 커밋에서** `DESIGN.md` §7에 `.mn-intro` 행 추가 (헌장 원칙 II)
- [X] T007 [US1] `app/my/page.tsx` 수정 — 별명과 이메일 블록 사이에 `.mn-eyebrow` "자기소개" + `<textarea className="mn-intro">`(placeholder, `clampIntro` onChange) + `countChars(introduction)/500` 카운터(`--text-faint`·`--fs-caption`), 기존 "저장" 버튼을 `saveProfile(nickname, introduction)`로 통합, 성공 토스트 문구 "프로필이 저장되었어요"로 변경(research R8) — contract A 준수 (T005·T006 이후)
- [X] T008 [US1] `npm test` 전체 실행 — US1 테스트 전부 **PASS(pristine) 관찰** + 기존 테스트(doc page·CharCounter·CoverImage 등) 회귀 0 확인 후 커밋

**Checkpoint**: US1 = MVP 완성. 등록·조회·피드백·500자 제한이 독립 동작

---

## Phase 4: User Story 2 - 자기소개 수정 (Priority: P2)

**Goal**: 기존 자기소개가 입력 영역에 채워져 바로 수정 가능하고, 별명과 동시 수정해도 둘 다 반영된다.

**Independent Test**: 자기소개가 이미 저장된 fake 프로필로 렌더해 prefill을 확인하고, 수정·저장 후 upsert 페이로드에 수정값(별명 포함)이 담기는지 확인 (quickstart 시나리오 2).

### Tests for User Story 2 (acceptance — 공유 구현 검증) ⚠️

- [X] T009 [US2] `app/my/page.test.tsx`에 US2 수용 테스트 추가 — (1) 저장된 자기소개가 prefill되어 수정 가능(AC1), (2) 수정 후 저장 → upsert에 수정된 값만 반영 + 성공 토스트(AC2), (3) 별명+자기소개 동시 수정 → **단일** upsert 페이로드에 두 값 모두(AC3·FR-009). US1 구현으로 전달되는 스토리이므로 즉시 통과 가능 — 통과 시 회귀 가드로 유지, 갭 발견 시 해당 실패를 RED로 관찰 후 최소 구현으로 GREEN

### Implementation for User Story 2

- [X] T010 [US2] `npm test` 전체 실행 — US2 테스트 포함 전부 green 관찰(갭이 있었으면 수정 포함) 후 커밋

**Checkpoint**: US1·US2 모두 독립 검증 완료

---

## Phase 5: User Story 3 - 자기소개 비우기 (Priority: P3)

**Goal**: 내용을 모두 지우고 저장하면 미등록 상태(DB `null`)가 되고, 재진입 시 빈 입력 + placeholder가 보인다.

**Independent Test**: 자기소개가 저장된 fake 프로필에서 내용 전체 삭제 후 저장 → upsert 페이로드 `introduction: null` 확인 (quickstart 시나리오 3·5).

### Tests for User Story 3 (acceptance — 공유 구현 검증) ⚠️

- [X] T011 [US3] `app/my/page.test.tsx`에 US3 수용 테스트 추가 — (1) 내용 전부 삭제 후 저장 → upsert 페이로드 `introduction: null` + 성공 토스트, 화면은 빈 입력 + placeholder(AC1·AC2), (2) 공백·줄바꿈만 입력 후 저장 → `introduction: null`(FR-007). 즉시 통과 시 회귀 가드 유지, 갭 발견 시 RED 관찰 후 최소 구현

### Implementation for User Story 3

- [X] T012 [US3] `npm test` 전체 실행 — US3 테스트 포함 전부 green 관찰 후 커밋

**Checkpoint**: 세 스토리 모두 독립 기능 완성

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: 엣지 보강·최종 게이트·실환경 검증

- [X] T013 [P] `app/my/page.test.tsx`에 엣지 보강 테스트 추가 — 여러 줄(줄바꿈 포함) 자기소개가 저장 페이로드와 재표시에서 줄바꿈 그대로 보존되는지(spec Edge Case) 확인; 누락 엣지 발견 시 동일 TDD 절차 적용
- [X] T014 최종 게이트(헌장 원칙 V): 레포 루트에서 `npm test` → `npm run lint` → `npm run build` 순서로 실행, 각각 green·무경고·성공을 **출력으로 관찰**한 후에만 완료 선언
- [X] T015 (생략 — 2026-07-16 사용자 결정) `specs/003-user-bio/quickstart.md` 수동 스모크 실행 — `npm run dev`로 실 Supabase 대상 시나리오 1~7 검증(RLS 실기입 research R6 리스크 확인 포함). ⚠️ `.env.local`은 훅 정책상 에이전트 접근 불가 — 환경 변수와 구글 로그인은 사용자 협조 필요
- [X] T016 커밋 위생 확인: `app/globals.css`+`DESIGN.md`가 같은 커밋인지(원칙 II), 태스크/논리 단위별 커밋이 이루어졌는지 `git log` 로 확인하고 정리

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: 의존 없음 — 즉시 시작
- **Foundational (Phase 2)**: T001 이후 — 모든 스토리를 블록
- **US1 (Phase 3)**: Phase 2 완료 후. **US2·US3의 공유 구현(스토어·UI)을 전달**
- **US2 (Phase 4) / US3 (Phase 5)**: US1 구현 완료 후 (같은 화면·같은 저장 흐름 위의 검증 증분). US2와 US3는 서로 독립 — 순서 교환 가능
- **Polish (Phase 6)**: 원하는 스토리 완료 후

### Within Each User Story

- 테스트 작성·FAIL 관찰(RED) → 최소 구현(GREEN) → 전체 테스트 green 확인 → 커밋
- 스토어(T005) → UI(T007) 순서. CSS/DESIGN.md(T006)는 T005와 병렬 가능

### Parallel Opportunities

- **T005 ∥ T006**: `lib/store.tsx`와 `app/globals.css`+`DESIGN.md`는 파일이 겹치지 않음
- **T013**: 다른 Polish 태스크와 파일 충돌 없음
- 그 외 태스크는 동일 파일(`app/my/page.test.tsx`, `app/my/page.tsx`)을 순차 수정하므로 병렬 부적합 — 단일 세션 순차 실행 권장

## Parallel Example: User Story 1

```bash
# T004 RED 관찰 후, 서로 다른 파일을 만지는 GREEN 작업을 병렬로:
Task: "T005 lib/store.tsx 확장 (introduction 상태·loadProfile·saveProfile)"
Task: "T006 app/globals.css .mn-intro + DESIGN.md §7 (같은 커밋)"
# 이후 T007(page.tsx)은 둘 다 완료 후 진행
```

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1(베이스라인) → Phase 2(lib/intro TDD) → Phase 3(US1)
2. **STOP & VALIDATE**: `npm test` 전체 green + 수동으로 등록/조회 확인
3. 이 시점에 배포/데모 가능 — 등록·조회·피드백·글자 제한이 모두 동작

### Incremental Delivery

1. US1 → 독립 검증 → MVP
2. US2(수정) 수용 테스트 → 회귀 가드 확보
3. US3(비우기) 수용 테스트 → 회귀 가드 확보
4. Polish → 최종 게이트(`npm test`/`lint`/`build`) + 실환경 스모크

## Notes

- 이 기능은 화면 1곳·파일 6개의 소규모 증분이라 US2·US3는 "새 코드"보다 "수용 검증" 성격이 강하다 — 그래도 각 스토리의 수용 시나리오를 테스트 코드로 남겨 독립 검증·회귀 방지를 보장한다
- 프로덕션 코드 갭이 발견되는 순간부터는 예외 없이 RED 관찰 → 최소 GREEN (헌장 원칙 I)
- 커밋은 태스크/논리 단위마다 (T003, T008, T010, T012, T016)
- `.env` 파일은 훅 정책으로 에이전트가 읽을 수 없음 — 실환경 검증(T015)은 사용자 환경에서 수행
