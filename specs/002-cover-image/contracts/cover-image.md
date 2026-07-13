# Contract: CoverImage component & cataas endpoint

**Feature**: 002-cover-image | **Date**: 2026-07-13

이 기능이 노출하는 인터페이스는 (A) 내부 UI 컴포넌트 계약과 (B) 소비하는 외부 HTTP 계약 두 가지다.

## A. Component contract — `components/CoverImage.tsx`

프레젠테이션 클라이언트 컴포넌트. 문서 페이지가 제목 입력창 위에 렌더한다.

### Props

| prop | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `refreshKey` | `string` | (필수) | 재조회 신호. 변경되면 새 이미지 조회를 시작한다. 문서 페이지가 `page.id`로 전달 → 문서당 1회 고정, 전환 시 재조회. |
| `endpoint` | `string` | `"https://cataas.com/cat/cute"` | 이미지 소스 기본 URL. 테스트에서 주입 가능. |
| `timeoutMs` | `number` | `5000` | 이 시간 내 미도착 시 error로 전환. 테스트에서 축소 주입 가능. |

> `any`/`@ts-ignore` 없이 명시 타입. 컴포넌트는 `"use client"`.

### Observable DOM / behavior contract

각 상태에서 관측 가능한 출력(테스트가 의존하는 계약):

| 상태 | 관측 가능한 DOM | 비고 |
|------|-----------------|------|
| **loading** | `.mn-skeleton` 요소가 존재하고, 로딩 스피너(회전 인디케이터)는 존재하지 않는다. `<img>`는 아직 표시 상태가 아니다(로드 전). | FR-003 |
| **loaded** | 컨테이너 내부 `<img>`가 표시되고 `src`에 현재 nonce가 포함된다. `alt` 속성은 빈 문자열. `.mn-skeleton` 없음. | FR-004, FR-009 |
| **error** | `role="button"` 이름 `"다시 시도"`가 존재. 깨진 이미지(`<img>` with broken src 표시)·스피너 없음. | FR-006, FR-007 |
| **모든 상태** | 루트 커버 컨테이너 높이 = `--cover-h`(불변). | SC-002 |

상태 전이 트리거(계약):

- 마운트 → `loading` (nonce 초기값으로 최초 요청).
- `refreshKey` prop 변경 → `loading`으로 재조회(nonce += 1, 새 `src`).
- `<img>` `load` 이벤트 → `loaded`.
- `<img>` `error` 이벤트 → `error`.
- `loading` 진입 후 `timeoutMs` 경과 → `error`.
- `error`에서 "다시 시도" 클릭 → `loading` 재요청(nonce += 1).
- 언마운트 → 진행 중 타이머 해제.

### Query guidance (테스트 계약 — 모킹 없음)

- 스켈레톤: `container.querySelector(".mn-skeleton")` (실제 스타일 클래스, 테스트 전용 속성 아님).
- 이미지: `container.querySelector("img")` — `alt=""`이라 `getByRole("img")`로는 잡히지 않음(장식용).
- 재시도 버튼: `screen.getByRole("button", { name: "다시 시도" })`.
- 로드/실패 구동: `fireEvent.load(img)` / `fireEvent.error(img)`.
- 타임아웃 구동: `vi.useFakeTimers()` + `vi.advanceTimersByTime(timeoutMs)`.

## B. External HTTP contract — cataas

| 항목 | 값 |
|------|-----|
| Method | `GET` |
| URL | `https://cataas.com/cat/cute?n=<nonce>` |
| 요청 헤더 | 없음(브라우저 `<img>` 기본) |
| 성공 응답 | `200`, `Content-Type: image/*` (이미지 바이트). `<img>`의 `load` 발화. |
| 실패 응답 | 비-2xx / 네트워크 오류 / CORS 실패 → `<img>`의 `error` 발화. |
| 무응답(멈춤) | `load`/`error` 미발화 → 컴포넌트의 `timeoutMs` 타이머가 error 처리. |
| 인증 | 없음(공개 오픈 API). |
| 멱등성/캐시 | URL별 캐시. `n` nonce로 매 조회 고유화하여 새 이미지·재로드 보장. |

> 제3자 서비스로 속도·가용성은 통제 불가(Assumptions). 실패·지연은 위 B의 실패/무응답 경로로 흡수되어
> UI는 항상 error 상태(중립 배경 + 재시도)로 안전하게 수렴한다.

## Design token contract (globals.css ↔ DESIGN.md 동시 갱신)

| 토큰/클래스 | 신규/재사용 | 정의 |
|-------------|-------------|------|
| `--cover-h` | 신규(§5.3 Layout) | `200px` — 커버 배너 고정 높이. |
| `--dur-slow` | 신규(§5.4 Motion) | `1200ms` — 스켈레톤 펄스 지속. |
| `@keyframes mn-skeleton` | 신규(§5.4) | `0%,100%{opacity:1} 50%{opacity:.55}`. |
| `.mn-skeleton` | 신규(§7 Page patterns) | `background: var(--surface-hover); animation: mn-skeleton var(--dur-slow) var(--ease-standard) infinite;` + `prefers-reduced-motion: reduce`에서 애니메이션 제거. |
| `--surface-hover`, `--ease-standard`, `--radius-md` | 재사용 | 스켈레톤 배경·이징·(필요 시)모서리. |
