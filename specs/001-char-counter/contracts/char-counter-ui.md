# Contract: `CharCounter` (표시 컴포넌트) + 편집 페이지 배선

**Module**: `components/CharCounter.tsx`, 배선 `app/(workspace)/doc/[id]/page.tsx`
**Feature**: `001-char-counter`

## 컴포넌트 시그니처

```ts
interface CharCounterProps {
  count: number;   // 표시할 코드 포인트 수 (>= 0)
}
export function CharCounter({ count }: CharCounterProps): JSX.Element;
```

- 표시 전용(presentational). 자체 상태·계산 없음 — `count`를 받아 렌더만 한다.
- 렌더 텍스트: 한국어 관례 라벨 `"{count}자"` (예: `0자`, `5자`).

## UI 동작 계약

| # | Given | When | Then | 근거 |
|---|-------|------|------|------|
| U1 | 편집 화면, 빈 본문 | 렌더 | `0자` 표시(숨기지 않음) | FR-005 |
| U2 | 편집 화면 | 본문에 "안녕하세요" 입력 | `5자` 표시 | US1 / FR-002 |
| U3 | 본문 있음 | 글자 추가/삭제 | 카운트가 즉시 증가/감소 | US1 |
| U4 | 100자 붙여넣기 | 렌더 | `100자` 표시 | US2 |
| U5 | 저장된 문서 다시 열기 | 마운트 | 즉시 그 문서의 현재 글자 수 표시 | FR-004 / US2 |
| U6 | 문서 A→B 전환 | 라우트 변경 | B의 글자 수로 갱신(A 값 잔류 없음) | FR-009 |
| U7 | 제목만 입력, 본문 비어 있음 | 렌더 | 카운트는 `0`(제목 미포함) | FR-007 |

## 배치 계약 (FR-003 / US3)

- 카운터는 편집 영역 **우측 하단에 고정**되어, 본문이 스크롤돼도 계속 보인다.
- 구현: 편집 페이지 루트 컨테이너 `position: relative` + 카운터를 스크롤 영역 **바깥**에 `position: absolute; right; bottom`. (스크롤되지 않는 편집 페인에 얹힘.)
- 카운터는 본문 텍스트·입력 커서를 가리거나 편집을 방해하지 않는다(FR-008): 얕은 표면/faint 텍스트, 필요 시 커서 통과.

## 스타일 계약 (헌법 II — 기존 토큰만)

| 속성 | 토큰 | 비고 |
|------|------|------|
| 글자색 | `--text-faint` | 은은한 메타 텍스트 |
| 글자 크기 | `--fs-caption` (12px) | 캡션 |
| 배경 | `--surface-page` | 본문 위 겹침 시 가독 확보 |
| 테두리 | `1px solid var(--border-default)` | 미세 구분 |
| 그림자 | `--shadow-xs` | 얕은 층위 |
| 모서리 | `--radius-full` 또는 `--radius-md` | 배지형 |

> **신규 토큰 없음.** 위 값은 전부 `app/globals.css` `:root`에 존재. 커밋 시 이 배지 패턴을 `DESIGN.md` §7/§8.2에 문서화한다.

## 접근성 계약 (2026-07-10 클래리파이)

- 시각 표시 전용. `aria-live` 등 자동 낭독 **미도입**.
- 반복 낭독 소음 방지를 위해 컨테이너 `aria-hidden` 처리 검토(선택).
