# Research: My Page Self-Introduction (자기소개)

**Date**: 2026-07-16 | **Plan**: [plan.md](./plan.md)

Technical Context에 NEEDS CLARIFICATION은 없다. 아래는 설계 확정을 위해 조사·결정한 항목이다.

## R1. 저장 위치 — 기존 `profile.introduction` 컬럼

- **Decision**: Supabase `public.profile` 테이블에 **이미 존재하는** `introduction` 컬럼(text, nullable)에 저장한다. 스키마 변경 없음.
- **Rationale**: 실 DB 조회로 컬럼 존재를 확인했다(2026-07-16, spec Clarifications). 사용자 제약 "내가 만든 DB 테이블 구조 변경 금지"(FR-010)를 어떤 해석으로도 위반하지 않으면서, 별명과 동일한 계정 단위 지속성(FR-004)을 얻는 유일하게 변경 0인 선택지다.
- **Alternatives considered**:
  - 인증 계정 메타데이터(`auth.updateUser({ data })`) — 컬럼이 이미 있으므로 불필요한 이원화. 기각.
  - 신규 전용 테이블 — 스키마 오브젝트 추가, 제약 해석상 위험. 기각.
  - localStorage — 기기 간·재로그인 지속성(FR-004) 불충족. 기각.

## R2. 저장 흐름 — `saveProfile(name, introduction)` 단일 upsert 확장

- **Decision**: 기존 `saveProfile(name)`의 시그니처를 `saveProfile(name, introduction)`으로 확장하고, 한 번의 `upsert({ user_id, name, introduction }, { onConflict: "user_id" })`로 별명과 자기소개를 함께 저장한다. 마이페이지의 기존 단일 "저장" 버튼에 통합한다(spec Assumptions).
- **Rationale**: profile은 1행 1사용자 구조라 같은 행의 두 컬럼을 한 왕복에 쓰는 것이 가장 단순하고, "별명+자기소개 동시 수정 → 둘 다 반영"(FR-009, US2-AC3)을 원자적으로 만족한다.
- **Alternatives considered**:
  - 자기소개 전용 저장 함수/버튼 — 저장 버튼 2개는 UI 복잡도만 증가(YAGNI). 기각.
  - `update()` 사용 — 트리거 이전 가입 계정 등 행 부재 케이스에서 실패. 기존 코드와 동일하게 `upsert` 유지.

## R3. 빈 값 정규화 — 앞뒤 공백 trim, 공백만이면 `null`

- **Decision**: 저장 시 앞뒤 공백(스페이스·줄바꿈)을 trim하고, 결과가 빈 문자열이면 DB에 `null`을 쓴다(FR-007). 내부 줄바꿈·공백은 보존한다(spec Edge Case "여러 줄"). 화면 상태는 trim된 문자열(빈 값이면 `""`)로 유지한다.
- **Rationale**: 기존 `name` 저장(`trimmed || null`)과 동일한 규약이라 코드·데이터 일관성이 유지된다. nullable 컬럼에서 "미등록"의 표준 표현은 `null`이다.
- **Alternatives considered**: 빈 문자열 `""` 저장 — "미등록"과 "빈 글" 두 상태가 생겨 조회 로직이 복잡해짐. 기각.

## R4. localStorage 미러링 — 자기소개에는 적용하지 않음

- **Decision**: `PersistedState`(localStorage)에 introduction을 추가하지 않는다.
- **Rationale**: 별명 미러는 인증 전 홈 인사말 표시에 쓰이지만, 자기소개는 인증이 보장된 마이페이지에서만 노출되고 그 시점엔 `loadProfile`이 DB 값을 제공한다. 필요 없는 캐시는 YAGNI(원칙 IV)이며 이중 진실 공급원을 만든다.
- **Alternatives considered**: nickname과 대칭으로 미러링 — 사용처가 없어 기각.

## R5. 500자 제한 집행 — 코드 포인트 기준 clamp + `N/500` 카운터

- **Decision**: 제한/표시 모두 **유니코드 코드 포인트** 기준으로 통일한다. 입력 onChange에서 `Array.from(value).slice(0, 500)`으로 잘라내고(clamp), 표시는 기존 `countChars()`(`lib/count.ts`)를 재사용해 `{count}/500` 형태로 보여준다(FR-006). 상수 `INTRO_MAX_LENGTH = 500`은 `lib/intro.ts`에 둔다.
- **Rationale**: 이 프로젝트의 글자 수 정의는 이미 `countChars`(코드 포인트)로 확정돼 있다(001 기능). textarea `maxLength` 속성은 UTF-16 단위라 서로게이트 쌍(이모지)에서 카운터와 어긋나고 이모지를 반으로 자를 수 있다. 하나의 카운팅 규약으로 통일하는 쪽이 검증 가능하고 일관적이다.
- **Alternatives considered**: `maxLength={500}` 속성 — 단위 불일치(위 사유)로 기각. 저장 시점 검증만 하고 입력은 자유 — 한도 초과 입력을 허용했다가 저장 거부하는 UX는 스펙 Edge("초과 입력이 저장되지 않도록 막고")보다 나쁨. 기각.

## R6. RLS/권한 — 기존 정책 재사용, 스모크 검증으로 확인

- **Decision**: `profile` 테이블은 RLS가 활성화되어 있고 기존 코드가 같은 행에 `name`을 upsert하고 있으므로, 같은 행의 `introduction` 컬럼 추가 기입은 기존 행 단위 정책 하에서 동작한다고 판단한다. 별도 정책 변경 없음. quickstart의 수동 스모크 시나리오로 실계정 저장·재조회를 확인한다.
- **Rationale**: RLS는 행 단위이며 컬럼 단위 권한이 설정된 정황이 없다. DB 변경 금지 제약상 정책도 건드리지 않는다.
- **Risk**: 만약 컬럼 단위 grant가 걸려 있어 저장이 실패하면 — 코드는 실패 토스트로 안전하게 동작하며(FR-005), 해결은 사용자(DB 소유자)에게 정책 확인을 요청한다(코드로 우회하지 않음).

## R7. 테스트 전략 — 실제 StoreProvider + supabase 모듈 경계만 대체

- **Decision**: 기존 `app/(workspace)/doc/[id]/page.test.tsx`의 패턴을 따라 컴포넌트 테스트는 **실제 `StoreProvider` + 실제 MyPage**를 렌더하고, 네트워크 경계인 `@/lib/supabase` 모듈만 `vi.mock`으로 대체한다. 대체 클라이언트는 스토어가 사용하는 실제 응답 형태를 완전하게 반영한다: `auth.getSession → { data: { session } }`, `auth.onAuthStateChange → { data: { subscription: { unsubscribe } } }`, `from("profile").select().eq().maybeSingle() → { data: { name, introduction }, error }`, `upsert → { error }`. MyPage는 인증 필요 화면이므로 가짜 세션을 주입해 렌더 가드를 통과시킨다.
- **Rationale**: 헌장 원칙 I의 모킹 정책 — 실제 동작 검증 우선, 모킹은 불가피한 최저 경계(외부 네트워크 클라이언트)에서만, 완전한 데이터 형태로. `next/navigation`도 기존 테스트처럼 프레임워크 경계로서만 mock한다.
- **Alternatives considered**: 스토어 컨텍스트 자체를 가짜로 주입 — 스토어 로직(정규화·upsert 페이로드)이 검증 범위에서 빠져 mock 동작만 검증하게 됨. 기각. 순수 정규화·clamp 로직은 `lib/intro.ts`로 분리해 mock 없이 단위 테스트한다.

## R8. 성공 토스트 문구

- **Decision**: 저장 성공 시 "프로필이 저장되었어요"(별명+자기소개 통합 저장을 반영), 실패 시 기존 "저장에 실패했어요. 다시 시도해 주세요" 유지. 별명 미입력 검증 토스트 "별명을 입력해 주세요"는 그대로 유지(FR-009).
- **Rationale**: 저장 대상이 별명 단독에서 프로필(별명+자기소개)로 넓어졌으므로 문구가 실제 동작을 정확히 설명해야 한다. 실패·검증 경로는 기존 동작 보존.
- **Alternatives considered**: "별명이 저장되었어요" 유지 — 자기소개만 수정한 경우 오해 유발. 기각.
