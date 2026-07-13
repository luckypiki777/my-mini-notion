# Implementation Plan: 내용 글자 수 실시간 표시 (Content Character Counter)

**Branch**: `001-char-counter` | **Date**: 2026-07-10 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/001-char-counter/spec.md`

## Summary

문서 편집기의 "내용"(`textarea.mn-body-in`) 값에 대해 **유니코드 코드 포인트 수**를 실시간으로 계산해, 편집 영역 **우측 하단에 고정**된 카운터로 표시한다. 계산은 순수 함수 `countChars(text) = Array.from(text).length`로 수행하고(대리쌍 이모지=1, ZWJ 결합 이모지=구성 코드 포인트 수), 화면에 보이는 컨트롤드 값(`page.content`)에서 파생하므로 IME 조합 중에도 보이는 값과 항상 일치한다. 새 상태·저장 필드·디자인 토큰을 도입하지 않고, 기존 토큰을 재사용한 표시 전용 UI를 추가한다.

## Technical Context

**Language/Version**: TypeScript 5.7 (`strict`), React 19, Next.js 15.1 (App Router)

**Primary Dependencies**: `next@^15.1.6`, `react@^19` — **신규 런타임 의존성 없음**

**Storage**: N/A — 카운트는 기존 `Page.content`(localStorage 백업 store)에서 파생되는 값이며 별도 저장 필드를 만들지 않는다.

**Testing**: Vitest 4 + `@testing-library/react` 16 + `@testing-library/jest-dom` + jsdom (기존 하니스 `vitest.config.ts` / `vitest.setup.ts`)

**Target Platform**: 최신 브라우저 (클라이언트 컴포넌트, `"use client"`)

**Project Type**: Web application (단일 Next.js 앱)

**Performance Goals**: 키 입력마다 동기 재계산, 콘텐츠 길이에 대해 O(n). 수천~수만 코드 포인트에서도 체감 지연 없음(SC-002) — 값은 렌더 시 파생, stale 값 없음.

**Constraints**:
- 카운트 단위 = 유니코드 **코드 포인트** (`Array.from(text).length`) — `text.length`(UTF-16 단위)나 `Intl.Segmenter`(그래핌) 아님. FR-010.
- 화면에 보이는 컨트롤드 값(`page.content`)에서 파생 → IME 조합 중에도 보이는 값과 일치(FR-011). 별도 composition 이벤트 처리 불필요.
- 카운터는 편집 영역 우측 하단에 고정, 본문 스크롤과 무관하게 계속 보임(FR-003, US3).
- **신규 디자인 토큰 없음** — 기존 시맨틱 별칭(`--text-faint`, `--surface-page`, `--border-default`, `--shadow-xs`, `--radius-*`, `--fs-caption`)만 재사용(헌법 II).
- 표시 전용, 보조기술 자동 낭독 없음(2026-07-10 클래리파이 결정).

**Scale/Scope**: 단일 문서 편집 화면. 순수 함수 1개(`lib/count.ts`) + 표시 컴포넌트 1개(`components/CharCounter.tsx`) + 편집 페이지 배선. 신규 2파일 + 수정 1~2파일.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

Derived from `.specify/memory/constitution.md` v1.0.0.

- [x] **I. TDD (NON-NEGOTIABLE)**: `countChars`는 코드 포인트 계산의 RED 테스트(한글/ASCII/공백·줄바꿈/BMP 밖 이모지=1/ZWJ 결합=구성 수/빈 문자열=0)를 먼저 작성해 실패를 관찰한 뒤 구현한다. `CharCounter` 컴포넌트와 편집 페이지 배선은 RTL 렌더 테스트를 먼저 실패시킨 뒤 구현한다. 모킹 없음(순수 함수 + 실제 DOM 렌더) — `testing-anti-patterns.md` 준수.
- [x] **II. Design System Fidelity**: `DESIGN.md`를 먼저 읽었다(§7 `.mn-*`, §8.2 글 상세 구성). 신규 토큰 없이 기존 시맨틱 별칭만 재사용. 카운터가 글 상세 화면 구성에 새 시각 요소로 추가되므로, 커밋 시 `DESIGN.md` §7/§8.2에 해당 패턴을 **같은 커밋에서** 문서화한다(코드가 진실, 문서는 코드를 따른다). 신규 `:root` 토큰을 추가할 경우에만 `app/globals.css` + `DESIGN.md` 동시 갱신 규칙이 발동하지만, 본 설계는 이를 회피한다.
- [x] **III. Type Safety & Static Gates**: `strict` 유지, `any`/`@ts-ignore` 미사용. `countChars(text: string): number`, `CharCounter` props에 명시적 타입. `npm run lint` 무경고 목표.
- [x] **IV. Simplicity & YAGNI**: 상한/포맷 옵션/디바운스 등 미도입. 파생 값 렌더가 가장 단순한 정확 해법(디바운스는 SC-002의 "stale 값 없음"과 충돌하므로 명시적으로 배제). 신규 store 상태 없음.
- [x] **V. Verification Before Completion**: 완료 게이트 = `npm test`(신규 테스트 포함) GREEN + `npm run lint` 클린 + UI 변경이므로 `npm run build` 성공, 모두 pristine 출력. quickstart.md의 수동 검증 시나리오로 스크롤·IME·이모지 관찰.

**결과: 위반 없음 — Complexity Tracking 불필요.**

## Project Structure

### Documentation (this feature)

```text
specs/001-char-counter/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output
│   ├── count.md         # countChars 순수 함수 계약
│   └── char-counter-ui.md  # 카운터 UI 동작 계약
└── tasks.md             # Phase 2 output (/speckit-tasks — NOT created here)
```

### Source Code (repository root)

```text
lib/
├── count.ts             # [NEW] countChars(text): 코드 포인트 수 (순수 함수)
├── count.test.ts        # [NEW] countChars RED→GREEN 유닛 테스트
├── store.tsx            # (기존) Page.content 출처 — 변경 없음
├── types.ts             # (기존) Page.content 필드 — 변경 없음
components/
├── CharCounter.tsx      # [NEW] 우측 하단 고정 카운터 표시 컴포넌트
├── CharCounter.test.tsx # [NEW] 렌더/표시 RTL 테스트
app/(workspace)/doc/[id]/
└── page.tsx             # [MODIFY] 편집 영역에 CharCounter 배선(내용 값 → 카운트)
app/
└── globals.css          # (원칙상) 신규 토큰 없음 — 인라인 스타일 + 기존 토큰 재사용
DESIGN.md                # [MODIFY on commit] §7/§8.2에 카운터 패턴 문서화(코드 따라)
```

**Structure Decision**: 기존 Next.js App Router 단일 앱 구조를 그대로 사용한다. 계산 로직은 프레임워크 비의존 순수 함수로 `lib/`에 두어 유닛 테스트 대상으로 삼고(재사용·검증 용이), 표시 관심사는 `components/CharCounter.tsx`에 분리한다. 배선은 이미 `page.content`를 컨트롤드 값으로 다루는 `app/(workspace)/doc/[id]/page.tsx`에서 수행한다. 카운터는 편집 스크롤 컨테이너의 **바깥**(편집 페이지 영역)에 `position: absolute`로 우측 하단 고정하여, 본문 스크롤과 무관하게 항상 보이도록 한다(FR-003).

## Complexity Tracking

> Constitution Check에 위반이 없으므로 비워 둔다.

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| — | — | — |
