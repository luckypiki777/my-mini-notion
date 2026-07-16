# Quickstart: 게시글 클라우드 저장 전환 — 검증 가이드

**Feature**: 003-supabase-page-storage

구현이 끝난 뒤 이 문서의 시나리오가 전부 통과해야 완료로 간주한다 (헌법 V — 증거 우선).

## 사전 준비

1. **환경 변수**: `.env.local`에 `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`가 있어야 한다.
   (훅 정책상 에이전트는 .env 파일을 읽고 쓸 수 없음 — 워크트리에 없다면 사용자가 직접 복사)
2. **RLS 정책 적용**: [contracts/rls-policies.sql](./contracts/rls-policies.sql)의 정책 4개를 Supabase에 적용
   (MCP `apply_migration` 또는 SQL Editor). 적용 확인:
   ```sql
   select policyname, cmd from pg_policies where tablename = 'page' order by policyname;
   -- 기대: page_delete_own(DELETE) · page_insert_own(INSERT) · page_select_own(SELECT) · page_update_own(UPDATE)
   ```
3. **구조 불변 확인** (FR-007):
   ```sql
   select column_name, data_type from information_schema.columns
   where table_schema = 'public' and table_name = 'page' order by ordinal_position;
   -- 기대: id, created_at, title, content, user_id — 정확히 5개, 추가·변경 없음
   ```
4. 구글 계정 2개 준비 (계정 A, 계정 B — 교차 검증용).

## 자동 검증 (완료 게이트)

```bash
npm test        # 전부 green, 경고 없는 출력 (신규: pageRepo·store·화면 테스트 포함)
npm run lint    # 무경고
npm run build   # 성공
```

## 수동 E2E 시나리오 (`npm run dev`)

### S1. 등록 + 영구 저장 (US1 / SC-001)

1. 계정 A로 로그인 → 홈에서 `/page 첫 글` 입력 후 만들기 → 편집 화면 이동, 내용 입력.
2. 입력을 멈추면 "저장 중…" → "저장됨 ✓" 전환 확인 (자동 저장, 저장 버튼 없음).
3. 새로고침 → 글·내용 유지. 브라우저 데이터 삭제(localStorage 비우기) 후 재로그인 → 글 유지.
4. 다른 브라우저(또는 시크릿 창)에서 계정 A 로그인 → 같은 글 보임.
5. Supabase에서 확인: `select title, user_id from page;` → A의 uid로 저장됨.

### S2. 자신의 글만 조회 (US2 / SC-002)

1. 계정 B로 로그인 → 사이드바·홈 목록에 A의 글이 **없어야** 함 (빈 상태 안내 표시).
2. A의 글 URL(`/doc/<A의 글 id>`)을 B 세션에서 직접 열기 → 내용 노출 없이 "없는 글" 처리(홈으로 복귀).

### S3. 자신의 글만 삭제 (US3 / SC-003)

1. 계정 A: 글 열기 → 🗑 삭제 → 확인 다이얼로그에서 취소 → 글 유지. 다시 삭제 → 확인 → 목록에서 사라짐,
   새로고침 후에도 없음.
2. 계정 B(브라우저 콘솔에서 supabase-js로 A의 글 id 삭제 시도 — RLS 우회 검증):
   ```js
   // B 세션의 콘솔에서: 0행 영향으로 끝나야 하고 A의 글은 보존되어야 한다
   await window.__supabaseTest?.from("page").delete().eq("id", "<A의 글 id>");
   ```
   (전역 노출이 없으므로 실제로는 SQL로 확인해도 됨: A 글이 여전히 존재하는지 `select count(*)`.)

### S4. 로그아웃 안내 + 빈 상태 (US4 / SC-005)

1. 로그아웃 상태로 `/` 접근 → `/login`으로 이동됨 (기존 가드 유지).
2. 글이 0개인 계정으로 로그인 → 데모 글 없이 빈 상태 안내("아직 글이 없어요") 표시.

### S5. 실패 알림 (FR-009, Edge)

1. 개발자도구 Network를 Offline으로 전환 → 내용 수정 → 실패 토스트 표시 확인.
2. Online 복귀 → 이어서 수정 → "저장됨 ✓" 복귀.

## 성능 확인 (SC-004)

정상 네트워크에서 등록·수정·삭제 각각 실행 → 결과가 3초 이내 화면 반영되는지 확인
(디바운스 800ms + 요청 왕복 포함).
