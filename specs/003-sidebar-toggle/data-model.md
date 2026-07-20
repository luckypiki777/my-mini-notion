# Data Model: 사이드바 접기/펼치기

**Date**: 2026-07-16 | **Plan**: [plan.md](./plan.md)

이 기능은 서버·영속 데이터가 없는 순수 UI 상태 기능이다. 엔티티는 세션 내 상태 1개뿐이다.

## SidebarVisibility (세션 내 UI 상태)

| 필드 | 타입 | 초기값 | 설명 |
| --- | --- | --- | --- |
| `sidebarCollapsed` | `boolean` | `false` (펼침) | 사이드바 접힘 여부. `Store` 인터페이스(`lib/store.tsx`)에 위치. |

### 상태 전이

```text
        toggleSidebar()
펼침(false) ──────────────▶ 접힘(true)
        ◀──────────────
        toggleSidebar()
```

- 상태는 정확히 2개(FR-007). `toggleSidebar()`는 함수형 업데이트(`setState(prev => !prev)`)로
  연속 호출에도 호출 횟수만큼 정확히 교대함을 보장한다.
- **수명주기**: React 세션(in-memory) — 라우트 이동에도 유지(FR-005), 새로고침 시 초기값 `false`로
  복귀(Clarifications 확정).

### 검증 규칙

- `PersistedState`(localStorage 페이로드, `lib/types.ts`)에 **포함하지 않는다** — 영속화는 범위 밖.
- 파생 상태 없음: 검색어·페이지 목록 등 기존 상태와 독립적이며, 접힘 여부는 렌더 분기에만 쓰인다.

## 기존 엔티티 영향

| 대상 | 영향 |
| --- | --- |
| `Page`, `PersistedState` (`lib/types.ts`) | 변경 없음 |
| `Store` 인터페이스 (`lib/store.tsx`) | `sidebarCollapsed: boolean`, `toggleSidebar: () => void` 2개 멤버 추가 |
