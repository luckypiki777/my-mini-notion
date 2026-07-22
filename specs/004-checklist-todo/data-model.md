# Data Model: 체크리스트 / 할 일 본문

**Feature**: 004-checklist-todo | **Date**: 2026-07-22

## 저장 모델 (변경 없음)

이 기능은 **새 저장 항목을 만들지 않는다.** 본문은 기존 `public.page.content`(text)에 마크다운
원문 그대로 저장된다. `page` 테이블 구조는 003-supabase-page-storage의 제약대로 **변경 금지**
(FR-010). 접근 범위는 기존 RLS(`page_*_own`)가 그대로 강제(FR-011). `lib/types.ts`의 `Page`·
`PageRow`도 변경 없음.

즉, "할 일 항목"은 독립 엔티티가 아니라 **본문 텍스트의 한 줄**이다. 상태(완료/미완료)는 그 줄의
`- [ ]` / `- [x]` 접두로 표현된다.

## 런타임 뷰 모델 (신규, 비영속) — `lib/markdown.ts`

파서가 본문 문자열을 표시용 블록 배열로 변환한다. **저장되지 않는** 순수 파생 모델이다.

### `Block` (판별 유니온)

```ts
export type Block =
  | { kind: "checkbox"; line: number; checked: boolean; text: string }
  | { kind: "heading"; line: number; level: 1 | 2; text: string }
  | { kind: "bullet"; line: number; text: string }
  | { kind: "paragraph"; line: number; text: string }
  | { kind: "blank"; line: number };
```

| 필드 | 의미 |
|------|------|
| `kind` | 블록 종류(렌더 분기 키) |
| `line` | 본문을 `\n`으로 나눈 **0-based 줄 인덱스**. 토글의 유일 키(FR-007) |
| `checked` | 체크박스만 — 완료 여부(`[x]/[X]`=true, `[ ]`=false) |
| `level` | 헤딩만 — 1(`#`) 또는 2(`##`) |
| `text` | 접두 기호를 제거한 표시 텍스트(빈 문자열 가능) |

### 파싱 규칙 (줄당 정확히 한 Block, 우선순위 순)

| 순위 | 조건(정규식) | 결과 |
|------|--------------|------|
| 1 | `^- \[( \|x\|X)\](?: (.*))?$` | `checkbox` (checked = 그룹1이 `x`/`X`) |
| 2 | `^(#{1,2}) (.+)$` | `heading` (level = `#` 개수) |
| 3 | `^- (.+)$` | `bullet` |
| 4 | `^\s*$` | `blank` |
| 5 | (그 외) | `paragraph` (text = 줄 원문) |

- 우선순위로 체크박스가 불릿보다 먼저 매칭 → `- [ ] x`는 항상 체크박스.
- 정확한 형태가 아닌 체크박스 유사문(`- []`, `- [ x ]`)은 1에 안 걸리고 3/5로 흘러 일반 텍스트(FR-008).
- `### ` 이상·빈 헤딩(`# `)은 2에 안 걸려 문단(FR-009 및 명확화 결정).

### 상태 전이 — `toggleTaskLine(content, line)`

```ts
export function toggleTaskLine(content: string, line: number): string;
```

| 대상 줄 상태 | 결과 |
|--------------|------|
| `- [ ] …` (미완료) | `- [x] …` (완료) |
| `- [x] …` / `- [X] …` (완료) | `- [ ] …` (미완료, **소문자 `x` 계열 → 공백**) |
| 체크박스 아님 / 인덱스 범위 밖 | 원문 그대로(no-op) |

- 해당 **한 줄만** 치환하고 나머지 줄·공백·개행은 그대로 보존(split→치환→join, FR-007).
- 완료로 쓸 때는 항상 `- [x]`(소문자) 정규화.

## 관계·불변식

- Block 배열은 본문의 파생물이므로 항상 `content`와 동기 — 저장·캐시하지 않고 렌더 시 계산.
- `line` 인덱스는 파싱 시점의 본문 기준. 토글은 같은 본문 스냅숏의 `line`으로 수행되어 정합성 유지.
- 파서는 부작용 없음(순수). DOM·네트워크·시간 의존 없음 → 결정적 단위 테스트 대상.
