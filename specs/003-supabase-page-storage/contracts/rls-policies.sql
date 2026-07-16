-- RLS policies for public.page — own-only access (feature 003-supabase-page-storage)
--
-- 반드시 지킬 것: 이 파일은 CREATE POLICY만 포함한다. public.page의 구조
-- (컬럼·타입·기본값·제약)를 바꾸는 ALTER TABLE은 금지다 (spec FR-007).
-- RLS는 이미 enabled 상태이며 정책이 0개(deny-all)라 아래 4개를 추가해야
-- 로그인 사용자가 자기 글에만 접근할 수 있게 된다.
-- 명명·형식은 기존 profile_*_own 정책과 동일한 규칙을 따른다.

create policy "page_select_own"
  on public.page for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "page_insert_own"
  on public.page for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "page_update_own"
  on public.page for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "page_delete_own"
  on public.page for delete
  to authenticated
  using ((select auth.uid()) = user_id);
