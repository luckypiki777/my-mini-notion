# Implementation Plan: My Page Self-Introduction (자기소개)

**Branch**: `003-user-bio` | **Date**: 2026-07-16 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/003-user-bio/spec.md`

## Summary

마이페이지에 자기소개 등록·수정·조회 기능을 추가한다. 저장소는 **이미 존재하는** Supabase `public.profile.introduction` 컬럼(text, nullable)을 그대로 사용하므로 DB 스키마 변경은 없다(FR-010). 구현은 (1) 스토어(`lib/store.tsx`)에 `introduction` 상태를 추가하고 `loadProfile`/`saveProfile`을 name+introduction으로 확장, (2) 마이페이지(`app/my/page.tsx`)에 여러 줄 textarea + 글자 수 카운터(최대 500자)를 추가해 기존 단일 "저장" 버튼에 통합, (3) 공백만 입력 시 빈 값(null) 정규화 헬퍼(`lib/intro.ts`)를 TDD로 작성하는 세 축으로 이루어진다.

## Technical Context

**Language/Version**: TypeScript 5.7 (`strict`), React 19, Next.js 15 (App Router), 클라이언트 컴포넌트 기반

**Primary Dependencies**: `@supabase/supabase-js` ^2.110 (인증 + profile 테이블 upsert), 디자인 토큰(`app/globals.css` CSS 변수)

**Storage**: Supabase Postgres — 기존 `public.profile` 테이블 (columns: `id`, `created_at`, `name`, `user_id` unique FK→`auth.users.id`, `introduction` text nullable, RLS enabled). **스키마 변경 금지·불필요** — `introduction` 컬럼이 이미 존재함을 실 DB에서 확인(2026-07-16, spec Clarifications 참조)

**Testing**: Vitest 4 + @testing-library/react 16 + jsdom (`vitest.config.ts`, `vitest.setup.ts`), 테스트 콜로케이션(`*.test.ts(x)`)

**Target Platform**: 모던 브라우저 (데스크톱 웹), Next.js 클라이언트 렌더링

**Project Type**: 단일 Next.js 웹 앱 (프론트엔드 + Supabase BaaS)

**Performance Goals**: 표준 웹 앱 기대치 — 저장은 단일 upsert 왕복, 저장 중 버튼 비활성("저장 중…") + 토스트 피드백으로 체감 지연 흡수

**Constraints**: DB 테이블 구조 변경 절대 금지(FR-010) · 자기소개 최대 500자(FR-006) · 기존 별명 저장 흐름 회귀 금지(FR-009) · 디자인 토큰 재사용(신규 토큰 없이 기존 `--text-*`/`--border-*`/`--fs-*` 활용)

**Scale/Scope**: 사용자당 profile 1행, 텍스트 1필드(≤500자) — 화면 1곳(마이페이지), 수정 파일 4개 + 신규 모듈 1개 + 테스트

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

Derived from `.specify/memory/constitution.md` v1.0.0.

- [x] **I. TDD (NON-NEGOTIABLE)**: 모든 프로덕션 변경(정규화 헬퍼, 스토어 확장, 마이페이지 UI)은 실패하는 테스트를 먼저 작성·관찰(RED) 후 구현(GREEN)한다. Supabase 클라이언트는 네트워크 경계이므로 테스트에서 최저 계층(모듈 경계)에서만 대체하고, 대체물은 실제 응답 형태(`{ data, error }`)를 완전하게 반영한다. mock 존재 자체를 단언하는 테스트는 금지.
- [x] **II. Design System Fidelity**: `DESIGN.md`를 먼저 읽었다(§7 `.mn-nick`, `.mn-eyebrow` 패턴 확인). 신규 토큰 없이 기존 토큰만 재사용한다. textarea용 페이지 레벨 클래스 `.mn-intro` 1종을 `.mn-nick`과 동일한 토큰 조합으로 추가하며, `app/globals.css`와 `DESIGN.md` §7을 **같은 커밋**에서 갱신한다.
- [x] **III. Type Safety & Static Gates**: `strict` 유지. `Store` 인터페이스에 `introduction: string`, `setIntroduction`, 확장된 `saveProfile(name, introduction)` 시그니처를 명시 타입으로 추가. `any`/`@ts-ignore` 없음. `npm run lint` 무경고 통과를 완료 조건에 포함.
- [x] **IV. Simplicity & YAGNI**: 최소 설계 — 신규 테이블·API 레이어·전용 저장 버튼 없음. localStorage 미러링(별명은 기존에 미러됨)은 자기소개에 **적용하지 않는다**(research.md R4에 근거 기록 — 위반이 아닌 단순화 선택이므로 Complexity Tracking 불필요).
- [x] **V. Verification Before Completion**: 완료 게이트 = `npm test`(전체 green) + `npm run lint`(무경고) + `npm run build`(UI 출하 변경이므로 필수), 각각 출력 관찰 후에만 완료 선언.

**Post-design re-check (Phase 1 이후)**: 설계 산출물(data-model, contracts, quickstart) 확정 후 재평가 — 위반 없음. 신규 복잡성 미도입(모듈 1개·클래스 1종·상태 1필드), 게이트 전부 유지. ✅

## Project Structure

### Documentation (this feature)

```text
specs/003-user-bio/
├── plan.md              # This file (/speckit-plan command output)
├── research.md          # Phase 0 output (/speckit-plan command)
├── data-model.md        # Phase 1 output (/speckit-plan command)
├── quickstart.md        # Phase 1 output (/speckit-plan command)
├── contracts/
│   └── my-page-introduction.md   # Phase 1 output (UI·스토어 계약)
└── tasks.md             # Phase 2 output (/speckit-tasks command - NOT created by /speckit-plan)
```

### Source Code (repository root)

```text
app/
├── globals.css               # [수정] .mn-intro 페이지 레벨 클래스 추가 (기존 토큰만 사용)
└── my/
    ├── page.tsx              # [수정] 자기소개 textarea + 글자 수 카운터 + 통합 저장
    └── page.test.tsx         # [신규] 마이페이지 컴포넌트 테스트 (등록/수정/비우기/실패 시나리오)

lib/
├── store.tsx                 # [수정] introduction 상태, loadProfile select 확장, saveProfile(name, introduction)
├── intro.ts                  # [신규] normalizeIntroduction() + INTRO_MAX_LENGTH 상수 (순수 함수)
└── intro.test.ts             # [신규] 정규화·경계값 단위 테스트

DESIGN.md                     # [수정] §7에 .mn-intro 문서화 (globals.css와 같은 커밋)
```

**Structure Decision**: 기존 단일 Next.js App Router 구조를 그대로 따른다. 신규 디렉토리 없음 — 순수 로직은 `lib/`(콜로케이션 테스트 포함), UI는 `app/my/`, 스타일은 `app/globals.css` + `DESIGN.md` 동시 갱신. 백엔드 코드 없음(Supabase 기존 테이블 직접 사용).

## Complexity Tracking

> Constitution Check 위반 없음 — 해당 없음.
