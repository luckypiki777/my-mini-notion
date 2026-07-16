import { describe, it, expect } from "vitest";
import { listPages, createPage, updatePage, deletePage } from "@/lib/pageRepo";
import { makeFakePageDb, makePageRow } from "@/lib/testing/fakes";

describe("pageRepo.listPages", () => {
  it("page 테이블을 created_at 내림차순으로 조회한다", async () => {
    const db = makeFakePageDb({ rows: [] });
    await listPages(db);
    expect(db.calls).toContainEqual({ op: "from", args: ["page"] });
    expect(db.calls).toContainEqual({
      op: "order",
      args: ["created_at", { ascending: false }],
    });
  });

  it("행을 UI Page로 매핑한다 — icon 고정, null 정규화, created_at 파싱", async () => {
    const row = makePageRow({ title: null, content: null });
    const db = makeFakePageDb({ rows: [row] });
    const pages = await listPages(db);
    expect(pages).toEqual([
      {
        id: row.id,
        icon: "📄",
        title: "",
        content: "",
        updatedAt: Date.parse(row.created_at),
      },
    ]);
  });

  it("조회 오류 시 예외를 던진다", async () => {
    const db = makeFakePageDb({ error: { message: "list boom" } });
    await expect(listPages(db)).rejects.toThrow("list boom");
  });
});

describe("pageRepo.createPage", () => {
  it("빈 제목은 '제목 없음'으로, user_id를 포함해 insert한다", async () => {
    const row = makePageRow({ title: "제목 없음", content: "" });
    const db = makeFakePageDb({ insertRow: row });
    const page = await createPage("   ", "user-1", db);
    expect(db.calls).toContainEqual({
      op: "insert",
      args: [{ title: "제목 없음", content: "", user_id: "user-1" }],
    });
    expect(page).toEqual({
      id: row.id,
      icon: "📄",
      title: "제목 없음",
      content: "",
      updatedAt: Date.parse(row.created_at),
    });
  });

  it("제목의 앞뒤 공백을 제거해 insert한다", async () => {
    const db = makeFakePageDb({ insertRow: makePageRow({ title: "주간 회고" }) });
    await createPage("  주간 회고  ", "user-1", db);
    expect(db.calls).toContainEqual({
      op: "insert",
      args: [{ title: "주간 회고", content: "", user_id: "user-1" }],
    });
  });

  it("insert 오류 시 예외를 던진다", async () => {
    const db = makeFakePageDb({ error: { message: "insert boom" } });
    await expect(createPage("제목", "user-1", db)).rejects.toThrow("insert boom");
  });
});

describe("pageRepo.updatePage", () => {
  it("전달한 patch만 담아 대상 id 행을 update한다", async () => {
    const db = makeFakePageDb();
    await updatePage("page-9", { content: "새 내용" }, db);
    expect(db.calls).toContainEqual({ op: "update", args: [{ content: "새 내용" }] });
    expect(db.calls).toContainEqual({ op: "update.eq", args: ["id", "page-9"] });
  });

  it("update 오류 시 예외를 던진다", async () => {
    const db = makeFakePageDb({ error: { message: "update boom" } });
    await expect(updatePage("page-9", { title: "t" }, db)).rejects.toThrow(
      "update boom",
    );
  });
});

describe("pageRepo.deletePage", () => {
  it("대상 id 행을 delete한다", async () => {
    const db = makeFakePageDb();
    await deletePage("page-9", db);
    expect(db.calls).toContainEqual({ op: "delete", args: [] });
    expect(db.calls).toContainEqual({ op: "delete.eq", args: ["id", "page-9"] });
  });

  it("delete 오류 시 예외를 던진다", async () => {
    const db = makeFakePageDb({ error: { message: "delete boom" } });
    await expect(deletePage("page-9", db)).rejects.toThrow("delete boom");
  });
});
