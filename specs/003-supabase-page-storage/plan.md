# Implementation Plan: 게시글 클라우드 저장 전환 (내 글만 보이는 게시글)

**Branch**: `003-supabase-page-storage` | **Date**: 2026-07-16 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/003-supabase-page-storage/spec.md`

## Summary

`lib/store.tsx`의 localStorage 기반 글 저장을 Supabase `public.page` 테이블 CRUD로 교체한다.
데이터 접근은 클라이언트에서 기존 `@supabase/supabase-js` 클라이언트(`lib/supabase.ts`)로 수행하고,
"본인 글만" 규칙은 `page` 테이블의 RLS 정책(현재 0개 → own-only 4개 추가)으로 데이터 계층에서 강제한다.
테이블 구조(컬럼)는 일절 변경하지 않는다. 편집은 낙관적 로컬 반영 + 디바운스 자동 저장, 시드 데이터는 제거,
글 0개는 기존 빈 상태 UI를 재사용한다.

## Technical Context

**Language/Version**: TypeScript 5.7 (`strict`), React 19, Next.js 15 (App Router)

**Primary Dependencies**: `@supabase/supabase-js` v2 (이미 인증·profile에서 사용 중), 기존 `StoreProvider` 컨텍스트

**Storage**: Supabase Postgres `public.page` — 구조 고정(변경 금지):
`id uuid PK default gen_random_uuid()` · `created_at timestamptz default now()` · `title text null` ·
`content text null` · `user_id uuid FK → auth.users.id`. RLS enabled, 정책 0개(deny-all) → own-only 정책 추가 필요

**Testing**: Vitest 4 + @testing-library/react 16 + jsdom (`vitest.config.ts`, 콜로케이트 `*.test.tsx`)

**Target Platform**: 모던 브라우저(클라이언트 사이드 데이터 접근), 기존 Google OAuth 세션 재사용

**Project Type**: 단일 Next.js 웹 앱 (백엔드 없음 — Supabase가 데이터 계층)

**Performance Goals**: 등록·수정·삭제 결과 3초 내 화면 반영(SC-004); 자동 저장 디바운스 ~800ms

**Constraints**: `page` 테이블 구조 변경 금지(FR-007) — 컬럼 추가·기본값 변경 불가, 정책(CREATE POLICY)만 허용;
localStorage를 글 저장소로 사용 금지(FR-010); 접근 제어는 RLS로 우회 불가하게(FR-006)

**Scale/Scope**: 개인 노트 볼륨(사용자당 수십~수백 글), 화면 3곳(홈·사이드바·문서 편집) + 스토어 1곳 수정

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

Derived from `.specify/memory/constitution.md` v1.0.0.

- [x] **I. TDD (NON-NEGOTIABLE)**: 각 단위는 실패 테스트 선행. `pageRepo`는 주입된 가짜 Supabase 클라이언트
      (실제 쿼리 체인·완전한 행 구조를 그대로 반영)로, `StoreProvider`는 `repo` prop 의존성 주입(기본값 = 실제 구현)으로
      테스트한다 — 모듈 목킹 대신 DI 우선, 목 정책 준수. 기존 `page.test.tsx`는 RED 확인 후 새 흐름으로 갱신.
- [x] **II. Design System Fidelity**: 시각 변경은 문구·상태 표시 수준(저장 중/저장됨, "만든 날짜" 라벨, 기존 빈 상태 재사용).
      신규 토큰 불필요 — 기존 시맨틱 별칭과 `--nt-green`만 재사용. 작업 전 `DESIGN.md` 확인, 토큰 변경 없으므로 문서 갱신 불요.
- [x] **III. Type Safety & Static Gates**: `strict` 유지, `any`/`@ts-ignore` 금지. DB 행 타입 `PageRow`를 명시 정의.
      `npm run lint` 무경고 통과를 완료 게이트에 포함.
- [x] **IV. Simplicity & YAGNI**: 서버 액션·API 라우트·전역 캐시 라이브러리 도입 없이 기존 컨텍스트 구조 유지.
      추가 복잡도는 디바운스 1개와 repo 계층 1개뿐 — 각각 SC-004/테스트 격리에 필요(Complexity Tracking 해당 없음).
- [x] **V. Verification Before Completion**: 완료 게이트 = `npm test` + `npm run lint` + `npm run build` 모두 무결 출력,
      그리고 quickstart.md의 2계정 교차 검증 시나리오 통과.

**Post-design re-check (Phase 1 완료 후)**: 위 5개 게이트 변동 없음 — 통과.

## Project Structure

### Documentation (this feature)

```text
specs/003-supabase-page-storage/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/
│   ├── rls-policies.sql # page 테이블 own-only RLS 정책 (구조 변경 없음)
│   └── page-repo.md     # 데이터 접근 계층 인터페이스 계약
└── tasks.md             # Phase 2 output (/speckit-tasks — 이 명령에서 생성 안 함)
```

### Source Code (repository root)

```text
lib/
├── types.ts             # [수정] Page(UI 모델) 유지 + PageRow(DB 행) 추가, PersistedState 제거
├── pageRepo.ts          # [신규] listPages/createPage/updatePage/deletePage — supabase 클라이언트 주입형
├── pageRepo.test.ts     # [신규] 가짜 클라이언트로 매핑·정렬·소유 스코프·오류 전파 검증
├── store.tsx            # [수정] localStorage/시드 제거, 인증 후 목록 로드, 낙관적 갱신 + 디바운스 저장
└── supabase.ts          # [유지] 기존 클라이언트 재사용

app/(workspace)/
├── layout.tsx           # [유지] 인증 가드 그대로 (비로그인 → /login)
├── page.tsx             # [수정] createPage async 대응, 빈 상태 UI 재사용
└── doc/[id]/
    ├── page.tsx         # [수정] 저장 상태 표시(저장 중/저장됨), "만든 날짜" 라벨, 로딩·없는 글 처리
    └── page.test.tsx    # [수정] 새 저장 흐름 기준으로 갱신 (RED 선행)

components/
└── Sidebar.tsx          # [수정] createPage async 대응

supabase (원격, MCP apply_migration):
└── add_page_rls_policies  # contracts/rls-policies.sql 적용 — CREATE POLICY만, ALTER TABLE 없음
```

**Structure Decision**: 단일 Next.js 앱 구조를 유지한다. 새 계층은 `lib/pageRepo.ts` 하나뿐이며,
이는 (a) DB 행↔UI 모델 매핑을 한곳에 모으고 (b) 헌법의 목 정책(DI 우선)을 지키는 테스트 격리 지점이 된다.
상태 관리는 기존 `StoreProvider` 컨텍스트를 그대로 쓰고 외부 상태 라이브러리는 도입하지 않는다.

## Complexity Tracking

> Constitution Check 위반 없음 — 해당 사항 없음.
