# Tasks: 게시글 클라우드 저장 전환 (내 글만 보이는 게시글)

**Input**: Design documents from `/specs/003-supabase-page-storage/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/ (page-repo.md, rls-policies.sql), quickstart.md

**Tests**: MANDATORY per Constitution v1.0.0 Principle I (TDD). 모든 프로덕션 코드는 실패하는 테스트(RED 관찰)가 선행되어야 한다. 아래 RED 태스크는 반드시 해당 GREEN 태스크보다 먼저 수행하고, `npm test <파일>`로 실패를 눈으로 확인한다.

**Organization**: 유저 스토리별 페이즈. 데이터 계층(pageRepo)과 스토어 골격은 모든 스토리가 공유하므로 Foundational에 둔다.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 병렬 가능 (다른 파일, 미완료 태스크에 대한 의존 없음)
- **[Story]**: US1(등록·영구 저장) / US2(자신의 글만 조회) / US3(자신의 글만 삭제) / US4(로그아웃 안내·빈 상태)

## Path Conventions

단일 Next.js 앱 (repo root): `lib/`, `app/`, `components/`. 테스트는 대상 파일 옆에 콜로케이트(`*.test.ts(x)`).

---

## Phase 1: Setup (DB 접근 규칙)

**Purpose**: RLS 정책 적용 — 현재 `page` 테이블은 정책 0개(deny-all)라 어떤 스토리도 동작할 수 없다. 순수 설정(헌법 TDD 예외 대상)이며 SQL로 검증한다.

- [X] T001 Supabase MCP `apply_migration`(이름: `add_page_rls_policies`)으로 `specs/003-supabase-page-storage/contracts/rls-policies.sql`의 정책 4개(page_select/insert/update/delete_own) 적용. 검증: `pg_policies`에서 page 정책 4행 확인 + `information_schema.columns`로 `page` 컬럼이 정확히 5개(id, created_at, title, content, user_id)로 불변임을 확인 (quickstart.md 사전 준비 2·3). **ALTER TABLE 금지 (FR-007)**

**Checkpoint**: 로그인 세션으로 본인 행 CRUD 가능, 타인 행 접근 0행 — 데이터 계층 준비 완료

---

## Phase 2: Foundational (데이터 계층 + 스토어 골격)

**Purpose**: 모든 스토리가 의존하는 pageRepo(신규)와 store DI 골격·localStorage 제거. **⚠️ 이 페이즈 완료 전에는 어떤 유저 스토리도 시작 불가**

### Tests (MANDATORY — write FIRST, watch them FAIL) ⚠️

- [X] T002 [P] RED: `lib/pageRepo.test.ts` 작성 — 주입한 가짜 Supabase 클라이언트(실제 체인 `from("page").select().order()` / `.insert().select().single()` / `.update().eq()` / `.delete().eq()`를 구현하고 **완전한 PageRow 구조** 반환)로 검증: ① listPages가 `created_at` 내림차순 파라미터로 조회하고 Row→Page 매핑(null→"", icon "📄", updatedAt=Date.parse) ② createPage가 빈 제목→"제목 없음", `user_id` 포함 insert, 반환 행 매핑 ③ updatePage가 title/content만 담아 `eq("id", …)` 호출 ④ deletePage가 `eq("id", …)` 호출 ⑤ Supabase error 시 4개 함수 모두 throw. `npm test lib/pageRepo.test.ts`로 실패(모듈 없음) 관찰
- [X] T003 [P] RED: `lib/store.test.tsx` 작성 — `StoreProvider`에 fake `repo`(인메모리)와 fake `auth`(세션 user-1 반환) 주입해 검증: ① 세션 존재 시 repo.listPages 결과가 `pages`로 로드되고 로드 완료 후 `hydrated=true` ② 세션 없으면 목록 로드 없이 `hydrated=true`, `pages=[]` ③ 로그아웃 이벤트 시 pages 비움 ④ 시드 글(p1 "회의 노트" 등) 미존재 ⑤ 어떤 시나리오에서도 `localStorage`에 `mininotion` 키 미기록(FR-010). `npm test lib/store.test.tsx`로 실패(repo/auth prop 없음) 관찰

### Implementation

- [X] T004 GREEN(T002): `lib/types.ts`에 `PageRow` 추가 + `lib/pageRepo.ts` 구현 — `listPages/createPage/updatePage/deletePage`, 마지막 매개변수 `client = supabase`(DI 지점), 매핑은 이 파일에서만 (contracts/page-repo.md 계약 준수). `npm test lib/pageRepo.test.ts` GREEN·무결 출력 확인
- [X] T005 GREEN(T003) (완료 — 추가: 닉네임 테스트의 네트워크 격리를 위해 프로필 접근을 `lib/profileRepo.ts`로 추출하고 `profile` DI prop 추가): `lib/store.tsx` 골격 전환 — ① `StoreProvider`에 선택적 `repo`(기본 pageRepo)·`auth`(기본 supabase.auth 어댑터) prop 추가 ② `STORAGE_KEY`·`seedPages()`·hydrate/persist effect 삭제 ③ 세션 확립 시 `repo.listPages` 로드, `hydrated = authReady && (비로그인 ‖ 로드 완료)`, 로그아웃 시 pages 비움 ④ `lib/types.ts`에서 `PersistedState` 삭제 (createPage/updatePage/deletePage 내부는 아직 로컬 구현 유지 — US1/US3에서 교체). `npm test lib/store.test.tsx` GREEN 확인
- [X] T006 기존 `app/(workspace)/doc/[id]/page.test.tsx` 하네스 교체 — localStorage 시딩(`mininotion.v2`) 제거, fake repo(p1/p2 행 반환)·fake auth 주입 방식으로 전환. 테스트 의도(글자 수 카운터·커버 이미지)는 변경 금지. `npm test` 전체 GREEN·무결 출력 확인

**Checkpoint**: 전체 테스트 GREEN — 글 목록이 계정 기반으로 로드되는 골격 완성, 스토리 구현 시작 가능

---

## Phase 3: User Story 1 - 로그인 사용자의 글 등록과 영구 저장 (Priority: P1) 🎯 MVP

**Goal**: 새 글 등록·제목/내용 자동 저장이 계정에 영구 반영 — 새로고침·타 기기에서도 유지

**Independent Test**: quickstart.md S1 — 로그인 → `/page 첫 글` 생성 → 내용 입력 → "저장 중…"→"저장됨 ✓" → 새로고침·브라우저 데이터 삭제·타 브라우저 재로그인 후에도 글 유지

### Tests for User Story 1 (MANDATORY — write FIRST, watch them FAIL) ⚠️

- [X] T007 [P] [US1] RED: `lib/store.test.tsx`에 추가 — ① `createPage("제목")`이 repo.createPage(세션 uid 전달) 성공 시 DB가 준 id 반환·목록 선두 추가·"새 글이 만들어졌어요" 토스트, repo 실패 시 `null` 반환 + 실패 토스트 + 목록 불변 ② `updatePage`가 로컬 상태 즉시 반영(낙관적), fake timers로 800ms 디바운스 후 repo.updatePage **1회** 호출(연타 시에도 1회), 진행 중 `saving=true`→완료 후 `false` ③ repo.updatePage 실패 시 실패 토스트. 실패 관찰
- [X] T008 [P] [US1] RED: `app/(workspace)/doc/[id]/page.test.tsx`에 추가 — ① `saving=true`일 때 "저장 중…", 완료 후 "저장됨 ✓" 표시 ② "마지막 수정" 대신 "만든 날짜" 라벨 표시. 실패 관찰
- [X] T009 [P] [US1] RED: `app/(workspace)/page.test.tsx`(신규)와 `components/Sidebar.test.tsx`(신규) 작성 — fake repo/auth 주입, next/navigation은 기존 방식대로 프레임워크 경계만 목: ① 홈 `/page 제목` 입력 후 Enter → 생성된 DB id로 `router.push("/doc/<id>")` ② 생성 실패(null) 시 라우팅 안 함 ③ 사이드바 "＋ 새 페이지" 동일 동작. 실패 관찰

### Implementation for User Story 1

- [X] T010 [US1] GREEN(T007): `lib/store.tsx` — `createPage`를 `async (title?) => Promise<string | null>`로 교체(repo 호출, 세션 uid, 매핑된 Page 선두 추가), `updatePage`를 낙관적 갱신 + 페이지별 800ms 디바운스 repo 저장으로 교체, `saving: boolean` 노출, 실패 토스트(FR-009). `npm test lib/store.test.tsx` GREEN 확인
- [X] T011 [US1] GREEN(T008): `app/(workspace)/doc/[id]/page.tsx` — 저장 인디케이터를 `saving`으로 구동("저장 중…"/"저장됨 ✓", 기존 `--nt-green` 토큰 재사용), 라벨 "만든 날짜 ·"로 변경. **작업 전 DESIGN.md 확인(헌법 II) — 신규 토큰 없음 예상, 문구·상태만**. GREEN 확인
- [X] T012 [US1] GREEN(T009): `app/(workspace)/page.tsx`와 `components/Sidebar.tsx` — `make`/`newPage`를 async로: `const id = await createPage(...)`, `id` 있을 때만 `router.push`. `npm test` 전체 GREEN 확인

**Checkpoint**: US1 완전 동작 — quickstart S1 수동 검증 통과 시 MVP 배포 가능

---

## Phase 4: User Story 2 - 자신의 글만 조회 (Priority: P2)

**Goal**: 목록·상세 어디서도 타인 글 미노출, 타인/미존재 글 URL 직접 접근 시 "없는 글" 처리

**Independent Test**: quickstart.md S2 — 계정 B 목록에 A 글 없음, A 글 URL 직접 접근 시 내용 미노출·홈 복귀

### Tests for User Story 2 (MANDATORY — write FIRST, watch them FAIL) ⚠️

- [X] T013 [P] [US2] (즉시 통과 — characterization으로 기록) RED: `lib/store.test.tsx`에 추가 — `pages`는 정확히 repo.listPages 반환값과 일치(다른 소스와 병합 없음 — 클라이언트는 RLS 스코프를 신뢰, FR-003/006). `app/(workspace)/doc/[id]/page.test.tsx`에 추가 — 로드 완료(hydrated) 후 목록에 없는 id로 진입 시 내용 미렌더 + `router.replace("/")` 호출(타인 글 = RLS로 0행 = 없는 글과 동일 경로). 실패 시 구현 필요, **기존 동작으로 즉시 통과하면 보존 검증(characterization)으로 기록**하고 T014는 무변경 확인만

### Implementation for User Story 2

- [X] T014 [US2] (T013 즉시 통과 — 무변경 확인으로 종료) T013이 RED인 경우에만: `app/(workspace)/doc/[id]/page.tsx`(및 필요시 `lib/store.tsx`)에서 hydrated 이전 리다이렉트 방지·없는 글 홈 복귀 보정. GREEN 확인
- [X] T015 [US2] (SQL 롤 시뮬레이션으로 자동 검증: A조회1/B조회0/B삭제0/B수정0/A보존1/잔여0 — 브라우저 2계정 확인은 사용자 몫으로 잔존) 수동 검증: quickstart.md S2 — 계정 A/B 교차 확인(목록·직접 URL), Supabase SQL로 A 글 보존 확인. 결과를 태스크 체크 시 기록

**Checkpoint**: US1+US2 동작 — 프라이버시 규칙 데이터 계층 강제 확인

---

## Phase 5: User Story 3 - 자신의 글만 삭제 (Priority: P3)

**Goal**: 확인 절차 후 본인 글 영구 삭제, 타인 글은 어떤 경로로도 삭제 불가

**Independent Test**: quickstart.md S3 — 삭제 확인/취소 흐름, 새로고침 후에도 삭제 유지, 타 계정 삭제 시도 0행

### Tests for User Story 3 (MANDATORY — write FIRST, watch them FAIL) ⚠️

- [X] T016 [P] [US3] RED: `lib/store.test.tsx`에 추가 — ① `deletePage(id)`가 repo.deletePage 성공 시 목록에서 제거·confirm 상태 해제·"글이 삭제되었어요" 토스트 ② repo 실패 시 글 보존 + 실패 토스트(FR-009) ③ askDelete/cancelDelete 확인 흐름은 기존 그대로(취소 시 삭제 없음). 실패 관찰

### Implementation for User Story 3

- [X] T017 [US3] GREEN(T016): `lib/store.tsx` — `deletePage`를 async repo 호출로 교체(성공 시에만 목록 제거). ConfirmDialog·askDelete UI는 변경 없음. `npm test` 전체 GREEN 확인
- [X] T018 [US3] (US2의 SQL 롤 시뮬레이션에서 검증 완료: B 삭제 시도 0행·A 글 보존 — 브라우저 확인·취소 흐름은 사용자 몫으로 잔존) 수동 검증: quickstart.md S3 — 확인·취소·영구 삭제, 계정 B의 A 글 삭제 시도가 0행(글 보존)임을 SQL로 확인. 결과 기록

**Checkpoint**: US1~US3 동작 — 핵심 요구(등록·조회·삭제 own-only) 완성

---

## Phase 6: User Story 4 - 로그아웃 상태의 안내 (Priority: P4)

**Goal**: 비로그인 접근 시 로그인 안내, 글 0개 계정은 빈 상태 안내 (기존 가드·빈 상태 UI가 새 스토어에서도 유지되는지 보존 검증)

**Independent Test**: quickstart.md S4 — 로그아웃 상태 `/` → `/login` 이동, 글 0개 로그인 → "아직 글이 없어요"

### Tests for User Story 4 (보존 검증 — 신규 프로덕션 코드 없음 전제) ⚠️

- [X] T019 [P] [US4] (즉시 통과 — 보존 검증 확인) `app/(workspace)/layout.test.tsx`(신규) — fake auth 세션 없음 주입 시 `router.replace("/login")` 호출·본문 미렌더(FR-008). `app/(workspace)/page.test.tsx`에 추가 — 세션 있음 + repo가 빈 배열 반환 시 "아직 글이 없어요" 빈 상태 렌더(시드 미생성). 기존 동작 보존 확인이 목적이므로 즉시 통과 허용; 실패하면 신규 결함 → T020에서 RED-GREEN으로 수정

### Implementation for User Story 4

- [X] T020 [US4] (T019 전부 통과 — 무변경 기록) T019 실패 시에만: `app/(workspace)/layout.tsx`·`app/(workspace)/page.tsx` 보정 후 GREEN 확인. 통과 시 무변경 기록

**Checkpoint**: 전 스토리 완성

---

## Phase 7: Polish & Cross-Cutting Concerns

- [X] T021 [P] (확인 완료 — 프로덕션 코드 0건, 정당한 잔존은 FR-010 검증 테스트·주석뿐. 불필요한 `localStorage.clear()` 4곳 삭제 + fake update/delete 반환을 실제 형태 `{data,error}`로 보정) 잔재 제거 확인 — `grep -rn "localStorage\|mininotion\|seedPages\|PersistedState" lib app components` 결과가 글 저장 용도 0건(FR-010), 죽은 코드 삭제
- [X] T022 (통과 — test 69/69 GREEN·무결, lint "No ESLint warnings or errors", build 성공·7페이지 생성. ESLint 미설치 상태였어서 eslint+eslint-config-next 도입·`.eslintrc.json` 추가로 게이트를 실행 가능하게 함) 완료 게이트(헌법 V) — `npm test`(전체 GREEN·무결 출력), `npm run lint`(무경고), `npm run build`(성공)를 실행하고 출력 확인
- [ ] T023 (테이블 구조 불변 SQL 재확인 완료: `page` 컬럼 정확히 5개(id, created_at, title, content, user_id)·RLS 정책 4개 존재. S1~S5 브라우저 수동 검증 + SC-004는 사용자 몫으로 잔존) quickstart.md 전체 수동 검증 — S1~S5 + SC-004(3초 내 반영) + 테이블 구조 불변 SQL 재확인, 결과 기록

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: 의존 없음 — 즉시 시작. 이후 모든 수동 검증의 전제
- **Phase 2 (Foundational)**: T002·T003은 즉시(병렬) → T004(T002 후) → T005(T003·T004 후) → T006(T005 후). **모든 스토리를 블록**
- **Phase 3~6 (US1~US4)**: Phase 2 완료 후. US1~US3의 GREEN 태스크는 모두 `lib/store.tsx`를 수정하므로 **스토리 간 병렬 금지, 우선순위 순차(P1→P2→P3→P4) 권장**. 각 스토리의 RED 태스크(다른 테스트 파일)는 [P]
- **Phase 7 (Polish)**: 원하는 스토리 완료 후 (최소 US1 이후 가능, 전체 완료 후 권장)

### 스토리 내부 순서

RED(실패 관찰) → GREEN(최소 구현·통과 관찰) → 수동 검증. GREEN 없이 RED 건너뛰기 금지 (헌법 I).

### Parallel Opportunities

- T002 ∥ T003 (서로 다른 신규 테스트 파일)
- 각 스토리의 RED 태스크끼리: T007 ∥ T008 ∥ T009 (서로 다른 테스트 파일)
- T021은 T022·T023과 별개로 선행 가능

## Parallel Example: Foundational

```bash
# 동시에 작성 (둘 다 RED 확인):
Task: "T002 lib/pageRepo.test.ts — 가짜 클라이언트로 CRUD·매핑·오류 검증"
Task: "T003 lib/store.test.tsx — fake repo/auth 주입, 로드·로그아웃·시드 제거 검증"
```

## Implementation Strategy

**MVP = Phase 1 + 2 + 3 (US1)**: RLS 정책 + 데이터 계층 + 등록·자동 저장·영구 유지. quickstart S1 통과 시 배포/데모 가능.
이후 US2(조회 제한 확인) → US3(삭제) → US4(보존 검증) → Polish를 증분 배달. 각 체크포인트에서 태스크 단위 커밋(헌법: 태스크/논리적 GREEN마다 커밋).

## Notes

- fake repo/auth는 DI prop으로 주입 — `vi.mock` 금지(헌법 I 목 정책). next/navigation만 프레임워크 경계 목 유지
- `page` 테이블 구조 변경 절대 금지 — 허용 DB 변경은 T001의 CREATE POLICY 4개뿐
- .env 파일은 훅 정책상 에이전트가 읽고 쓸 수 없음 — dev 서버 검증 전 사용자가 `.env.local` 준비 필요
