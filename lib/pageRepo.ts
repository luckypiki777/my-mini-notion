import { supabase } from "./supabase";
import type { Page, PageRow } from "./types";

// public.page 접근은 전부 이 계층을 지난다. "본인 글만"은 클라이언트 필터가
// 아니라 DB의 RLS 정책(page_*_own)이 강제한다 — 여기서는 스코프 조건을 더하지
// 않는다 (spec FR-003/FR-006).

export interface PagePatch {
  title?: string;
  content?: string;
}

type DbResult<T> = PromiseLike<{
  data: T | null;
  error: { message: string } | null;
}>;

// 저장소가 실제로 사용하는 쿼리 체인만 구조적으로 요구한다. 실제 supabase
// 클라이언트가 이 타입을 만족하며, 테스트는 같은 체인을 구현한 가짜를 주입한다.
export interface PageDb {
  from(table: "page"): {
    select(columns: "*"): {
      order(
        column: "created_at",
        opts: { ascending: boolean },
      ): DbResult<PageRow[]>;
    };
    insert(values: { title: string; content: string; user_id: string }): {
      select(columns: "*"): { single(): DbResult<PageRow> };
    };
    update(values: PagePatch): {
      eq(column: "id", value: string): DbResult<unknown>;
    };
    delete(): {
      eq(column: "id", value: string): DbResult<unknown>;
    };
  };
}

const PAGE_ICON = "📄";

function toPage(row: PageRow): Page {
  return {
    id: row.id,
    icon: PAGE_ICON,
    title: row.title ?? "",
    content: row.content ?? "",
    updatedAt: Date.parse(row.created_at),
  };
}

export async function listPages(client: PageDb = supabase): Promise<Page[]> {
  const { data, error } = await client
    .from("page")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []).map(toPage);
}

export async function createPage(
  title: string,
  userId: string,
  client: PageDb = supabase,
): Promise<Page> {
  const { data, error } = await client
    .from("page")
    .insert({ title: title.trim() || "제목 없음", content: "", user_id: userId })
    .select("*")
    .single();
  if (error || !data) throw new Error(error?.message ?? "insert failed");
  return toPage(data);
}

export async function updatePage(
  id: string,
  patch: PagePatch,
  client: PageDb = supabase,
): Promise<void> {
  const { error } = await client.from("page").update(patch).eq("id", id);
  if (error) throw new Error(error.message);
}

export async function deletePage(
  id: string,
  client: PageDb = supabase,
): Promise<void> {
  const { error } = await client.from("page").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

// 스토어가 주입받는 형태 (테스트는 같은 모양의 인메모리 fake를 사용)
export interface PageRepo {
  listPages(): Promise<Page[]>;
  createPage(title: string, userId: string): Promise<Page>;
  updatePage(id: string, patch: PagePatch): Promise<void>;
  deletePage(id: string): Promise<void>;
}

export const pageRepo: PageRepo = {
  listPages: () => listPages(),
  createPage: (title, userId) => createPage(title, userId),
  updatePage: (id, patch) => updatePage(id, patch),
  deletePage: (id) => deletePage(id),
};
