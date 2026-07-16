# Data Model: 게시글 클라우드 저장 전환

**Feature**: 003-supabase-page-storage | **Date**: 2026-07-16

## 저장 모델 (변경 금지 — 이미 존재)

### `public.page` (Supabase Postgres, RLS enabled)

| 컬럼 | 타입 | 제약/기본값 | 비고 |
|------|------|-------------|------|
| `id` | `uuid` | PK, `gen_random_uuid()` | 글 식별자 (URL `/doc/[id]`에 사용) |
| `created_at` | `timestamptz` | `now()` | 생성 시각 — 목록 정렬 기준(내림차순) |
| `title` | `text` | nullable | 제목. 빈 제목은 생성 시 `"제목 없음"`으로 저장 |
| `content` | `text` | nullable | 본문 |
| `user_id` | `uuid` | FK → `auth.users.id` | 소유자. insert 시 클라이언트가 명시 지정 (컬럼 default 추가 금지) |

구조(컬럼·타입·기본값·제약) 변경 절대 금지 — 허용되는 DB 변경은 RLS **정책 추가**뿐
([contracts/rls-policies.sql](./contracts/rls-policies.sql)).

### 관계

- `auth.users (1) ── (N) public.page` : 사용자당 여러 글, 글은 정확히 한 명의 소유자.
- `profile`(닉네임)은 본 기능 범위 밖 — 기존 동작 유지.

## 코드 타입 (lib/types.ts)

### `PageRow` — DB 행 (신규)

```ts
interface PageRow {
  id: string;          // uuid
  created_at: string;  // ISO timestamptz
  title: string | null;
  content: string | null;
  user_id: string;     // uuid
}
```

### `Page` — UI 모델 (유지, 의미 재정의)

```ts
interface Page {
  id: string;        // = PageRow.id
  icon: string;      // 항상 "📄" (DB에 컬럼 없음 — 고정 기본값)
  title: string;     // PageRow.title ?? ""
  content: string;   // PageRow.content ?? ""
  updatedAt: number; // Date.parse(PageRow.created_at) — 생성 시각. UI 라벨은 "만든 날짜"
}
```

### 제거되는 타입

- `PersistedState` — localStorage 영속이 사라지므로 삭제 (FR-010).

## 매핑 규칙 (pageRepo 내부 단일 지점)

| 방향 | 규칙 |
|------|------|
| Row → Page | `icon: "📄"` 고정 · `title/content`의 `null → ""` · `updatedAt: Date.parse(created_at)` |
| 생성 (Page ← 입력) | `title: 입력.trim() \|\| "제목 없음"` · `content: ""` · `user_id: 현재 세션 uid` (id/created_at은 DB 기본값) |
| 수정 | `title`/`content`만 부분 업데이트. `user_id`·`created_at`·`id`는 절대 변경하지 않음 |

## 검증 규칙 (스펙 FR 대응)

- 생성·수정·삭제·조회는 로그인 세션 필수 (FR-001/008) — 비로그인 시 repo 호출 자체를 막고(가드), RLS가 최종 차단.
- 목록·상세는 본인 글만 (FR-003) — 쿼리에 별도 필터 없이도 RLS `page_select_own`이 보장. 타인 글 id로 조회 시 0행
  → "없는 글" 처리.
- 수정·삭제는 본인 글만 (FR-004/005) — RLS `page_update_own`/`page_delete_own`. 타인 글 대상 요청은 0행 영향으로 종료.
- 실패(네트워크·세션 만료)는 호출부로 전파되어 토스트 알림 (FR-009).

## 상태 전이 (글 생명주기)

```text
[없음] --createPage(제목?)--> [저장됨(빈 내용)] --updatePage(디바운스 자동저장)--> [저장됨]
                                    |                                             |
                                    +---------- deletePage(확인 후) --------------+--> [영구 삭제]
```

- 편집 중 상태는 클라이언트 메모리에만 존재(낙관적 갱신), 800ms 디바운스 후 DB에 수렴.
- 동시 편집: 마지막 저장 우선(스펙 Edge Case). 삭제는 즉시 반영, 복구 없음(soft delete 컬럼 추가 불가).

## 스토어 상태 (lib/store.tsx — 파생 상태, 저장 안 됨)

| 상태 | 변경 | 설명 |
|------|------|------|
| `pages: Page[]` | 유지 | 로그인 사용자 본인 글 목록 (인증 완료 후 repo.listPages로 로드) |
| `hydrated` | 의미 변경 | authReady && (비로그인 ‖ 목록 로드 완료) — 로딩 깜빡임 방지 |
| `saving: boolean` | 신규 | 자동 저장 진행 여부 — 문서 화면 "저장 중…/저장됨 ✓" 표시용 |
| `STORAGE_KEY`, seed 관련 | 삭제 | localStorage 영속·시드 제거 (FR-010, R6) |
