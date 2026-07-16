# Quickstart: Dark Mode Toggle 검증 가이드

**Feature**: 003-dark-mode | 계약: [contracts/theme-contract.md](./contracts/theme-contract.md)

## 사전 조건

```bash
npm install          # 의존성 (신규 의존성 없음)
```

## 자동 검증 (완료 게이트)

```bash
npm test             # 전체 테스트 — theme 유닛 + ThemeToggle + 기존 33개 회귀
npm run lint         # 무경고 통과
npm run build        # 프로덕션 빌드 성공 (UI 변경 게이트)
```

기대: 세 명령 모두 에러·경고 없이(pristine) 통과.

## 수동 E2E 시나리오

`npm run dev` 후 브라우저에서:

| # | 시나리오 | 절차 | 기대 결과 (스펙) |
| --- | --- | --- | --- |
| 1 | 토글 전환 | 사이드바 푸터의 🌙 버튼 클릭 | 사이드바·본문·카드 전체가 즉시 다크로; 버튼이 ☀️/`라이트모드`로 변경 (US1, SC-001) |
| 2 | 복귀 | ☀️ 버튼 다시 클릭 | 전체가 라이트로 복귀 (FR-002) |
| 3 | 새로고침 유지 | 다크 상태에서 새로고침 | 다크로 로드, **라이트 깜빡임 없음** (US2, FR-007) — DevTools에서 `localStorage["mininotion.theme"] === "dark"` 확인 |
| 4 | 최초 방문 기본값 | `localStorage.removeItem("mininotion.theme")` 후 OS를 다크로 설정하고 새로고침 | 다크로 로드; OS 라이트면 라이트 (US3, SC-004) |
| 5 | 명시 선택 우선 | 토글로 라이트 선택 → OS를 다크로 변경 → 새로고침 | 라이트 유지 (US3-3) |
| 6 | 사이드바 없는 화면 | 다크 상태에서 `/login`, `/my` 이동 | 두 화면 모두 다크 적용 (Edge Case) |
| 7 | 접근성 | Tab으로 토글에 포커스 → Enter/Space | 키보드로 전환됨; 스크린리더가 "다크모드로 전환" + pressed 상태 낭독 (FR-008) |
| 8 | 대비 | 다크에서 본문·제목·메타 텍스트 육안/檢査 도구 확인 | WCAG AA 수준 대비 (SC-003) — [research.md R2](./research.md) 값 기준 |

## 회귀 확인 포인트

- 라이트 모드 외관이 기존과 픽셀 동일해야 한다 (`:root` 라이트 값 미변경, `#fff`→`var(--surface-card)` 치환은 동일 색).
- 커버 이미지·토스트·삭제 모달·글자수 배지가 두 테마 모두에서 정상 표시.
