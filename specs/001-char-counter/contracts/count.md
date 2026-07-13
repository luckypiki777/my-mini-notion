# Contract: `countChars` (순수 계산 함수)

**Module**: `lib/count.ts` | **Feature**: `001-char-counter`

## 시그니처

```ts
export function countChars(text: string): number;
```

- **입력**: `text` — 문서 본문 문자열(컨트롤드 `page.content`).
- **출력**: 유니코드 **코드 포인트** 수(음이 아닌 정수).
- **구현 기준**: `Array.from(text).length` (문자열 이터레이터 = 코드 포인트 순회). `text.length`(UTF-16 단위)나 그래핌 세그멘테이션을 쓰지 않는다.
- **순수성**: 부작용 없음, 동일 입력 → 동일 출력. React/DOM 비의존.

## 계약 표 (테스트가 강제할 동작)

| # | 입력 | 기대 출력 | 근거 |
|---|------|-----------|------|
| C1 | `""` | `0` | FR-005 |
| C2 | `"안녕하세요"` | `5` | FR-010 한글 음절=1 |
| C3 | `"hello"` | `5` | ASCII 기본 |
| C4 | `"a b\nc"` | `5` | FR-006 공백·줄바꿈 포함 |
| C5 | `"😀"` | `1` | FR-010 BMP 밖 일반 이모지=1 (대리쌍을 1로) |
| C6 | `"👨‍👩‍👧‍👦"` | `7` | FR-010 ZWJ 결합=구성 코드 포인트 수 |
| C7 | `"a😀b"` | `3` | 혼합 — 대리쌍이 인접 문자를 흐트리지 않음 |

> C5는 `"😀".length === 2`(UTF-16)와 대비되는 핵심 케이스다 — RED 단계에서 `text.length` 구현이라면 C5가 실패해야 한다.

## 불변식

- 반환값 `>= 0`.
- 순수 ASCII 문자열에서는 `countChars(s) === s.length`.
- `countChars(a + b) === countChars(a) + countChars(b)` — **단, ZWJ/대리쌍이 경계에서 쪼개지지 않는 경우.** (일반 편집 입력에서는 성립; 계약 검증용 보조 성질일 뿐 필수 테스트는 아님.)
