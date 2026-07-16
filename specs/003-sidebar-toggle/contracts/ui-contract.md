# UI Contract: 사이드바 접기/펼치기

**Date**: 2026-07-16 | **Plan**: [../plan.md](../plan.md) | **Data model**: [../data-model.md](../data-model.md)

이 앱의 외부 인터페이스는 UI다. 아래 계약은 테스트(`components/Sidebar.test.tsx`)가 검증해야 할
관찰 가능한 동작을 정의한다.

## 1. 스토어 API 계약 (`lib/store.tsx`)

```ts
interface Store {
  // ...기존 멤버 유지 (변경·삭제 없음)...

  /** 사이드바 접힘 여부. 초기값 false(펼침). 세션 내 in-memory, 비영속. */
  sidebarCollapsed: boolean;
  /** 접힘/펼침을 반전한다. 함수형 업데이트로 연속 호출에도 정확히 교대. */
  toggleSidebar: () => void;
}
```

- `StoreProvider` 마운트 직후 `sidebarCollapsed === false`.
- `toggleSidebar()` n회 호출 후 `sidebarCollapsed === (n % 2 === 1)`.
- `localStorage`(`mininotion.v2`)에 이 상태가 기록되지 않는다.

## 2. Sidebar 렌더링 계약 (`components/Sidebar.tsx`)

### 펼친 상태 (`sidebarCollapsed === false`) — 기존 UI + 접기 버튼

| 요소 | 계약 |
| --- | --- |
| `aside` 컨테이너 | 기존과 동일하게 렌더 (워크스페이스 헤더·검색·새 페이지·글 목록·푸터) |
| **접기 버튼** | `role=button`, 접근 가능한 이름 **"사이드바 접기"**. 워크스페이스 헤더 행 우측에 위치. 아이콘 문자 `«` |
| 펼치기 버튼 | 존재하지 않음 |

### 접힌 상태 (`sidebarCollapsed === true`) — 완전 숨김 + 펼치기 버튼

| 요소 | 계약 |
| --- | --- |
| `aside` 컨테이너 | DOM에 존재하지 않음 (검색 입력·"＋ 새 페이지"·글 목록·마이페이지 행 모두 부재) |
| **펼치기 버튼** | `role=button`, 접근 가능한 이름 **"사이드바 펼치기"**. 화면 좌상단 고정(`position: fixed`), 항상 보임. 아이콘 문자 `»` |
| 본문 영역 | 레이아웃 flex에 의해 사이드바 폭(`--sidebar-w`)만큼 자동 확장 (레이아웃 코드 변경 없음) |

### 동작 계약

| # | Given | When | Then | 근거 |
| --- | --- | --- | --- | --- |
| C1 | 펼침 | "사이드바 접기" 클릭 | `aside` 사라지고 "사이드바 펼치기" 버튼 표시 | FR-001·002·003 |
| C2 | 접힘 | "사이드바 펼치기" 클릭 | `aside` 복원, "사이드바 접기" 버튼 표시 | FR-001·004 |
| C3 | 검색어 "회의" 입력 후 접기 | 펼치기 클릭 | 검색 입력 값 "회의" 및 필터된 목록 유지 | FR-004 |
| C4 | 접힘 | Sidebar 언마운트 → 재마운트 (라우트 이동 재현, 동일 StoreProvider) | 여전히 접힘 | FR-005 |
| C5 | 펼침 | 토글 3회 연속 클릭 | 접힘 (홀수 회 → 접힘, 중간 상태 없음) | FR-007 |
| C6 | 펼침 | Tab으로 접기 버튼 포커스 후 Enter(또는 Space) | 접힘 | FR-006 |
| C7 | 임의 상태 | — | 토글 버튼이 동작을 설명하는 접근 가능한 이름 보유 | FR-006, US3 |

## 3. 시각 계약 (DESIGN.md 준수)

- 신규 토큰 없음. 사용 토큰: `--surface-hover`(hover 배경), `--radius-sm`, `--text-muted`(아이콘 색),
  `--dur-fast` + `--ease-standard`(hover 전환), 펼치기 버튼 배경 `--surface-panel` 또는 투명 + 테두리
  `--border-default` 중 구현 시 확정.
- 버튼은 네이티브 `<button>` — 키보드 포커스·활성화 기본 제공.
- 구현 커밋에서 `DESIGN.md` §6.5(Sidebar 행)·§8.1(셸)을 함께 갱신한다.
