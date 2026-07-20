# Implementation Plan: Dark Mode Toggle

**Branch**: `003-dark-mode` | **Date**: 2026-07-16 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/003-dark-mode/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command. See `.specify/templates/plan-template.md` for the execution workflow.

## Summary

사이드바에 해/달 아이콘 토글 버튼을 추가해 앱 전체를 라이트/다크 테마로 전환한다. 기술 접근:
`<html data-theme="dark">` 속성 + `app/globals.css`의 시맨틱 별칭 오버라이드로 전 화면을 한 번에
전환하고, 선호는 `localStorage`(브라우저 단위)에 저장하며, `app/layout.tsx`의 렌더링 차단 인라인
스크립트가 첫 페인트 전에 테마를 적용해 깜빡임(FR-007)을 제거한다. 시스템 설정
(`prefers-color-scheme`)은 저장된 선호가 없을 때의 초기 기본값으로만 사용한다.

## Technical Context

**Language/Version**: TypeScript 5.7 (`strict`), React 19, Next.js 15 (App Router)

**Primary Dependencies**: 기존 스택만 사용 — 신규 런타임 의존성 없음 (next-themes 등 도입하지 않음)

**Storage**: `localStorage` 키 `mininotion.theme` (값: `"light" | "dark"`) — 기존 `mininotion.v2` 키 네이밍 관례를 따름

**Testing**: Vitest 4 + @testing-library/react 16 + jsdom (`vitest.config.ts`, `vitest.setup.ts` 기존 구성)

**Target Platform**: 모던 브라우저 (Chrome/Safari/Firefox) 웹 앱

**Project Type**: Next.js App Router 단일 웹 프로젝트

**Performance Goals**: 토글 클릭 → 전 화면 반영 100ms 이내 (SC-001, CSS 변수 스왑은 단일 리플로우로 즉시); 로드 시 테마 깜빡임 0회 (SC-005)

**Constraints**: DESIGN.md 디자인 시스템 준수 — 시맨틱 별칭(`--text-*`/`--surface-*`/`--border-*`/`--accent`) 우선, 토큰 변경 시 DESIGN.md 같은 커밋 갱신; 다크 모드 텍스트 대비 WCAG AA (SC-003); 컴포넌트에 하드코딩된 표면색(`#fff`)은 별칭으로 토큰화해야 다크 전환이 가능

**Scale/Scope**: 화면 4종(홈·글 상세·로그인·마이) + 컴포넌트 ~10개, 신규 코드는 토글 버튼 1개 + 테마 훅/유틸 1개 + CSS 오버라이드 블록 1개 + 인라인 스크립트 1개

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

Derived from `.specify/memory/constitution.md` v1.0.0. Each gate MUST be satisfied (or its
violation justified in Complexity Tracking below).

- [x] **I. TDD (NON-NEGOTIABLE)**: 모든 유닛(테마 결정 순수 함수, 토글 컴포넌트, 사이드바 통합)은
      실패하는 테스트를 먼저 작성·관찰 후 구현한다(Red→Green→Refactor). jsdom에서 실제 DOM
      속성·localStorage 동작을 검증하고, `matchMedia`처럼 jsdom이 제공하지 않는 API는 모킹 대신
      **순수 함수로 분리해 입력을 주입**한다(모킹 정책 준수).
- [x] **II. Design System Fidelity**: DESIGN.md를 이미 읽었다(§3 토큰·별칭, §10 유지 규칙).
      다크 값은 시맨틱 별칭 오버라이드로 추가하고, 하드코딩 `#fff` 표면을 별칭으로 치환하며,
      `app/globals.css`와 `DESIGN.md`를 **같은 커밋**에서 갱신한다.
- [x] **III. Type Safety & Static Gates**: `strict` 유지, `any`/`@ts-ignore` 없음.
      `npm run lint` 무경고 통과를 완료 조건에 포함.
- [x] **IV. Simplicity & YAGNI**: 테마 라이브러리·Context 전역 상태·서버 저장 없이, DOM 속성을
      단일 진실로 쓰는 최소 설계. 3-상태(시스템 따름) 옵션 없음(스펙 Clarification 확정).
- [x] **V. Verification Before Completion**: 완료 전 `npm test`, `npm run lint`, `npm run build`
      실행·관찰. quickstart.md의 수동 시나리오(토글·새로고침 유지·깜빡임 없음)로 E2E 확인.

**Post-Phase-1 재검토**: 설계 산출물(research/data-model/contracts) 확정 후에도 위 게이트 위반
없음 — Complexity Tracking 비어 있음.

## Project Structure

### Documentation (this feature)

```text
specs/003-dark-mode/
├── plan.md              # This file (/speckit-plan command output)
├── research.md          # Phase 0 output (/speckit-plan command)
├── data-model.md        # Phase 1 output (/speckit-plan command)
├── quickstart.md        # Phase 1 output (/speckit-plan command)
├── contracts/           # Phase 1 output (/speckit-plan command)
│   └── theme-contract.md
└── tasks.md             # Phase 2 output (/speckit-tasks command - NOT created by /speckit-plan)
```

### Source Code (repository root)

```text
app/
├── globals.css              # [수정] html[data-theme="dark"] 별칭 오버라이드 블록 추가,
│                            #        .mn-slash/.mn-nick/.mn-recent 하드코딩 #fff → 별칭 토큰화
├── layout.tsx               # [수정] <head> 렌더링 차단 인라인 스크립트(초기 테마 적용, no-flash),
│                            #        <html suppressHydrationWarning>
lib/
├── theme.ts                 # [신규] THEME_STORAGE_KEY, Theme 타입, resolveInitialTheme() 순수 함수,
│                            #        applyTheme(), 인라인 스크립트 문자열(themeInitScript)
├── theme.test.ts            # [신규] 초기 테마 결정·적용 로직 단위 테스트
components/
├── ThemeToggle.tsx          # [신규] 해/달 아이콘 토글 버튼 (aria-pressed, 키보드 접근)
├── ThemeToggle.test.tsx     # [신규] 토글 동작·상태 표시·접근성 테스트
├── Sidebar.tsx              # [수정] 푸터 영역에 ThemeToggle 배치
├── ConfirmDialog.tsx        # [수정] 카드 배경 #fff → var(--surface-card)
app/my/page.tsx              # [수정] 카드 배경 #fff → var(--surface-card)
app/login/page.tsx           # [수정] 카드 배경 #fff → var(--surface-card)
DESIGN.md                    # [수정] 다크 팔레트 표·토글 컴포넌트 스펙 추가 (토큰과 같은 커밋)
```

**Structure Decision**: 기존 단일 Next.js 프로젝트 구조를 그대로 사용한다. 신규 파일은
`lib/theme.ts`(로직)와 `components/ThemeToggle.tsx`(UI) 2개뿐이며, 나머지는 기존 파일의 최소 수정이다.
테스트는 프로젝트 관례대로 대상 파일 옆에 콜로케이션한다.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

(위반 없음 — 해당 사항 없음)
