# Implementation Plan: 체크리스트 / 할 일 본문

**Branch**: `004-checklist-todo` | **Date**: 2026-07-22 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/004-checklist-todo/spec.md`

## Summary

글 상세 본문(`content`)을 마크다운 최소 부분집합으로 해석해 **보기 모드**에서 서식으로
보여주고, 체크박스 클릭으로 할 일을 완료/미완료 토글한다. 토글 결과는 본문 원문에
반영되어 **기존 자동 저장**으로 저장된다. 저장 구조(Supabase `page` 테이블)는 변경하지 않는다.

**기술 접근**: 순수 함수 파서 `lib/markdown.ts`(줄 단위 파싱 + 줄 인덱스 기반 토글)와
표시 컴포넌트 `components/BodyView.tsx`(블록 렌더 + 클릭 가능한 체크박스)를 추가하고,
`app/(workspace)/doc/[id]/page.tsx`에 보기/편집 모드 상태와 상단 토글 버튼을 붙인다.
편집 모드는 기존 `textarea`(`.mn-body-in`)를 그대로 재사용한다. 신규 디자인 토큰은
필요 없다(기존 토큰만 재사용).

## Technical Context

**Language/Version**: TypeScript 5.7 (`strict`)

**Primary Dependencies**: Next.js 15 (App Router), React 19 — **신규 런타임 의존성 추가 없음**(자체 파서)

**Storage**: Supabase Postgres `public.page`(기존, **구조 변경 없음**) · 본문은 `content` 텍스트에 마크다운 원문 저장

**Testing**: Vitest 4 + @testing-library/react 16 + jsdom (기존 설정 그대로)

**Target Platform**: 웹(데스크톱 우선), 라이트/다크 테마

**Project Type**: Web application (Next.js single app)

**Performance Goals**: 체크박스 토글 시 로컬 즉시 반영(낙관적) → 체감 <1s(SC-001); 보기↔편집 전환 <1s(SC-005)

**Constraints**: 신규 디자인 토큰 없이 기존 토큰 재사용(DESIGN.md) · `page` 테이블 구조 불변(FR-010) · 본인 글만(RLS, FR-011) · 자체 파서로 "가벼움" 유지(무거운 md 라이브러리 금지)

**Scale/Scope**: 개인용. 신규 파일 2개(`lib/markdown.ts`, `components/BodyView.tsx`) + 글 상세 페이지 수정 1개. 문법 4종(체크박스·헤딩·불릿·문단) + 빈 줄.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

Derived from `.specify/memory/constitution.md` v1.0.0.

- [x] **I. TDD (NON-NEGOTIABLE)**: 파서(`lib/markdown.ts`)는 순수 함수라 단위 테스트가 먼저 실패(RED)한 뒤 구현(GREEN). BodyView·DocPage는 RTL + 주입식 fake(`lib/testing/fakes.ts`)로 실제 동작 검증. 모킹은 `next/navigation` 프레임워크 경계만(기존 테스트와 동일), 스토어·DOM은 실제.
- [x] **II. Design System Fidelity**: 설계 전 `DESIGN.md` 정독 완료. 렌더링은 기존 토큰만 사용 — 헤딩 `--fs-h2`/`--fs-h3`·`--text-title`, 문단 `--text-body`(15px/1.7), 완료 항목 `--text-faint` + `line-through`, 체크박스 테두리 `--border-strong`·체크 시 `--accent`·radius `--radius-xs`, 토글 버튼은 DS `Button`(ghost/secondary sm) 재사용. **신규 토큰 없음**. 새 합성 컴포넌트(BodyView)와 보기/편집 토글은 구현과 **같은 커밋에서 `DESIGN.md` §6.5에 문서화**한다.
- [x] **III. Type Safety & Static Gates**: `Block`은 판별 유니온으로 타입 안전. `any`/`@ts-ignore` 없음. `npm run lint` 무경고 목표.
- [x] **IV. Simplicity & YAGNI**: 문법 4종만. 표·이미지·중첩·인라인 서식·슬래시 자동완성은 비목표(FR-013). 토글 버튼은 별도 컴포넌트 없이 DocPage에 인라인(단일 Button). 파서는 정규식 줄 매칭 최소 구현.
- [x] **V. Verification Before Completion**: 완료 게이트 = `npm test`·`npm run lint`·`npm run build` 모두 green(pristine). 로컬 `npm run dev`로 보기/편집·토글·저장을 육안 확인(quickstart.md).

**결과**: 위반 없음 — Complexity Tracking 비움.

## Project Structure

### Documentation (this feature)

```text
specs/004-checklist-todo/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output
│   ├── markdown-parser.md   # parseBlocks / toggleTaskLine 계약
│   └── body-view-ui.md      # 보기 모드·모드 토글 UI 계약
├── checklists/
│   └── requirements.md  # (already created by /speckit-specify)
└── tasks.md             # /speckit-tasks output (NOT created here)
```

### Source Code (repository root)

```text
lib/
├── markdown.ts          # (신규) 순수 파서: parseBlocks() + toggleTaskLine()
├── markdown.test.ts     # (신규) 파서 단위 테스트 (RED first)
├── count.ts             # (기존) 글자 수 — 원문 기준 유지(FR-012)
├── store.tsx            # (기존) updatePage 자동 저장 재사용 — 무변경
└── types.ts             # (기존) Page — 무변경

components/
├── BodyView.tsx         # (신규) 보기 모드 렌더러: 블록 표시 + 클릭 토글
├── BodyView.test.tsx    # (신규) 렌더·토글 콜백·완료 스타일 테스트 (RED first)
└── ds/                  # (기존) Button 등 재사용

app/(workspace)/doc/[id]/
├── page.tsx             # (수정) mode 상태 + 상단 보기/편집 토글 + 조건부 렌더
└── page.test.tsx        # (수정) textarea 접근 테스트는 편집 모드 진입 후로 조정 + 신규 모드/토글 테스트

app/globals.css          # 변경 예상 없음(인라인 토큰 스타일 사용). 토큰 추가 시에만 DESIGN.md 동반 갱신
DESIGN.md                # §6.5에 BodyView·보기/편집 토글 문서 추가(구현과 같은 커밋)
```

**Structure Decision**: 기존 Next.js 단일 앱 구조를 그대로 따른다. 렌더링 로직(순수 파서)과
표현(BodyView)을 분리해 파서를 DOM 없이 단위 테스트한다. 편집 모드는 기존 `textarea`를
재사용하므로 신규 에디터 컴포넌트를 만들지 않는다(YAGNI).

## 핵심 설계 요약

**데이터 흐름 (토글)**: BodyView 체크박스 클릭 → `onToggle(line)` → DocPage가
`updatePage(page.id, { content: toggleTaskLine(page.content, line) })` 호출 → 스토어가
로컬 상태 즉시 갱신(낙관적) + 800ms 디바운스 자동 저장(기존 경로). 별도 저장 조작 없음(FR-005).

**기본 모드 (FR-014)**: DocPage는 글이 로드되면 `content.trim() === ""`이면 편집, 아니면 보기로
초기화(글 id별 1회, `useRef` 가드). 상단 토글 버튼(DS Button, `aria-pressed`)으로 전환.

**모드 범위**: 보기/편집 토글은 **본문 영역**만 교체한다. 커버·제목 입력·메타·글자 수 카운터·
저장 표시·삭제 버튼은 두 모드 공통으로 그대로 유지한다. 글자 수 카운터는 두 모드 모두
`countChars(page.content)` 원문 기준으로 표시(FR-012).

**기존 테스트 영향(중요)**: 현재 `doc/[id]/page.test.tsx`의 글자 수·자동 저장·접근 제어 일부
테스트는 본문 `textarea`에 직접 입력/조회한다. 보기 기본으로 바뀌면 이들은 **편집 모드로 전환한
뒤** textarea에 접근하도록 조정한다(기능 변경에 따른 정당한 테스트 갱신). 커버·메타 라벨 테스트는
두 모드 공통 요소라 영향 없음.

## Complexity Tracking

> 위반 없음 — 비움.
