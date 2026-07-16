# Data Model: My Page Self-Introduction (자기소개)

**Date**: 2026-07-16 | **Plan**: [plan.md](./plan.md) | **Research**: [research.md](./research.md)

## 1. 영속 데이터 (Supabase — 변경 없음)

### `public.profile` (기존 테이블, 스키마 변경 금지 · 불필요)

| 컬럼 | 타입 | 제약 | 이 기능에서의 사용 |
| --- | --- | --- | --- |
| `id` | uuid | PK, default `gen_random_uuid()` | 사용 안 함 |
| `created_at` | timestamptz | default `now()` | 사용 안 함 |
| `name` | text | nullable | 별명 (기존 그대로) |
| `user_id` | uuid | unique, FK → `auth.users.id` | upsert 충돌 키 (`onConflict: "user_id"`) |
| `introduction` | text | nullable | **자기소개 (이 기능이 읽고 쓰는 컬럼)** |

- RLS 활성화 상태 — 기존 정책 그대로 사용 (research R6).
- **값 규약**: `introduction`은 trim 후 빈 문자열이면 `null`(= 미등록, FR-007), 그 외에는 내부 줄바꿈이 보존된 텍스트. 코드 포인트 기준 최대 500자(FR-006, research R5).

## 2. 클라이언트 상태 (`lib/store.tsx`)

### `Store` 인터페이스 확장

| 멤버 | 타입 | 설명 |
| --- | --- | --- |
| `introduction` | `string` | 화면 표시용 자기소개. 미등록이면 `""`. DB의 `null` ↔ 화면의 `""` 매핑 |
| `setIntroduction` | `(value: string) => void` | textarea 입력 반영 (clamp는 페이지에서 수행) |
| `saveProfile` | `(name: string, introduction: string) => Promise<boolean>` | **시그니처 확장** — 별명+자기소개를 단일 upsert로 저장 (research R2) |

### 상태 전이

```text
초기값: introduction = ""
  │
  ├─ loadProfile(user) 성공, data.introduction 존재 → introduction = data.introduction
  ├─ loadProfile(user) 성공, data.introduction null  → introduction = "" (변경 없음)
  │
  ├─ setIntroduction(v) → introduction = v (타이핑 중 원본 유지)
  │
  ├─ saveProfile(name, intro) 성공 → introduction = trim(intro)  // DB에는 trim(intro) || null
  ├─ saveProfile(name, intro) 실패 → introduction 변경 없음 (입력 보존, FR-005)
  │
  └─ 로그아웃(onAuthStateChange session=null) → loadedProfileFor 리셋 (기존 동작)
```

- `loadProfile`의 select는 `"name"` → `"name, introduction"`으로 확장. 응답 타입: `{ name: string | null; introduction: string | null }`.
- 프로필 행 자동 생성 fallback(트리거 이전 가입 계정)은 기존대로 `{ user_id, name }`만 기입 — `introduction`은 DB default(null) 유지.
- localStorage `PersistedState`에는 **추가하지 않음** (research R4).

## 3. 순수 로직 모듈 (`lib/intro.ts` — 신규)

| 심볼 | 시그니처 | 규칙 |
| --- | --- | --- |
| `INTRO_MAX_LENGTH` | `500` (상수) | 코드 포인트 기준 최대 길이 |
| `clampIntro` | `(raw: string) => string` | `Array.from(raw).slice(0, INTRO_MAX_LENGTH).join("")` — 입력 단계 초과분 차단 |
| `normalizeIntro` | `(raw: string) => string \| null` | `raw.trim()`이 빈 문자열이면 `null`, 아니면 trim 결과(내부 줄바꿈 보존) — 저장 단계 정규화 |

**검증 규칙 매핑**: FR-006(500자) → `clampIntro` + `countChars`(기존 `lib/count.ts`) 표시 · FR-007(공백만 → 빈 값) → `normalizeIntro` · Edge(줄바꿈 보존) → `normalizeIntro`는 내부 공백을 건드리지 않음.

## 4. 엔티티 관계

```text
auth.users (Supabase 관리) 1 ── 1 public.profile (user_id unique FK)
                                    ├─ name          → Store.nickname
                                    └─ introduction  → Store.introduction   ← 이 기능
```
