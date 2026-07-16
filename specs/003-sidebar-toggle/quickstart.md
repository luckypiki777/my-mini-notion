# Quickstart: 사이드바 접기/펼치기 검증 가이드

**Plan**: [plan.md](./plan.md) | **Contract**: [contracts/ui-contract.md](./contracts/ui-contract.md)

## 사전 조건

- Node.js + `npm install` 완료 (워크트리 `wt3` 기준 설치됨)
- 자동화 테스트에는 환경 변수 불필요. 수동 검증(dev 서버)에는 `.env.local`(Supabase 키) 필요 —
  워크트리에 없으면 원본 저장소에서 복사.

## 자동 검증 (기본 게이트)

```bash
# 기능 테스트만 (RED/GREEN 관찰용)
npm test components/Sidebar.test.tsx

# 완료 게이트 (constitution V)
npm test          # 전체 green + pristine output
npm run lint      # 무경고
npm run build     # UI 변경이므로 빌드 성공까지 확인
```

**기대 결과**: [ui-contract.md](./contracts/ui-contract.md)의 C1~C7 계약이 각각 테스트로 존재하고
전부 통과. 기존 33개 테스트도 깨지지 않음.

## 수동 검증 (E2E 시나리오)

```bash
npm run dev   # http://localhost:3000, 구글 로그인 후 워크스페이스 진입
```

| # | 시나리오 | 기대 결과 | 스펙 근거 |
| --- | --- | --- | --- |
| 1 | 사이드바 헤더 우측의 `«` 버튼 클릭 | 사이드바 전체가 사라지고 본문이 그 폭만큼 넓어짐. 좌상단에 `»` 버튼만 남음 | US1, SC-002 |
| 2 | `»` 버튼 클릭 | 사이드바가 이전 모습 그대로 복원 | US1 |
| 3 | 검색창에 "회의" 입력 → 접기 → 펼치기 | 검색어와 필터된 목록이 그대로 | FR-004 |
| 4 | 접은 채 다른 문서 열기(글 목록은 접혀 있으므로 홈 `/` 이동 → 최근 글 클릭) 및 마이페이지 왕복 | 계속 접힌 상태 | US2, FR-005 |
| 5 | 새로고침 (⌘R) | 사이드바 펼침(기본값)으로 시작 | Clarifications |
| 6 | Tab으로 토글 버튼 포커스 → Enter | 접기/펼치기 동작. 스크린리더가 "사이드바 접기/펼치기" 낭독 | US3, FR-006 |
| 7 | 토글 빠르게 연타 | 클릭 횟수대로 정확히 교대, 화면 깨짐 없음 | FR-007 |

## 참고

- 상태 모델: [data-model.md](./data-model.md) — `sidebarCollapsed`는 비영속(세션 내)이며
  localStorage `mininotion.v2`에 저장되지 않아야 함 (DevTools → Application에서 확인 가능).
- 시각 값은 기존 토큰만 사용 — 변경 시 `DESIGN.md` 동시 갱신 여부를 리뷰에서 확인.
