# Research: 게시글 클라우드 저장 전환

**Feature**: 003-supabase-page-storage | **Date**: 2026-07-16

Technical Context에 NEEDS CLARIFICATION은 없었고, 설계 선택지가 갈리는 지점 6곳을 조사·확정했다.

## R1. 데이터 접근 경로: 클라이언트 supabase-js + RLS

- **Decision**: 화면(클라이언트)에서 기존 `lib/supabase.ts` 클라이언트로 `page` 테이블을 직접 CRUD하고,
  접근 제어는 RLS 정책으로 강제한다.
- **Rationale**: 앱이 이미 완전한 클라이언트 구조(`"use client"` 스토어, profile도 같은 방식)다. FR-006의
  "데이터 계층 강제"는 RLS가 정확히 충족하며(클라이언트를 우회한 직접 API 호출도 차단), 새 서버 구성 요소가 필요 없다.
- **Alternatives considered**:
  - Next.js Server Actions / Route Handlers: 세션 쿠키 연동(@supabase/ssr) 등 이동 부품 증가. 이미 검증된
    클라이언트 인증 흐름을 버리는 비용 대비 이득 없음 — YAGNI로 기각.
  - service-role 키 + 서버 검증: 키 관리 부담과 서버 필요. 기각.

## R2. RLS 정책: page 테이블에 own-only 4개 추가 (구조 변경 아님)

- **Decision**: 현재 `page`는 RLS enabled + 정책 0개(= deny-all, 어떤 클라이언트 요청도 실패)다.
  `profile`의 기존 명명 규칙(`profile_select_own` 등)을 따라 4개 정책을 추가한다:
  `page_select_own`(SELECT USING), `page_insert_own`(INSERT WITH CHECK), `page_update_own`(UPDATE USING+WITH CHECK),
  `page_delete_own`(DELETE USING) — 모두 `authenticated` 롤, `(select auth.uid()) = user_id` 조건.
- **Rationale**: CREATE POLICY는 테이블 구조(컬럼·타입·기본값·제약)를 건드리지 않으므로 FR-007 위반이 아니다.
  스펙 Assumptions에서 이미 "접근 규칙 설정은 구조 변경 금지와 충돌하지 않음"으로 확정. `(select auth.uid())`
  형태는 profile 정책과 동일하며 Supabase가 권장하는 initplan 최적화 형태다.
- **Alternatives considered**:
  - `user_id` 컬럼에 `default auth.uid()` 추가: 컬럼 기본값 변경 = 구조 변경 → 금지. insert 시 `user_id`를
    명시적으로 넣는 것으로 대체.
  - anon 롤 포함: 비로그인 접근은 요구에 없음(FR-001/008) — authenticated만.

## R3. DB 행 ↔ UI 모델 매핑 (icon·updatedAt 부재 대응)

- **Decision**: `PageRow`(id, created_at, title, content, user_id) → UI `Page`로 매핑:
  `icon`은 고정 `"📄"`, `updatedAt`은 `Date.parse(created_at)`, `title`/`content`의 `null`은 `""`로 정규화.
  UI `Page` 타입 형태는 유지해 화면 3곳의 렌더 코드를 그대로 살린다. 문서 화면의 "마지막 수정" 라벨은
  실제 의미에 맞게 "만든 날짜"로 바꾼다. 목록 정렬은 `created_at` 내림차순(최신 우선).
- **Rationale**: 테이블에 icon/updated_at 컬럼이 없고 추가할 수 없다(FR-007). 스펙 Assumptions에서 아이콘 고정·
  생성 시각 정렬로 확정됨. 라벨을 그대로 두면 수정해도 갱신되지 않는 시각을 "마지막 수정"이라 표기하는 거짓 UI가 된다.
- **Alternatives considered**:
  - 세션 한정 in-memory updatedAt 유지: 새로고침마다 리셋되는 반쪽 정보 — 혼란만 유발, 기각.
  - title/content를 nullable로 UI까지 전파: 화면 전반에 null 분기 확산 — 매핑 지점 1곳 정규화가 단순.

## R4. 자동 저장: 낙관적 로컬 반영 + 페이지별 디바운스 (~800ms)

- **Decision**: `updatePage`는 로컬 상태를 즉시 갱신(타이핑 반응성 유지)하고, 페이지 id별 디바운스 타이머(800ms)로
  `update().eq("id", …)`를 전송한다. 진행 상태를 스토어에 노출(`saving`)해 문서 화면이 "저장 중…"/"저장됨 ✓"을
  표시한다. 실패 시 토스트로 알린다(FR-009). 동시 편집은 마지막 저장 우선(스펙 Edge Case 확정).
- **Rationale**: 클래리파이 확정 사항(자동 저장, 저장 버튼 없음). 키 입력마다 네트워크 요청을 보내지 않으면서
  SC-004(3초 내 반영)를 충족하는 표준 패턴.
- **Alternatives considered**:
  - 키 입력마다 즉시 저장: 요청 폭주, 기각. / 저장 버튼: 클래리파이에서 기각됨.
  - beforeunload flush, 충돌 감지(버전 칼럼): 버전 칼럼은 구조 변경이라 불가, flush는 YAGNI — Edge Case
    "마지막 저장 우선"으로 충분.

## R5. 테스트 전략: DI 우선, 목 정책 준수

- **Decision**: 두 겹의 의존성 주입으로 목 정책을 지킨다.
  1) `pageRepo` 함수들은 Supabase 클라이언트를 매개변수로 받는다(기본값 = 실제 `supabase`). 단위 테스트는
     실제 쿼리 체인(`from("page").select().eq().order()` 등)을 그대로 구현하고 **완전한 행 구조**를 반환하는
     가짜 클라이언트를 주입한다.
  2) `StoreProvider`는 선택적 `repo` prop(기본값 = 실제 pageRepo)을 받는다. 스토어·화면 테스트는 인메모리
     fake repo를 주입해 실제 상태 전이 행동을 검증한다 — `vi.mock` 없이.
  인증 상태는 기존 테스트 셋업(vitest.setup.ts의 env 스텁) 위에서 `supabase.auth`의 세션 응답을 최소 지점에서
  제어한다(기존 page.test.tsx가 쓰는 방식을 따름).
- **Rationale**: 헌법 목 정책 — 실제 행동 검증 우선, 목은 최후 수단이며 완전한 데이터 구조 반영 필수.
  DI 기본값 패턴은 프로덕션 코드에 테스트 전용 메서드를 넣지 않으면서 주입 지점을 제공한다.
- **Alternatives considered**:
  - `vi.mock("@/lib/pageRepo")`: 모듈 경계 목킹은 DI로 대체 가능할 때 정책상 후순위 — 기각.
  - 실 Supabase 대상 통합 테스트: 네트워크·시크릿 필요, CI 불가 — quickstart 수동 검증으로 대체.

## R6. 시드·localStorage 제거와 빈 상태

- **Decision**: `seedPages()`, `STORAGE_KEY`, `PersistedState`, hydrate/persist effect를 모두 삭제한다.
  닉네임은 이미 profile 테이블에서 로드되므로 localStorage 백업이 필요 없다. 글 0개 화면은 홈에 이미 구현된
  빈 상태 블록("아직 글이 없어요" + /page 유도)을 그대로 재사용한다.
- **Rationale**: 클래리파이 확정(이전 없음, 데모 글 생성 없음, 빈 상태 안내). FR-010. 기존 빈 상태 UI가 스펙
  요구(빈 목록 + 새 글 만들기 유도)와 정확히 일치 — 신규 디자인 작업 불필요.
- **Alternatives considered**: 로컬 데이터 1회 이전 / 선택 UI — 클래리파이에서 기각됨.
