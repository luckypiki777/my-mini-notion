# Quickstart / Validation: Document Cover Image

**Feature**: 002-cover-image | **Date**: 2026-07-13

이 문서는 커버 이미지 기능이 end-to-end로 동작함을 증명하는 검증 가이드다. 구현 코드는 포함하지 않는다
(상세는 [contracts/cover-image.md](./contracts/cover-image.md), [data-model.md](./data-model.md) 참조).

## Prerequisites

- Node/의존성 설치 완료(`node_modules` 존재). 미설치 시 `npm install`.
- 기준 문서: `app/(workspace)/doc/[id]/page.tsx`, 신규 `components/CoverImage.tsx`.

## Automated validation (권장 순서 — TDD)

각 유닛은 실패 테스트(RED)를 먼저 관찰한 뒤 최소 구현(GREEN)한다.

```bash
# 단일 파일 RED/GREEN 루프
npm test components/CoverImage.test.tsx
npm test "app/(workspace)/doc/[id]/page.test.tsx"

# 전체 게이트
npm test
npm run lint
npm run build
```

### 커버할 테스트 시나리오 (컴포넌트 — `components/CoverImage.test.tsx`)

| # | 시나리오 | 기대 | 근거 |
|---|----------|------|------|
| 1 | 마운트 직후 | `.mn-skeleton` 존재, 스피너 없음 | FR-003, SC-003 |
| 2 | `fireEvent.load(img)` 후 | `<img>` 표시, `.mn-skeleton` 사라짐 | FR-004 |
| 3 | 로드된 `<img>`의 `alt` | 빈 문자열(`alt=""`) | FR-009 |
| 4 | `fireEvent.error(img)` 후 | "다시 시도" 버튼 표시, 깨진 이미지·스피너 없음 | FR-006/007 |
| 5 | fake timer로 `timeoutMs` 경과(로드/에러 없이) | error 상태(재시도 버튼) | FR-007, SC-005 |
| 6 | "다시 시도" 클릭 | 다시 `loading`(스켈레톤), `src`의 nonce 증가 | FR-008 |
| 7 | `refreshKey` prop 변경(rerender) | 다시 `loading`, `src` nonce 증가(재조회) | FR-006 |
| 8 | 상태 전이(loading→loaded→error) 간 | 루트 컨테이너 높이 불변 | SC-002 |

### 커버할 테스트 시나리오 (통합 — 문서 페이지)

| # | 시나리오 | 기대 | 근거 |
|---|----------|------|------|
| A | 문서 페이지 렌더 | 커버 컨테이너가 제목 입력창(`.mn-title-in`)보다 **DOM 상 앞**에 위치 | FR-001 |
| A2 | 제목 편집 | 커버 이미지 `src`가 그대로(문서당 고정, 편집으로 안 바뀜) | FR-006 |
| B | 기존 글자수 카운터 테스트 | 회귀 없음(커버 추가 후에도 전부 GREEN) | 회귀 방지 |

> 네트워크는 모킹하지 않는다. jsdom에서 `<img>`는 네트워크를 수행하지 않으므로 `load`/`error` 이벤트를
> 직접 발화하고 5초는 fake timer로 전진시켜 실제 동작을 결정적으로 검증한다(Constitution I).

## Manual validation (`npm run dev`)

```bash
npm run dev
# 브라우저에서 로그인 → 사이드바에서 아무 문서 열기 (예: /doc/p1)
```

1. **커버 표시(US1)**: 제목 입력창 위쪽에 고정 높이 배너가 보이고, 잠시 후 고양이 사진으로 채워진다.
2. **스켈레톤(US2)**: DevTools Network를 *Slow 3G*로 throttle 후 문서를 다시 열면, 스피너가 아닌
   회색 펄스 스켈레톤이 커버 크기 그대로 표시되다가 이미지로 교체된다. 이때 제목/본문 위치는 움직이지 않는다.
3. **세션 중 고정 / 전환 시 재조회(FR-006)**: 제목을 입력해도 커버는 그대로 유지된다. 사이드바에서 다른 문서로 전환하면 새 고양이로 갱신된다(높이는 그대로).
4. **실패 + 재시도(US3)**: DevTools에서 `cataas.com`을 차단(request blocking)하거나 오프라인으로 전환 후
   문서를 열면, 5초 내 중립 배경 + "다시 시도" 버튼이 나타난다. 차단 해제 후 버튼을 누르면 다시 로딩된다.
5. **접근성**: 스크린리더가 커버 이미지를 읽지 않는다(장식용 빈 alt).

## Done criteria

- [ ] 위 자동 테스트 전부 GREEN(pristine 출력).
- [ ] `npm run lint` 무경고, 타입 에러 없음.
- [ ] `npm run build` 성공.
- [ ] 신규 토큰/키프레임/클래스가 `app/globals.css`와 `DESIGN.md`에 **같은 커밋**으로 반영.
- [ ] 수동 시나리오 1–5 확인.
