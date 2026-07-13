# Phase 0 Research: 내용 글자 수 실시간 표시

**Feature**: `001-char-counter` | **Date**: 2026-07-10

Technical Context에 남은 `NEEDS CLARIFICATION`은 없다(스펙 + 2026-07-10 클래리파이에서 계산 단위·IME·배치·접근성 모두 확정). 아래는 구현을 좌우하는 핵심 결정을 근거·대안과 함께 고정한 것이다.

---

## R1. 글자 수 계산 단위 — 유니코드 코드 포인트

- **Decision**: `countChars(text) = Array.from(text).length` (문자열 반복자 = 코드 포인트 단위). 동등물 `[...text].length`.
- **Rationale**: FR-010 요구 — 한글 음절 1, BMP 밖 일반 이모지(예: 😀 U+1F600)도 1, ZWJ 결합 이모지(예: 👨‍👩‍👧‍👦)는 구성 코드 포인트 수만큼. `String`의 이터레이터는 UTF-16 대리쌍을 하나의 코드 포인트로 묶어 순회하므로 이 규칙을 정확히 만족한다. 공백·줄바꿈도 각각 1 코드 포인트로 포함(FR-006).
- **Alternatives considered**:
  - `text.length` (UTF-16 코드 단위) — 대리쌍 이모지를 2로 세어 "일반 이모지=1"(FR-010) 위반. **기각**.
  - `Intl.Segmenter(grapheme)` — ZWJ 가족 이모지를 1로 세어 "구성 코드 포인트 수만큼"(FR-010) 및 Assumptions의 "그래핌 계산 범위 제외" 위반. 추가 복잡도(YAGNI). **기각**.

## R2. IME(한글 조합) 중 정확성 — 표시 값에서 파생

- **Decision**: 카운트를 별도 상태로 두지 않고 렌더 시 `countChars(page.content)`로 파생한다. `page.content`는 `textarea`의 컨트롤드 `value`이므로 화면에 보이는 값과 동일하다.
- **Rationale**: FR-011 — 조합 진행 중이라도 "화면에 보이는 값 그대로" 실시간 반영. 표시 값에서 파생하면 정의상 항상 일치하고, `compositionstart/end` 같은 이벤트 분기가 필요 없다(단순성, 헌법 IV). 기존 에디터가 이미 `value={page.content}` 컨트롤드 방식이라 그대로 편승한다.
- **Alternatives considered**:
  - `onCompositionStart/End`로 조합 중 카운트 보류 — 조합 중 값을 숨기게 되어 FR-011 위반, 불필요한 복잡도. **기각**.
  - 카운트를 store 상태로 별도 보관 — 파생 값을 상태로 이중화 → stale 위험(SC-002 위반)·복잡도 증가. **기각**.

## R3. 갱신 방식 — 동기 파생(디바운스 없음)

- **Decision**: 입력마다 동기적으로 재계산해 렌더한다. 디바운스/스로틀 미도입.
- **Rationale**: SC-002 "각 키 입력 이후 사실상 즉시… 낡은(stale) 값을 보지 않는다"를 만족하려면 표시 값과 카운트가 동일 렌더에서 갱신되어야 한다. `Array.from(...).length`는 수만 코드 포인트에서도 저렴하여 체감 지연이 없다(Edge Case "매우 긴 내용"). 디바운스는 일시적으로 stale 값을 노출하므로 요구와 충돌.
- **Alternatives considered**: 디바운스 후 갱신 — 성능 이득 미미, stale 노출로 SC-002 위반. **기각**. (성능 문제가 실제로 관측되면 그때 `useMemo`로 파생 캐싱을 검토하되 표시-값 동기성은 유지.)

## R4. 우측 하단 고정 배치 — 스크롤 컨테이너 바깥의 절대 배치

- **Decision**: 편집 페이지 루트 컨테이너를 `position: relative`로 두고, 카운터를 스크롤 영역(`overflow: auto` div) **바깥**에 `position: absolute; right; bottom`으로 고정한다. 카운터는 스크롤되지 않는 편집 페인에 얹혀 항상 우측 하단에 보인다.
- **Rationale**: FR-003/US3 — 본문이 길어 스크롤돼도 계속 보여야 한다. 스크롤 컨테이너 안에 두면 함께 스크롤돼 사라지므로, 스크롤되지 않는 부모 기준 절대 배치가 필요하다. `position: fixed`(뷰포트 기준) 대신 편집 페인 기준 `absolute`를 써서 사이드바/다른 화면과 겹치지 않게 한다.
- **Alternatives considered**:
  - `position: sticky; bottom: 0` (스크롤 컨테이너 내부) — sticky 하단 고정은 컨테이너 흐름/패딩과 상호작용이 까다롭고, 우측 하단 "떠 있는" 배지 형태를 만들기 어렵다. **기각**.
  - `position: fixed` 뷰포트 기준 — 다른 화면/레이아웃 변화에 취약, 편집 영역 경계와 무관해짐. **기각**.

## R5. 스타일 — 기존 토큰 재사용, 신규 토큰 없음

- **Decision**: 인라인 스타일 + 기존 CSS 변수만 사용한다. 텍스트 `--text-faint`, 배경 `--surface-page`, 테두리 `--border-default`, 그림자 `--shadow-xs`, 모서리 `--radius-md`/`--radius-full`, 크기 `--fs-caption`(12px). 라벨은 한국어 관례에 따라 "N자".
- **Rationale**: 헌법 II·`CLAUDE.md` — 신규 색/간격/타이포 도입 전 기존 토큰 재사용. "은은하게"(US3)는 faint 텍스트 + 얕은 표면/그림자로 충족하며 본문 가독을 해치지 않는다(FR-008). 신규 토큰이 없으므로 `globals.css` 변경도 없다. 코드베이스가 페이지 요소에 인라인 스타일 + 변수를 쓰는 패턴(§7 근처)과 일치.
- **Alternatives considered**: 신규 `.mn-counter` 클래스/토큰 추가 — 기존 토큰으로 충분하므로 불필요(YAGNI). 단, 커밋 시 이 새 시각 요소를 `DESIGN.md` §7/§8.2에 문서화한다(코드가 진실). **부분 채택(문서화만)**.

## R6. 접근성 — 시각 표시 전용

- **Decision**: 자동 낭독(`aria-live`) 미도입. 카운터는 시각 배지로만 제공하고, 스크린 리더 사용자가 값을 반복 낭독받지 않도록 `aria-hidden` 처리를 검토한다.
- **Rationale**: 2026-07-10 클래리파이 결정 — 상한 없는 순수 현재 글자 수는 키 입력마다 낭독하면 소음이 크다. 보조기술 전용 처리는 범위 밖(스펙 Assumptions). `aria-hidden`은 낭독 소음을 막는 최소 조치.
- **Alternatives considered**: `aria-live="polite"` — 클래리파이에서 기각됨(소음). **기각**.

---

**출력**: 모든 결정 확정, 미해결 `NEEDS CLARIFICATION` 없음. Phase 1 진행 가능.
