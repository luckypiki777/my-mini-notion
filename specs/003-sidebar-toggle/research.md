# Research: 사이드바 접기/펼치기

**Date**: 2026-07-16 | **Plan**: [plan.md](./plan.md)

Technical Context에 NEEDS CLARIFICATION은 없다. 아래는 설계 확정을 위해 검토한 결정 사항이다.

## D1. 접힘/펼침 상태의 위치

- **Decision**: 전역 스토어(`lib/store.tsx`의 `StoreProvider`)에 `sidebarCollapsed: boolean`(기본
  `false`)과 `toggleSidebar()`를 추가한다. `PersistedState`(localStorage 페이로드)에는 넣지 않는다.
- **Rationale**: FR-005는 "화면(문서) 간 이동 후에도 유지"를 요구한다. `/my`는 `(workspace)` 라우트
  그룹 밖이라 레이아웃·Sidebar가 언마운트되므로, 레이아웃/컴포넌트 로컬 state로는 마이페이지를
  다녀오면 상태가 초기화된다. `StoreProvider`는 루트 레이아웃에 있어 세션 내 모든 이동에서
  살아남고, Clarifications의 "세션 내에서만 유지, 새로고침 시 초기화" 결정과 정확히 일치한다
  (in-memory이므로 새로고침 시 자연스럽게 기본값 복귀).
- **Alternatives considered**:
  - `(workspace)/layout.tsx`의 `useState` — `/my` 왕복 시 상태 유실(FR-005 위반). 기각.
  - URL 쿼리 파라미터 — 모든 내비게이션 코드에 파라미터 전파 필요, 과도한 복잡도(YAGNI 위반). 기각.
  - `localStorage` 영속화 — Clarifications에서 명시적으로 범위 밖으로 확정. 기각.

## D2. 접힌 상태의 렌더링 방식

- **Decision**: `Sidebar` 컴포넌트가 스토어의 `sidebarCollapsed`를 읽어, 펼침이면 기존 `aside`를,
  접힘이면 화면 상단 좌측의 펼치기 버튼 하나만 조건부 렌더링한다. 레이아웃은 변경하지 않는다.
- **Rationale**: 검색어(`search`)는 `Sidebar` 컴포넌트 자신의 `useState`에 있다. 조건부 분기가
  `Sidebar` **내부**에 있으면 컴포넌트는 계속 마운트된 채 하위 트리만 바뀌므로 검색어가 그대로
  보존된다(FR-004). `aside`가 사라지면 flex 컨테이너의 `main(flex: 1)`이 자동으로 전체 폭을
  차지해 FR-002도 추가 코드 없이 충족된다. 레이아웃 무변경이라 인증 가드 로직도 건드리지 않는다.
- **Alternatives considered**:
  - `display: none`으로 숨기기 — 상태는 보존되지만 숨겨진 대화형 요소가 DOM에 남아
    `aria-hidden`/포커스 관리가 추가로 필요. 조건부 렌더링이 더 단순하고 의미론적으로 깨끗함. 기각.
  - 레이아웃에서 `<Sidebar>` 자체를 언마운트 — 검색어 등 내부 상태 유실(FR-004 위반), 펼치기 버튼을
    레이아웃에 별도 구현해야 함. 기각.
  - 폭 0으로 줄이는 CSS 트랜지션 — 애니메이션은 필수 아님(스펙 Assumptions), overflow 처리 등
    부수 복잡도. YAGNI로 기각.

## D3. 토글 버튼의 형태·위치·스타일

- **Decision**:
  - **접기 버튼**(펼친 상태): 사이드바 워크스페이스 헤더 행의 우측 끝에 배치. 아이콘 문자 `«`,
    `aria-label="사이드바 접기"`. 기존 토큰만 사용: hover `--surface-hover`, `--radius-sm`,
    색 `--text-muted`, 전환 `--dur-fast --ease-standard`.
  - **펼치기 버튼**(접힌 상태): `position: fixed; top/left ≈ 10px`(사이드바 패딩과 정렬)의 작은
    버튼. 아이콘 문자 `»`, `aria-label="사이드바 펼치기"`. 동일 토큰 사용.
- **Rationale**: Clarifications에서 "완전 숨김 + 화면 상단 좌측 펼치기 버튼"으로 확정. 헤더 행
  우측 배치는 Notion 관례이자 스펙 Assumption("사이드바 상단, 워크스페이스 헤더 부근")과 일치.
  네이티브 `<button>` 요소를 사용하므로 키보드 포커스·Enter/Space 활성화(FR-006)가 기본 제공된다.
- **Alternatives considered**:
  - DS `Button` 컴포넌트 재사용 — 텍스트 버튼 위주 스펙(높이 26px+, 패딩)이라 22px 아이콘 전용
    정사각 버튼에는 스타일 오버라이드가 더 많아짐. 인라인 스타일 + 토큰 참조(기존 Sidebar 헤더와
    동일한 방식)가 더 단순. 기각(단, 구현 중 재검토 가능).
  - 햄버거 아이콘(☰) — `«`/`»` 쌍이 접기/펼치기 방향을 더 직관적으로 전달. 기각.

## D4. 접근성 패턴

- **Decision**: 상태별로 하나만 존재하는 토글 버튼에 수행할 동작을 설명하는 `aria-label`
  ("사이드바 접기" / "사이드바 펼치기")을 부여한다. `aria-expanded`는 사용하지 않는다.
- **Rationale**: 접힘/펼침에서 서로 다른 버튼이 렌더링되는 구조이므로, 사라지는 버튼에
  `aria-expanded`를 붙이는 것보다 동작 기반 레이블이 보조기술 사용자에게 명확하다(US3 수용 기준
  "현재 수행할 동작을 설명하는 접근 가능한 이름"과 일치). 테스트에서도
  `getByRole("button", { name: "사이드바 접기" })`로 안정적으로 조회 가능.
- **Alternatives considered**: 단일 버튼 + `aria-expanded` 토글 — 버튼이 화면 위치를 크게 이동해
  (사이드바 안 ↔ 화면 좌상단) 오히려 혼란. 기각.

## D5. 테스트 전략

- **Decision**: `components/Sidebar.test.tsx` 신규 작성. 기존 컨벤션(`page.test.tsx`)대로 실제
  `StoreProvider`로 감싸 렌더하고 `next/navigation`(useRouter/usePathname)만 모킹한다.
  RTL `rerender`로 Sidebar 언마운트→재마운트를 재현해 FR-005(이동 간 상태 유지)를 검증한다.
- **Rationale**: constitution의 모킹 정책(실제 동작 검증, 프레임워크 경계만 모킹)과 기존 테스트
  컨벤션을 그대로 따른다. 스토어가 실제로 동작하므로 상태 유지·복원이 mock이 아닌 real behavior로
  검증된다.
- **Alternatives considered**: 스토어를 모킹한 Sidebar 단위 테스트 — mock 동작 검증이 되어버림
  (안티패턴 정책 위반). 기각.

## D6. 전환 애니메이션

- **Decision**: v1에서는 애니메이션 없이 즉시 전환한다.
- **Rationale**: 스펙 Assumptions가 애니메이션을 선택 요소로 명시. 조건부 렌더링(D2)과 YAGNI
  원칙에 부합하며 SC-004(0.5초 이내)를 여유 있게 충족.
- **Alternatives considered**: 폭 트랜지션(`--dur-med`) — D2에서 기각한 CSS 방식 전제가 필요. 기각.
