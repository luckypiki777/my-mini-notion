# Contract: 마이페이지 자기소개 (UI · 스토어)

**Date**: 2026-07-16 | **Plan**: [../plan.md](../plan.md) | **Data model**: [../data-model.md](../data-model.md)

이 기능은 외부 공개 API를 노출하지 않는다. 계약 대상은 (A) 마이페이지 UI 계약, (B) 스토어 함수 계약, (C) Supabase 기입 페이로드 계약 세 가지다.

## A. UI 계약 — `app/my/page.tsx`

| 항목 | 계약 |
| --- | --- |
| 위치 | 마이페이지 카드 내부, 별명 입력 블록과 이메일 블록 사이 |
| 라벨 | `.mn-eyebrow` 스타일의 "자기소개" |
| 입력 | 여러 줄 `<textarea class="mn-intro">`, placeholder `"자기소개를 입력하세요"` (FR-008) |
| 카운터 | textarea 아래 우측에 `{countChars(introduction)}/500` 표시 — `--text-faint`, `--fs-caption` 토큰 (FR-006) |
| 입력 제한 | onChange에서 `clampIntro`로 코드 포인트 500 초과분 즉시 차단 — 카운터는 500/500 에서 멈춤 |
| 저장 | 기존 단일 "저장" 버튼이 별명+자기소개를 함께 저장. 저장 중 버튼 비활성 + "저장 중…" (기존 동작 유지) |
| 성공 피드백 | 토스트 "프로필이 저장되었어요" (research R8) |
| 실패 피드백 | 토스트 "저장에 실패했어요. 다시 시도해 주세요" + 입력값 화면 보존 (FR-005) |
| 별명 검증 | 별명이 공백뿐이면 기존과 동일하게 토스트 "별명을 입력해 주세요", 저장 중단 (FR-009) |
| 조회 | 진입 시 스토어의 `introduction` 값이 textarea에 채워짐. 미등록이면 빈 값 + placeholder (US1/US2) |

### `.mn-intro` 스타일 계약 (`app/globals.css` + `DESIGN.md` §7 — 같은 커밋)

`.mn-nick`과 동일한 토큰 조합의 textarea 변형: `padding: 9px 12px`, 테두리 `--border-strong`, `--radius-sm`, `font: 400 15px/1.6 var(--font-sans)`, `min-height: 96px`, `resize: vertical`, `background: --surface-page`, `color: --text-body`; focus 시 테두리 `--accent` + `box-shadow: 0 0 0 3px var(--focus-ring)` (`.mn-slash`/`.mn-nick`과 동일). 신규 토큰 없음.

## B. 스토어 계약 — `lib/store.tsx`

```ts
interface Store {
  // 기존 유지 …
  introduction: string;                                  // 미등록 = ""
  setIntroduction: (value: string) => void;
  saveProfile: (name: string, introduction: string) => Promise<boolean>;  // 시그니처 확장
}
```

| 동작 | 계약 |
| --- | --- |
| `loadProfile` | `select("name, introduction")` — `introduction`이 문자열이면 상태에 반영, `null`이면 `""` 유지 |
| `saveProfile` 성공 | `true` 반환, `nickname = name.trim()`, `introduction = introduction.trim()` 반영 |
| `saveProfile` 실패 | `false` 반환, 상태 변경 없음 (입력 보존) |
| `saveProfile` 미인증 | `userId` 없으면 `false` 반환, 네트워크 호출 없음 (기존 동작) |

## C. Supabase 기입 페이로드 계약

```ts
supabase.from("profile").upsert(
  {
    user_id: userId,
    name: name.trim() || null,
    introduction: normalizeIntro(introduction),  // trim 결과 || null
  },
  { onConflict: "user_id" },
);
```

- 스키마 변경 없음 — 기존 `profile` 테이블·기존 RLS 정책 그대로 (FR-010, research R1·R6).
- `introduction`에 기입되는 값은 `null` 또는 「trim된, 내부 줄바꿈 보존, 코드 포인트 ≤ 500」 텍스트뿐이다.

## 계약 검증 (테스트 매핑)

| 계약 | 검증 위치 |
| --- | --- |
| clamp·normalize 규칙 | `lib/intro.test.ts` (단위, mock 없음) |
| UI 계약 A 전체 | `app/my/page.test.tsx` — 실제 StoreProvider + supabase 모듈 경계 대체 (research R7) |
| 스토어 계약 B·페이로드 계약 C | `app/my/page.test.tsx`에서 대체 클라이언트에 전달된 upsert 페이로드 검사 |
| RLS 실기입 | `quickstart.md` 수동 스모크 (자동화 불가 — 실계정 필요) |
