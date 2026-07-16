# Quickstart: My Page Self-Introduction (자기소개) 검증 가이드

**Plan**: [plan.md](./plan.md) | **Contract**: [contracts/my-page-introduction.md](./contracts/my-page-introduction.md)

## 사전 조건

- Node.js + `npm install` 완료
- `.env.local`에 Supabase 환경 변수(`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`) 설정 — 값은 저장소 소유자가 직접 관리(훅 정책상 에이전트는 .env 접근 불가)
- 구글 로그인 가능한 테스트 계정

## 자동 검증 (완료 게이트 — 헌장 원칙 V)

```bash
npm test        # 전체 green — lib/intro.test.ts, app/my/page.test.tsx 포함, 기존 테스트 회귀 없음
npm run lint    # 무경고
npm run build   # UI 출하 변경이므로 성공 필수
```

## 수동 스모크 시나리오 (실 Supabase 대상)

```bash
npm run dev     # http://localhost:3000
```

1. **등록/조회 (US1)**: 로그인 → 사이드바 하단 아바타로 `/my` 진입 → "자기소개" textarea가 비어 있고 placeholder("자기소개를 입력하세요") 표시 확인 → 여러 줄 텍스트 입력 → 저장 → "프로필이 저장되었어요" 토스트 → 새로고침 후 줄바꿈 포함 그대로 표시되는지 확인. 로그아웃 → 재로그인 후에도 유지 확인 (FR-004, RLS 실기입 검증 — research R6).
2. **수정 (US2)**: 기존 내용 수정 + 별명도 함께 수정 → 저장 → 재진입 시 둘 다 최신 값인지 확인.
3. **비우기 (US3)**: 내용 전체 삭제 → 저장 → 재진입 시 빈 입력 + placeholder 확인. (Supabase 대시보드에서 `profile.introduction`이 `null`인지 확인하면 더 정확 — 선택)
4. **500자 제한 (FR-006)**: 500자 이상 붙여넣기 → 카운터가 `500/500`에서 멈추고 초과분이 잘리는지 확인.
5. **공백만 입력 (FR-007)**: 스페이스·줄바꿈만 입력 → 저장 → 재진입 시 미등록 상태 확인.
6. **실패 경로 (FR-005)**: 개발자도구 Network를 Offline으로 → 저장 → "저장에 실패했어요…" 토스트 + 입력값이 화면에 남아 있는지 확인.
7. **회귀 (FR-009)**: 별명만 변경 → 저장 → 홈 인사말·사이드바에 새 별명 반영 확인. 별명을 공백으로 만들고 저장 → "별명을 입력해 주세요" 토스트 확인.

## 기대 결과 요약

| 시나리오 | 기대 |
| --- | --- |
| 등록 후 재로그인 | 자기소개 100% 동일 표시 (SC-002) |
| 저장 시도 | 항상 성공/실패 토스트 (SC-003) |
| 별명 기능 | 기존과 동일 (SC-004) |
| DB | `profile` 스키마 변화 없음 — 기존 `introduction` 컬럼 값만 변경 (FR-010) |
