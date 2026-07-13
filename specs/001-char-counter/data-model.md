# Phase 1 Data Model: 내용 글자 수 실시간 표시

**Feature**: `001-char-counter` | **Date**: 2026-07-10

이 기능은 **새 저장 엔티티를 만들지 않는다.** 카운트는 기존 `Page.content`에서 파생되는 읽기 전용 값이다.

## 기존 엔티티 (변경 없음)

### Page (`lib/types.ts`)

| 필드 | 타입 | 비고 |
|------|------|------|
| `id` | `string` | 문서 식별자 |
| `icon` | `string` | 이모지 아이콘 |
| `title` | `string` | 제목 — **카운트 대상 아님**(FR-007) |
| `content` | `string` | **본문 — 카운트의 유일한 입력 소스** |
| `updatedAt` | `number` | 수정 시각 |

- 카운터는 `content`만 계산 대상으로 삼는다(FR-007: 제목·기타 필드 제외).
- 저장 스키마(`PersistedState`) 변경 없음 — 파생 값이므로 직렬화하지 않는다.

## 파생 값 (신규, 저장 안 함)

### CharCount

- **정의**: `charCount = countChars(page.content)` — 현재 편집 중 문서 본문의 유니코드 코드 포인트 수.
- **타입**: `number` (음이 아닌 정수, `0` 포함).
- **소스**: 화면에 보이는 컨트롤드 값 `page.content`(FR-004, FR-011).
- **수명주기**: 렌더 시 매번 파생. 저장·캐시하지 않음(디바운스 없음, stale 없음 — SC-002).
- **경계값**:
  - 빈 본문 → `0` 표시(카운터 숨기지 않음). FR-005 / Edge Case "빈 내용".
  - 문서 전환 → 새 `page.content` 기준으로 즉시 파생(이전 값 잔류 없음). FR-009 / Edge Case "문서 전환".

## 검증 규칙 (계산 함수 계약)

`countChars`가 만족해야 할 규칙(상세 계약은 [contracts/count.md](./contracts/count.md)):

| 입력 예 | 기대값 | 근거 |
|---------|--------|------|
| `""` | `0` | FR-005 |
| `"안녕하세요"` | `5` | FR-010 (한글 음절=1) |
| `"a b\nc"` | `5` | FR-006 (공백·줄바꿈 포함) |
| `"😀"` | `1` | FR-010 (BMP 밖 일반 이모지=1) |
| `"👨‍👩‍👧‍👦"` (ZWJ 가족) | `7` | FR-010 (구성 코드 포인트 수: 4 사람 + 3 ZWJ) |

## 관계

```text
Page.content  ──countChars()──▶  CharCount(number)  ──props──▶  CharCounter(UI, 우측 하단 고정)
```

파생 방향은 단방향이다. 카운터는 `content`를 읽기만 하며 어떤 상태도 되쓰지 않는다.
