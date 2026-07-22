# Contract: 마크다운 파서 (`lib/markdown.ts`)

**Feature**: 004-checklist-todo

순수 함수 2개를 노출한다. 부작용 없음. 이 계약이 파서 단위 테스트(`lib/markdown.test.ts`)의 기준이다.

## `parseBlocks(content: string): Block[]`

본문 문자열을 표시용 블록 배열로 변환한다. `Block` 정의는 [data-model.md](../data-model.md) 참조.

### 계약

- 반환 배열의 길이 = `content.split("\n")`의 길이. 각 원소의 `line`은 0..N-1 순차.
- 빈 문자열 `""` → `[{ kind: "blank", line: 0 }]` (split 결과 `[""]`).
- 각 줄은 data-model의 우선순위 규칙으로 정확히 하나의 `kind`가 된다.

### 예시(입력 줄 → 블록)

| 입력 줄 | 결과 |
|---------|------|
| `- [ ] 보고서` | `{kind:"checkbox", checked:false, text:"보고서"}` |
| `- [x] 완료함` | `{kind:"checkbox", checked:true, text:"완료함"}` |
| `- [X] 완료함` | `{kind:"checkbox", checked:true, text:"완료함"}` |
| `- [ ]` | `{kind:"checkbox", checked:false, text:""}` |
| `# 회의 준비` | `{kind:"heading", level:1, text:"회의 준비"}` |
| `## 세부` | `{kind:"heading", level:2, text:"세부"}` |
| `### 더깊게` | `{kind:"paragraph", text:"### 더깊게"}` (헤딩 아님) |
| `- 준비물` | `{kind:"bullet", text:"준비물"}` |
| `- []` | `{kind:"bullet", text:"[]"}` (체크박스 아님 — 불릿) |
| `-[ ]` | `{kind:"paragraph", text:"-[ ]"}` (대시 뒤 공백 없음) |
| `- [ x ] 오타` | `{kind:"bullet", text:"[ x ] 오타"}` (정확형 아님) |
| `그냥 문장` | `{kind:"paragraph", text:"그냥 문장"}` |
| `` (빈 줄) | `{kind:"blank"}` |

### 테스트 시나리오(파서)

1. 미완료/완료 체크박스를 각각 `checked:false/true`로 파싱하고 텍스트를 추출한다.
2. `- [X]` 대문자도 완료로 읽는다.
3. `- [ ]`(텍스트 없음)를 빈 텍스트 체크박스로 파싱한다.
4. `#`/`##`를 level 1/2 헤딩으로, `###`+ 는 문단으로 파싱한다.
5. `- 항목`을 불릿으로 파싱하되 `- [ ]`는 불릿이 아니라 체크박스로 파싱한다(우선순위).
6. 불완전 체크박스(`- []`, `- [ x ]`)는 할 일로 인식하지 않는다(FR-008).
7. 임의의 평문 여러 줄을 순서·내용 보존하며 문단/빈 줄로 파싱한다(FR-009), `line`이 0..N-1로 매겨진다.

## `toggleTaskLine(content: string, line: number): string`

주어진 줄 인덱스의 체크박스 상태만 뒤집은 **새 본문**을 반환한다.

### 계약

- `line`이 미완료 체크박스면 `- [ ]`→`- [x]`, 완료면 `- [x]`/`- [X]`→`- [ ]`로 그 줄만 치환.
- `line`이 체크박스가 아니거나 범위를 벗어나면 `content`를 **그대로** 반환(no-op).
- 다른 모든 줄·공백·개행은 보존한다. 완료 표기는 항상 소문자 `- [x]`.

### 테스트 시나리오(토글)

1. 미완료 줄을 토글하면 그 줄이 `- [x]`가 되고 다른 줄은 불변이다.
2. 완료 줄을 토글하면 그 줄이 `- [ ]`가 된다(대문자 `[X]`도 `[ ]`로).
3. 동일 문구 체크박스가 여러 줄일 때 지정한 `line`만 바뀐다(FR-007).
4. 체크박스가 아닌 줄/범위 밖 인덱스를 토글하면 원문이 그대로다(no-op).
5. 여러 줄 본문에서 토글 후 `split("\n").length`가 보존된다(줄 손실 없음).
