# Phase 0 Research: Document Cover Image

**Feature**: 002-cover-image | **Date**: 2026-07-13

스펙에는 미해결 `NEEDS CLARIFICATION`이 없다(2026-07-13 clarify에서 실패 UX·재조회·타임아웃·alt 확정).
아래는 구현 접근의 기술 결정 기록이다.

## D1. 이미지 로딩 메커니즘 — `<img>` 요소 vs `fetch`+blob

- **Decision**: 브라우저 `<img>` 요소에 cataas URL을 직접 지정하고 `onLoad`/`onError`로 상태를 관리한다.
- **Rationale**: cataas `https://cataas.com/cat/cute`는 URL 자체가 이미지 바이트를 반환하므로 `<img src>`로
  충분하다. `fetch`+blob은 CORS·objectURL 수명관리·에러 처리를 늘리기만 한다(YAGNI). `<img>`는 브라우저가
  디코딩·표시를 담당하고 `onLoad`/`onError`가 그대로 상태 신호가 된다.
- **Alternatives considered**: `fetch`로 Blob을 받아 `URL.createObjectURL` — CORS 및 메모리 해제 부담으로 기각.
  Next.js `<Image>` — 외부 도메인 화이트리스트·최적화 파이프라인이 필요하고 랜덤·캐시버스팅 URL과 상충하여 기각.

## D2. 재조회 시점 — 문서당 1회 고정, 전환 시 재조회

- **Decision**: 재조회 트리거를 `refreshKey = page.id`로 파생한다. `CoverImage`는 `refreshKey`가 바뀔
  때마다 새 캐시버스팅 URL로 로딩을 다시 시작한다. 마운트 시 최초 1회 로드하고, `page.id`가 바뀌지 않는
  한(=같은 문서 편집 중) 다시 조회하지 않는다.
- **Rationale**: 커버는 문서의 정체성을 보여 주는 장식이므로 한 문서를 보는 동안 안정적으로 고정되는 편이
  자연스럽다. `page.id`만 신호로 쓰면 제목/본문 편집(잦은 리렌더)에는 무반응이고, 다른 문서로 전환할 때만
  새 고양이를 조회한다. `onLoad`는 `status`만 바꾸고 `refreshKey`는 바꾸지 않으므로 **무한 재요청 루프가
  없다**.
- **Alternatives considered**:
  - *`${page.id}:${page.updatedAt}` (리렌더/편집마다 재조회)* — 2026-07-13 최초 clarify에서 택했다가, 제목
    입력마다 커버가 바뀌고 외부 API 호출이 잦아지는 산만함 때문에 사용자가 "문서당 1회 고정"으로 변경하여 기각.
  - *매 React 렌더마다 새 URL 계산* — `onLoad`→setState→렌더→새 URL→재로딩의 무한 루프를 유발하여 기각.
- **Note**: 컴포넌트 계약(`refreshKey` 변경 시 재조회)은 그대로다 — 바뀐 것은 문서 페이지가 전달하는
  `refreshKey` 값뿐이다. SC-002(높이 고정)로 전환 시에도 레이아웃은 흔들리지 않는다.

## D3. 캐시 버스팅(매 조회마다 새 고양이 + onLoad 재발화)

- **Decision**: 각 조회 URL에 단조 증가 nonce 쿼리(`?n=<counter>`)를 붙인다. 카운터는 컴포넌트 로컬 상태로,
  (a) `refreshKey` 변경, (b) "다시 시도" 클릭 시 증가한다.
- **Rationale**: 브라우저는 URL 단위로 캐시하므로 동일 URL은 `onLoad`가 재발화하지 않고 같은 이미지를 준다.
  nonce로 URL을 매번 바꿔야 새 요청·새 고양이·새 `onLoad`가 보장된다.
- **Alternatives considered**: 타임스탬프(`Date.now()`) — 유효하나 단조 카운터가 테스트에서 결정적이라 선호.

## D4. 5초 타임아웃(무한 로딩 방지)

- **Decision**: `loading` 진입 시 `setTimeout(…, timeoutMs=5000)`을 걸고, 만료 시 `status='error'`로 전환한다.
  `onLoad`/`onError`/언마운트/재조회 시 타이머를 `clearTimeout`한다.
- **Rationale**: FR-007·SC-005의 "5초 후 실패". `onError`는 조용히 멈춘 연결에서는 발화하지 않으므로 타이머가
  안전망이다. `timeoutMs`는 prop 기본값으로 두어 테스트에서 짧게 주입하거나 fake timer로 5초를 전진시킨다.
- **Alternatives considered**: 타임아웃 없이 `onError`만 의존 — 멈춘 연결에서 스켈레톤이 무한 지속되어 기각.

## D5. 스켈레톤(스피너 금지) — CSS 펄스

- **Decision**: `loading` 동안 커버 영역과 동일 크기의 `.mn-skeleton` 블록을 표시한다. 스타일은
  `background: var(--surface-hover)` + `animation: mn-skeleton var(--dur-slow) var(--ease-standard) infinite`
  (`@keyframes mn-skeleton { 0%,100%{opacity:1} 50%{opacity:.55} }`). `prefers-reduced-motion: reduce`에서
  애니메이션을 끈다.
- **Rationale**: 스피너를 배제하고(FR-003) 정적 자리표시자로 로딩을 표현. 색은 기존 뉴트럴 별칭 재사용,
  이징도 기존 `--ease-standard` 재사용 → 신규 색 토큰 불필요. 펄스 지속시간(~1.2s)만 기존에 없어
  `--dur-slow`를 신설한다(기존 `--dur-fast`/`--dur-med`는 120/200ms로 펄스에 부적합).
- **Alternatives considered**: 그라디언트 쉬머(2색 이동) — 시각적으로 화려하나 새 색 토큰·복잡도 증가로 기각.

## D6. 실패 UX — 중립 배경 + "다시 시도" 버튼

- **Decision**: `error` 상태에서 커버 영역(높이 유지)에 중립 배경을 깔고 기존 `Button`(secondary size sm)로
  "다시 시도"를 표시한다. 클릭 시 nonce 증가 + `status='loading'`으로 재요청한다(FR-008).
- **Rationale**: clarify에서 사용자가 선택한 옵션. 기존 DS `Button`을 재사용해 시각 일관성 유지. 커버 높이를
  유지하므로 실패 전환에도 레이아웃 시프트가 없다(SC-002).
- **Alternatives considered**: 영역 접기 / 자동 무한 재시도 — clarify에서 기각.

## D7. 접근성 — 장식용 빈 alt

- **Decision**: 커버 `<img alt="">`로 렌더해 보조기술이 건너뛰게 한다(FR-009). 스켈레톤/실패 컨테이너는
  장식적 표시로 별도 라이브 영역·역할을 부여하지 않는다.
- **Rationale**: 커버는 순수 장식(정보 전달 아님). `CharCounter`가 `aria-live`를 의도적으로 배제한 기존
  패턴과 동일 철학.

## D8. 배치 — 스크롤 영역 최상단 풀블리드 배너

- **Decision**: 문서 페이지의 스크롤 컨테이너(`flex:1; overflow:auto`) 첫 자식으로 커버를 두어 폭 100%,
  고정 높이 `--cover-h`(200px)의 배너로 표시한다. 그 아래에 기존 중앙 정렬 720 컬럼(아이콘→제목→…)이 온다.
- **Rationale**: "제목 입력창 위"(FR-001)를 충족하며 Notion식 상단 배너 관례와 일치. 스크롤 영역 안에 두어
  본문과 함께 스크롤된다. 풀블리드는 스크롤 컨테이너에 패딩이 없고 패딩이 내부 컬럼에 있는 현재 구조에서
  자연히 얻어진다.
- **Alternatives considered**: 720 컬럼 내부(제목 바로 위)만 차지 — 가능하나 배너감이 약함. 시각 폴리시는
  구현 단계에서 확정하되 기본은 풀블리드.

## D9. 테스트 전략(모킹 없음)

- **Decision**: RTL로 실제 컴포넌트를 렌더하고 상태 전이를 실제 DOM 이벤트로 구동한다:
  로드 성공 `fireEvent.load(img)`, 실패 `fireEvent.error(img)`, 타임아웃 `vi.useFakeTimers()` +
  `vi.advanceTimersByTime(5000)`. 쿼리는 실제 스타일 클래스(`.mn-skeleton`)/역할(button)/텍스트("다시 시도")로
  수행하고 `data-testid` 남용·mock 존재 단언을 피한다. 네트워크는 모킹하지 않는다.
- **Rationale**: Constitution I 및 `testing-anti-patterns.md` 준수(실제 동작 검증, fake timer 우선).
  jsdom은 `<img>` 네트워크를 수행하지 않으므로 이벤트를 직접 발화해 결정적으로 검증한다.

## D10. 레이아웃 시프트 0 보장

- **Decision**: loading/loaded/error 세 상태 모두 동일한 고정 높이 컨테이너(`--cover-h`) 안에서 렌더한다.
  이미지는 `width:100%; height:100%; object-fit:cover`로 영역을 채우고 넘침은 잘린다(FR-005).
- **Rationale**: 상태가 바뀌어도 커버 박스 크기가 불변이라 아래 제목/본문의 세로 위치가 이동하지 않는다(SC-002).

## 미해결/후속

- 없음. 커버의 정확한 높이·여백 등 미세 시각 값은 `--cover-h` 기본 200px로 시작하고 구현 시 조정하되
  토큰·`DESIGN.md`를 동시 갱신한다.
