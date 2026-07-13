# Implementation Plan: Document Cover Image

**Branch**: `002-cover-image` | **Date**: 2026-07-13 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/002-cover-image/spec.md`

## Summary

문서 상세 페이지(`app/(workspace)/doc/[id]/page.tsx`)의 제목 입력창 위쪽에 고양이 사진(cataas
`https://cataas.com/cat/cute`)을 채운 고정 높이 커버 배너를 추가한다. 로딩 중에는 스피너가 아닌
**스켈레톤**(CSS 펄스)을 커버 영역과 동일한 크기로 표시하고, 이미지가 도착하면 교체하되 아래 요소의
세로 위치는 흔들리지 않는다(레이아웃 시프트 0). 5초 내 미도착 또는 로딩 실패 시 **중립 배경 + "다시
시도" 버튼**으로 마무리하며, 커버는 **문서 편집으로 리렌더될 때마다 새로 조회**된다(clarify 2026-07-13).

기술 접근: 순수 프레젠테이션 클라이언트 컴포넌트 `CoverImage`를 신설한다. 이미지는 `<img>`의
`onLoad`/`onError` 이벤트로 상태(`loading | loaded | error`)를 관리하고, 5초 `setTimeout`으로 무한
로딩을 방지한다. 재조회 트리거는 `page.id + page.updatedAt`에서 파생한 `refreshKey`로, 편집 시
`updatedAt`이 갱신되는 기존 store 동작에 얹어 루프 없이 구현한다. 스켈레톤/커버 시각 값은 기존 뉴트럴·
이징 토큰을 재사용하고, 부족한 값(펄스 지속시간, 커버 높이, 스켈레톤 키프레임/클래스)만 신규 토큰으로
추가하며 `app/globals.css`와 `DESIGN.md`를 같은 커밋에서 갱신한다.

## Technical Context

**Language/Version**: TypeScript 5.7 (`strict`), React 19, Next.js 15 (App Router)

**Primary Dependencies**: next 15.1, react 19, react-dom 19 (런타임 추가 의존성 없음 — 외부 이미지는
브라우저 `<img>`로 로드)

**Storage**: N/A — 커버는 비영구(ephemeral) 상태. `localStorage`의 `PersistedState`/`Page` 스키마는
변경하지 않는다(FR-006 재조회, Assumptions 비저장).

**Testing**: Vitest 4 + @testing-library/react 16 + @testing-library/user-event + jsdom. 이미지
로드/실패는 `fireEvent.load`/`fireEvent.error`로, 5초 타임아웃은 `vi.useFakeTimers()`로 실제 동작을
구동한다(네트워크 모킹 없음 — Constitution I).

**Target Platform**: 최신 브라우저(워크스페이스 웹 앱). 대상 화면은 문서 상세 페이지 한 곳.

**Project Type**: Web application (Next.js single project) — `app/`, `components/`, `lib/`.

**Performance Goals**: 스켈레톤은 문서 진입과 동시에 즉시 표시(SC-001). 커버 상태 전환 시 레이아웃
시프트 0(SC-002). 커버 로딩 실패 판정 임계 5초(FR-007, SC-005).

**Constraints**: 인라인 스타일 + CSS 변수만 사용(별도 CSS 프레임워크 없음). 시맨틱 별칭 우선. 신규
토큰은 `globals.css`+`DESIGN.md` 동시 갱신. `any`/`@ts-ignore` 금지. 스피너 사용 금지(스켈레톤만).

**Scale/Scope**: 신규 컴포넌트 1개(`CoverImage`) + 문서 페이지 1곳 통합 + 토큰/키프레임 소폭 추가.
화면 1개 영향, 사이드바·로그인·마이·홈 무영향.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

Derived from `.specify/memory/constitution.md` v1.0.0. Each gate MUST be satisfied (or its
violation justified in Complexity Tracking below).

- [x] **I. TDD (NON-NEGOTIABLE)**: 모든 유닛은 실패 테스트 우선(Red→Green→Refactor). `CoverImage`의
      상태 전이(loading/loaded/error/timeout/retry/refetch)와 문서 페이지 통합(커버가 제목 위에 렌더)을
      먼저 실패 테스트로 작성한다. 네트워크는 모킹하지 않고 실제 DOM 이벤트 + fake timer로 구동한다
      (`testing-anti-patterns.md` 준수: 실제 동작 검증, mock 존재 단언 금지, 테스트 전용 프로덕션 메서드
      금지 — 쿼리는 실제 스타일 클래스/역할/텍스트로 수행).
- [x] **II. Design System Fidelity**: 착수 전 `DESIGN.md`를 읽음. 스켈레톤 배경은 기존 `--surface-hover`,
      이징은 `--ease-standard`를 재사용. 신규로 `--dur-slow`(펄스 지속), `--cover-h`(커버 높이),
      `@keyframes mn-skeleton`, `.mn-skeleton` 클래스만 추가하며 `app/globals.css`와 `DESIGN.md`(§3/§5/§7)를
      **같은 커밋**에서 갱신한다. 컴포넌트는 시맨틱 별칭을 우선 참조한다.
- [x] **III. Type Safety & Static Gates**: `strict` 유지, `any`/`@ts-ignore` 없음. `CoverImage` props와
      상태는 명시 타입. `npm run lint` 무경고 목표.
- [x] **IV. Simplicity & YAGNI**: 외부 라이브러리 없이 `<img>` + 로컬 상태로 최소 구현. 재조회는 기존
      `updatedAt` 신호에 얹어 별도 인프라 없이 실현. 추측성 옵션/추상화 없음.
- [x] **V. Verification Before Completion**: 완료 게이트로 `npm test`(단위+통합), `npm run lint`,
      `npm run build`를 pristine 출력으로 관찰. quickstart.md에 수동 검증 시나리오 명시.

**Initial gate: PASS** — 위반 없음. (Post-design 재점검은 Phase 1 이후 하단 참조.)

## Project Structure

### Documentation (this feature)

```text
specs/002-cover-image/
├── plan.md              # This file (/speckit-plan command output)
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output
│   └── cover-image.md    # CoverImage 컴포넌트 계약 + cataas 외부 HTTP 계약
├── checklists/
│   └── requirements.md   # (기존) 스펙 품질 체크리스트
└── tasks.md             # Phase 2 output (/speckit-tasks — NOT created here)
```

### Source Code (repository root)

```text
app/
├── globals.css                     # (수정) :root에 --dur-slow, --cover-h / @keyframes mn-skeleton / .mn-skeleton
└── (workspace)/doc/[id]/
    ├── page.tsx                    # (수정) 스크롤 영역 최상단에 <CoverImage> 삽입 (제목 입력창 위)
    └── page.test.tsx               # (수정) 커버가 제목 위에 렌더되는 통합 테스트 추가

components/
├── CoverImage.tsx                  # (신규) 프레젠테이션 커버 컴포넌트: loading/loaded/error + 5s 타임아웃 + 재시도
└── CoverImage.test.tsx             # (신규) 상태 전이/타임아웃/재시도/재조회/스켈레톤/빈 alt 단위 테스트

DESIGN.md                           # (수정) §3(스켈레톤 색 재사용 주기), §5.3 --cover-h, §5.4 --dur-slow+mn-skeleton, §7 .mn-skeleton, §6.5/§8.2 CoverImage 문서화
```

**Structure Decision**: 기존 단일 Next.js 프로젝트 구조를 그대로 따른다. 신규 컴포넌트는 여타 합성
컴포넌트(`CharCounter` 등)와 같이 `components/` 루트에 두고 테스트를 colocate한다. 디자인 토큰은
`app/globals.css`의 `:root`가 유일한 진실 공급원이며 `DESIGN.md`가 이를 따른다.

## Complexity Tracking

> Constitution Check에 위반이 없으므로 비워 둔다.

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| (없음)    | —          | —                                   |

## Post-Design Constitution Re-Check

Phase 1(연구·데이터 모델·계약·quickstart) 설계 후 재점검 결과 **PASS**:

- 신규 토큰 4종(`--dur-slow`, `--cover-h`, `@keyframes mn-skeleton`, `.mn-skeleton`)은 스켈레톤·커버에
  필수이며 기존 토큰으로 대체 불가함을 확인 → `globals.css`+`DESIGN.md` 동시 갱신 계획 유지(II).
- 재조회를 `updatedAt` 파생 `refreshKey`로 구현하는 방식은 새로운 상태·저장소 없이 실현되어 단순성 유지(IV).
- 모든 관측 가능한 상태(스켈레톤/이미지/실패·재시도)를 네트워크 모킹 없이 테스트 가능함을 계약에서 확인(I).
- 위반·복잡도 추가 없음 → Complexity Tracking 공란 유지.
```
