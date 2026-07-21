// Test doubles shared by the 003-supabase-page-storage suites.
// Policy (constitution I): fakes mirror the COMPLETE real data structures and
// the exact query chains production code uses — never partial shapes.
import type { Page, PageRow } from "@/lib/types";

// ---------------------------------------------------------------------------
// Rows / fixtures
// ---------------------------------------------------------------------------

export function makePageRow(overrides: Partial<PageRow> = {}): PageRow {
  return {
    id: "0a1b2c3d-0000-4000-8000-000000000001",
    created_at: "2026-07-16T03:00:00.000Z",
    title: "샘플 제목",
    content: "샘플 내용",
    user_id: "user-1",
    ...overrides,
  };
}

export const testUser = {
  id: "user-1",
  email: "user1@example.com",
  user_metadata: { full_name: "테스터" } as Record<string, unknown>,
};

export function samplePages(): Page[] {
  return [
    {
      id: "db-1",
      icon: "📄",
      title: "첫 글",
      content: "첫 내용",
      updatedAt: Date.parse("2026-07-16T03:00:00.000Z"),
    },
    {
      id: "db-2",
      icon: "📄",
      title: "둘째 글",
      content: "",
      updatedAt: Date.parse("2026-07-15T03:00:00.000Z"),
    },
  ];
}

// ---------------------------------------------------------------------------
// Fake Supabase page-table client (unit tests for lib/pageRepo.ts)
// Implements the exact chains the repo uses and records every call.
// ---------------------------------------------------------------------------

export interface FakeCall {
  op: string;
  args: unknown[];
}

export function makeFakePageDb(
  opts: {
    rows?: PageRow[];
    insertRow?: PageRow;
    error?: { message: string } | null;
  } = {},
) {
  const calls: FakeCall[] = [];
  const error = opts.error ?? null;
  return {
    calls,
    from(table: "page") {
      calls.push({ op: "from", args: [table] });
      return {
        select(columns: "*") {
          calls.push({ op: "select", args: [columns] });
          return {
            order(column: "created_at", o: { ascending: boolean }) {
              calls.push({ op: "order", args: [column, o] });
              return Promise.resolve(
                error
                  ? { data: null, error }
                  : { data: opts.rows ?? [], error: null },
              );
            },
          };
        },
        insert(values: { title: string; content: string; user_id: string }) {
          calls.push({ op: "insert", args: [values] });
          return {
            select(_columns: "*") {
              return {
                single() {
                  return Promise.resolve(
                    error
                      ? { data: null, error }
                      : { data: opts.insertRow ?? makePageRow(), error: null },
                  );
                },
              };
            },
          };
        },
        update(values: { title?: string; content?: string }) {
          calls.push({ op: "update", args: [values] });
          return {
            eq(column: "id", value: string) {
              calls.push({ op: "update.eq", args: [column, value] });
              return Promise.resolve({ data: null, error });
            },
          };
        },
        delete() {
          calls.push({ op: "delete", args: [] });
          return {
            eq(column: "id", value: string) {
              calls.push({ op: "delete.eq", args: [column, value] });
              return Promise.resolve({ data: null, error });
            },
          };
        },
      };
    },
  };
}

// ---------------------------------------------------------------------------
// Fake page repo (store / component tests) — in-memory, call-recording
// ---------------------------------------------------------------------------

export function makeFakePageRepo(initial: Page[] = []) {
  let pages = [...initial];
  const calls: FakeCall[] = [];
  let failOp: string | null = null;
  let updateGate: { promise: Promise<void>; resolve: () => void } | null = null;
  let createdSeq = 0;

  return {
    calls,
    /** Make the next calls of `op` reject until cleared with failOn(null). */
    failOn(op: string | null) {
      failOp = op;
    },
    /** Hold updatePage in-flight; returns a release function. */
    holdUpdates() {
      let resolve!: () => void;
      const promise = new Promise<void>((r) => {
        resolve = r;
      });
      updateGate = { promise, resolve };
      return () => {
        updateGate = null;
        resolve();
      };
    },
    async listPages(): Promise<Page[]> {
      calls.push({ op: "listPages", args: [] });
      if (failOp === "listPages") throw new Error("listPages failed");
      return [...pages];
    },
    async createPage(title: string, userId: string): Promise<Page> {
      calls.push({ op: "createPage", args: [title, userId] });
      if (failOp === "createPage") throw new Error("createPage failed");
      createdSeq += 1;
      const page: Page = {
        id: `db-new-${createdSeq}`,
        icon: "📄",
        title: title.trim() || "제목 없음",
        content: "",
        updatedAt: Date.parse("2026-07-16T05:00:00.000Z"),
      };
      pages = [page, ...pages];
      return page;
    },
    async updatePage(
      id: string,
      patch: { title?: string; content?: string },
    ): Promise<void> {
      calls.push({ op: "updatePage", args: [id, patch] });
      if (updateGate) await updateGate.promise;
      if (failOp === "updatePage") throw new Error("updatePage failed");
      pages = pages.map((p) => (p.id === id ? { ...p, ...patch } : p));
    },
    async deletePage(id: string): Promise<void> {
      calls.push({ op: "deletePage", args: [id] });
      if (failOp === "deletePage") throw new Error("deletePage failed");
      pages = pages.filter((p) => p.id !== id);
    },
  };
}

// ---------------------------------------------------------------------------
// Fake auth (mirrors the supabase.auth surface the store consumes)
// ---------------------------------------------------------------------------

export interface FakeSession {
  user: typeof testUser;
}

export function makeFakeAuth(initialSession: FakeSession | null) {
  let listener:
    | ((event: string, session: FakeSession | null) => void)
    | null = null;
  const calls: FakeCall[] = [];
  return {
    calls,
    async getSession() {
      calls.push({ op: "getSession", args: [] });
      return { data: { session: initialSession } };
    },
    onAuthStateChange(cb: (event: string, session: FakeSession | null) => void) {
      listener = cb;
      return {
        data: {
          subscription: {
            unsubscribe() {
              listener = null;
            },
          },
        },
      };
    },
    async signInWithOAuth(options: {
      provider: "google";
      options: { redirectTo: string };
    }) {
      calls.push({ op: "signInWithOAuth", args: [options] });
      return {};
    },
    async signOut() {
      calls.push({ op: "signOut", args: [] });
      return {};
    },
    /** Fire an auth state change as Supabase would. */
    emit(session: FakeSession | null) {
      listener?.(session ? "SIGNED_IN" : "SIGNED_OUT", session);
    },
  };
}

// ---------------------------------------------------------------------------
// Fake profile repo (nickname/introduction source — real one reads/writes
// public.profile)
// ---------------------------------------------------------------------------

export function makeFakeProfileRepo(
  name: string | null = "테스터",
  introduction: string | null = null,
  imagePath: string | null = null,
) {
  const calls: FakeCall[] = [];
  let uploadSeq = 0;
  return {
    calls,
    async loadOrCreateProfile(user: typeof testUser) {
      calls.push({ op: "loadOrCreateProfile", args: [user] });
      return { name, introduction, imagePath };
    },
    async saveProfile(
      userId: string,
      data: { name: string | null; introduction: string | null },
    ): Promise<boolean> {
      calls.push({ op: "saveProfile", args: [userId, data] });
      return true;
    },
    async saveProfileImage(
      userId: string,
      file: File,
      previousPath: string | null,
    ): Promise<string> {
      calls.push({ op: "saveProfileImage", args: [userId, file, previousPath] });
      uploadSeq += 1;
      return `uploaded-${uploadSeq}.png`;
    },
  };
}
