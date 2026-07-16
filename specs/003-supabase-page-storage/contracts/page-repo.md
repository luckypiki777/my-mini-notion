# Contract: 글 데이터 접근 계층 (lib/pageRepo.ts)

**Feature**: 003-supabase-page-storage

이 앱은 외부에 노출하는 API가 없다. 유일한 인터페이스 계약은 (1) DB 접근 규칙
([rls-policies.sql](./rls-policies.sql))과 (2) 화면·스토어가 의존하는 데이터 접근 계층의 시그니처다.
타입 정의는 [data-model.md](../data-model.md)를 따른다.

## 설계 원칙

- 모든 함수는 Supabase 클라이언트를 마지막 매개변수로 받되 기본값은 실제 `supabase`
  (`lib/supabase.ts`) — 테스트에서 가짜 클라이언트를 주입하기 위한 DI 지점 (research R5).
- Row→Page 매핑(data-model.md 매핑 규칙)은 이 계층에서만 수행한다. 화면·스토어는 `Page`만 다룬다.
- 오류는 삼키지 않고 throw(또는 reject)로 전파한다 — 토스트 알림은 스토어 책임 (FR-009).

## 함수 계약

### `listPages(client?): Promise<Page[]>`

- `page` 테이블에서 현재 세션 사용자의 글 전체를 `created_at` 내림차순으로 반환.
- 명시적 user_id 필터는 두지 않는다 — RLS `page_select_own`이 스코프를 보장 (FR-003, FR-006).
- 0행이면 빈 배열 (빈 상태 UI 트리거).
- Supabase 오류 시 throw.

### `createPage(title, userId, client?): Promise<Page>`

- `insert({ title: title.trim() || "제목 없음", content: "", user_id: userId }).select().single()`
  → 생성된 행을 `Page`로 매핑해 반환 (id·created_at은 DB가 생성).
- `userId`는 현재 세션 uid — RLS `page_insert_own`의 `with check`와 일치해야 성공 (FR-001).
- 비로그인(세션 없음) 상태에서는 호출하지 않는 것이 호출부 계약; 호출되더라도 RLS가 거부 → throw.

### `updatePage(id, patch, client?): Promise<void>`

- `patch: { title?: string; content?: string }`만 허용 — `user_id`/`created_at`/`id` 변경 금지.
- `update(patch).eq("id", id)`. 타인 글 id면 RLS `page_update_own`에 의해 0행 영향(무해) (FR-004).
- Supabase 오류 시 throw (스토어가 "저장 실패" 토스트).

### `deletePage(id, client?): Promise<void>`

- `delete().eq("id", id)`. 타인 글 id면 RLS `page_delete_own`에 의해 0행 영향 — 타인 글은 보존 (FR-005).
- Supabase 오류 시 throw (스토어가 "삭제 실패" 토스트).

## 스토어 계약 변화 (lib/store.tsx — 화면이 의존하는 부분)

| 멤버 | 변화 | 비고 |
|------|------|------|
| `createPage` | `(title?) => string` → `(title?) => Promise<string \| null>` | 성공 시 새 id, 실패 시 null + 토스트. 호출부(홈·사이드바)는 await 후 라우팅 |
| `updatePage` | 시그니처 유지 `(id, patch) => void` | 내부가 낙관적 갱신 + 디바운스 저장으로 바뀜 |
| `deletePage` | 시그니처 유지, 내부 async | 성공 시 목록 제거 + 토스트, 실패 시 보존 + 실패 토스트 |
| `saving` | 신규 `boolean` | 문서 화면 저장 인디케이터용 |
| `pages`, `hydrated`, auth/profile 멤버 | 유지 | `hydrated`는 "목록 로드 완료" 의미 포함으로 재정의 |

## 테스트 계약 (검증해야 할 행동)

- listPages: 완전한 행 구조 배열 → Page[] 매핑(null 정규화, icon 고정, updatedAt 파싱), 정렬 파라미터
  (`order("created_at", { ascending: false })`) 사용, 오류 전파.
- createPage: 빈 제목 → "제목 없음", user_id 포함 insert, 반환 행 매핑.
- updatePage/deletePage: 대상 id 조건, patch 필드 제한, 오류 전파.
- 스토어(fake repo 주입): 로그인 후 목록 로드, 생성 성공 시 목록 선두 추가, 편집 시 즉시 로컬 반영 +
  디바운스 후 repo 호출 1회(fake timers), 저장/삭제 실패 시 토스트 + 상태 보존, 로그아웃 시 목록 비움.
