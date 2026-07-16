# Implementation Plan: 사이드바 접기/펼치기

**Branch**: `003-sidebar-toggle` | **Date**: 2026-07-16 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/003-sidebar-toggle/spec.md`

## Summary

사이드바 상단에 접기 토글 버튼을 추가하고, 접힌 상태에서는 사이드바 전체를 숨긴 채 화면 상단
좌측에 펼치기 버튼만 남긴다. 접힘/펼침 상태는 전역 스토어(`lib/store.tsx`)의 세션 내 in-memory
상태로 관리해 문서·마이페이지 이동 후에도 유지하고(새로고침 시 펼침으로 초기화, localStorage
비영속), `Sidebar` 컴포넌트가 상태에 따라 `aside` 전체 또는 펼치기 버튼만 조건부 렌더링한다.
Sidebar 컴포넌트 자체는 항상 마운트되어 있으므로 검색어 등 내부 상태가 접기 전후에 보존된다.

## Technical Context

**Language/Version**: TypeScript 5.7 (`strict`), React 19, Next.js 15 (App Router)

**Primary Dependencies**: 기존 스택만 사용 — React Context 기반 전역 스토어(`lib/store.tsx`),
디자인 시스템 컴포넌트(`components/ds/Button.tsx`), CSS 변수 토큰(`app/globals.css`). 신규 의존성 없음.

**Storage**: N/A — in-memory UI 상태(세션 내). Clarifications에 따라 localStorage 영속화는 범위 밖
(기존 `PersistedState`에 추가하지 않음).

**Testing**: Vitest 4 + @testing-library/react 16 + jest-dom + jsdom. 기존 컨벤션: 실제
`StoreProvider`로 렌더하고 `next/navigation` 프레임워크 경계만 모킹 (`app/(workspace)/doc/[id]/page.test.tsx` 참조).

**Target Platform**: 데스크톱 웹 브라우저 (모바일 반응형은 스펙 범위 밖)

**Project Type**: 웹 앱 (Next.js App Router, 클라이언트 컴포넌트 중심)

**Performance Goals**: 토글 조작 후 0.5초 이내 시각적 완료 (SC-004) — 애니메이션 없는 즉시 전환이므로
단일 React 리렌더 비용뿐, 여유 있게 충족.

**Constraints**: 접힌 상태에서 펼치기 컨트롤 상시 노출(FR-003), 펼침 시 검색어 포함 내용 복원(FR-004),
키보드 조작·접근 가능한 이름(FR-006), 상태는 접힘/펼침 2값만 존재(FR-007).

**Scale/Scope**: 컴포넌트 2개 수정(`lib/store.tsx`, `components/Sidebar.tsx`) + 테스트 1~2개 파일 +
`DESIGN.md` 갱신. 신규 토큰 불필요 예상.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

Derived from `.specify/memory/constitution.md` v1.0.0. Each gate MUST be satisfied (or its
violation justified in Complexity Tracking below).

- [x] **I. TDD (NON-NEGOTIABLE)**: 각 동작(토글, 상태 유지, 복원, 접근성)마다 실패하는 테스트를 먼저
      작성·관찰 후 구현한다(Red → Green → Refactor). 모킹은 `next/navigation` 프레임워크 경계만 —
      스토어·컴포넌트·DOM은 실제 사용(기존 테스트 컨벤션과 동일, 안티패턴 정책 준수).
- [x] **II. Design System Fidelity**: `DESIGN.md`를 먼저 읽었음(§3–§6, §8). 기존 토큰만 재사용
      (`--surface-hover`, `--radius-sm`, `--text-muted`, `--dur-fast` 등) — 신규 토큰 없음.
      `DESIGN.md` §6.5(Sidebar 행)·§8.1(셸)을 구현과 같은 커밋에서 갱신한다.
- [x] **III. Type Safety & Static Gates**: `strict` 유지, `any`/`@ts-ignore` 미사용. `Store` 인터페이스에
      `sidebarCollapsed: boolean` / `toggleSidebar: () => void` 명시 타입 추가. `npm run lint` 통과 계획.
- [x] **IV. Simplicity & YAGNI**: 스토어 필드 2개 + Sidebar 조건부 렌더링이 전부. 애니메이션·영속화·
      좁은 레일·모바일 대응 등 스펙 밖 복잡도 없음. Complexity Tracking 위반 없음.
- [x] **V. Verification Before Completion**: 완료 게이트 = `npm test`(전체 green, pristine),
      `npm run lint`(무경고), UI 변경이므로 `npm run build` 성공까지 관찰 후 완료 선언.

**Post-design re-check (Phase 1 이후)**: 설계 산출물(research/data-model/contracts/quickstart) 확정
후 재평가 — 위반 없음, 게이트 전부 유지. ✅

## Project Structure

### Documentation (this feature)

```text
specs/003-sidebar-toggle/
├── plan.md              # This file (/speckit-plan command output)
├── research.md          # Phase 0 output (/speckit-plan command)
├── data-model.md        # Phase 1 output (/speckit-plan command)
├── quickstart.md        # Phase 1 output (/speckit-plan command)
├── contracts/
│   └── ui-contract.md   # Phase 1 output — 스토어 API·UI 동작 계약
└── tasks.md             # Phase 2 output (/speckit-tasks command - NOT created by /speckit-plan)
```

### Source Code (repository root)

```text
app/
├── (workspace)/
│   └── layout.tsx           # 변경 없음 (Sidebar가 자체적으로 접힘 처리)
└── globals.css              # 변경 없음 예상 (기존 토큰 재사용)

components/
├── Sidebar.tsx              # [수정] 접기 버튼 + 접힘 시 펼치기 버튼 조건부 렌더링
├── Sidebar.test.tsx         # [신규] 토글·복원·상태유지·접근성 테스트 (TDD)
└── ds/                      # 변경 없음 (Button 재사용)

lib/
└── store.tsx                # [수정] sidebarCollapsed + toggleSidebar 추가 (비영속)

DESIGN.md                    # [수정] §6.5 Sidebar·§8.1 셸 설명 갱신 (구현과 같은 커밋)
```

**Structure Decision**: 기존 단일 Next.js 앱 구조를 그대로 사용한다. 상태는 루트에 이미 존재하는
`StoreProvider`(전역 Context)에 두어 `(workspace)` 레이아웃 밖(`/my`)을 오가도 유지되게 하고,
렌더링 분기는 `Sidebar` 컴포넌트 내부에 둔다(레이아웃 무변경). 테스트는 기존 컨벤션대로 대상
컴포넌트 옆에 콜로케이션한다(`components/Sidebar.test.tsx`).

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

위반 없음 — 해당 없음.
