import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import type { Page } from "@/lib/types";
import { StoreProvider } from "@/lib/store";
import {
  makeFakePageRepo,
  makeFakeAuth,
  makeFakeProfileRepo,
  testUser,
} from "@/lib/testing/fakes";
import { Sidebar } from "./Sidebar";

// next/navigation is the framework boundary — mock only the router hooks.
// The store, component, and DOM are all real (per the TDD mocking policy).
const push = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, replace: () => {} }),
  usePathname: () => "/",
}));

/** 003-sidebar-toggle 시나리오용 고정 글 목록 (fake repo에 시드). */
function seedPages(): Page[] {
  return [
    {
      id: "db-seed-1",
      icon: "📄",
      title: "회의 노트",
      content: "회의 내용",
      updatedAt: Date.parse("2026-07-16T03:00:00.000Z"),
    },
    {
      id: "db-seed-2",
      icon: "📄",
      title: "이번 주 할 일",
      content: "",
      updatedAt: Date.parse("2026-07-15T03:00:00.000Z"),
    },
  ];
}

function renderSidebar(repo = makeFakePageRepo([])) {
  const auth = makeFakeAuth({ user: testUser });
  const profile = makeFakeProfileRepo();
  const wrap = (children: ReactNode) => (
    <StoreProvider repo={repo} auth={auth} profile={profile}>
      {children}
    </StoreProvider>
  );
  const utils = render(wrap(<Sidebar />));
  return {
    repo,
    // 같은 fake들을 유지한 채 StoreProvider 아래 내용만 갈아끼운다.
    rerender: (children: ReactNode) => utils.rerender(wrap(children)),
  };
}

/** Wait for the store to hydrate (seed pages appear in the list). */
function findSeedPage() {
  return screen.findByText("회의 노트");
}

const collapseButton = () =>
  screen.getByRole("button", { name: "사이드바 접기" });
const expandButton = () =>
  screen.getByRole("button", { name: "사이드바 펼치기" });

beforeEach(() => {
  push.mockClear();
  localStorage.clear();
});

describe("Sidebar 새 페이지 (003-supabase-page-storage US1)", () => {
  it("생성 성공 시 계정 저장소가 준 id로 이동한다", async () => {
    const user = userEvent.setup();
    const { repo } = renderSidebar();
    await user.click(screen.getByText("＋ 새 페이지"));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/doc/db-new-1"));
    expect(repo.calls).toContainEqual({
      op: "createPage",
      args: ["", testUser.id],
    });
  });

  it("생성 실패 시 이동하지 않는다", async () => {
    const user = userEvent.setup();
    const repo = makeFakePageRepo([]);
    repo.failOn("createPage");
    renderSidebar(repo);
    await user.click(screen.getByText("＋ 새 페이지"));
    await waitFor(() =>
      expect(repo.calls).toContainEqual({
        op: "createPage",
        args: ["", testUser.id],
      }),
    );
    expect(push).not.toHaveBeenCalled();
  });
});

describe("Sidebar 다크모드 토글 (003-dark-mode US1)", () => {
  beforeEach(() => {
    delete document.documentElement.dataset.theme;
  });

  it("renders the theme toggle button", () => {
    renderSidebar();
    expect(
      screen.getByRole("button", { name: "다크모드로 전환" }),
    ).toBeInTheDocument();
  });
});

// US3 note: the keyboard/a11y tests passed on their first run (2026-07-16) —
// the toggles were built as native <button aria-label=...> in US1, whose tests
// already query by role+name. They are kept as regression guards for the a11y
// contract (contracts/ui-contract.md C6/C7).
describe("Sidebar 키보드·보조기술 접근성 (003-sidebar-toggle US3)", () => {
  /** Tab으로 대상 버튼까지 포커스를 옮긴다 (DOM 순서 변화에 견고하도록 한정 루프). */
  async function tabTo(
    user: ReturnType<typeof userEvent.setup>,
    el: HTMLElement,
  ) {
    for (let i = 0; i < 10 && document.activeElement !== el; i++) {
      await user.tab();
    }
    expect(el).toHaveFocus();
  }

  it("키보드 Tab + Enter로 사이드바를 접을 수 있다", async () => {
    const user = userEvent.setup();
    renderSidebar(makeFakePageRepo(seedPages()));
    await findSeedPage();

    await tabTo(user, collapseButton());
    await user.keyboard("{Enter}");

    expect(expandButton()).toBeInTheDocument();
    expect(screen.queryByPlaceholderText("검색")).not.toBeInTheDocument();
  });

  it("키보드 Tab + Space로 사이드바를 펼칠 수 있다", async () => {
    const user = userEvent.setup();
    renderSidebar(makeFakePageRepo(seedPages()));
    await findSeedPage();

    await user.click(collapseButton());
    await tabTo(user, expandButton());
    await user.keyboard(" ");

    expect(collapseButton()).toBeInTheDocument();
    expect(screen.getByPlaceholderText("검색")).toBeInTheDocument();
  });

  it("토글 버튼은 수행할 동작을 설명하는 접근 가능한 이름을 가진다", async () => {
    const user = userEvent.setup();
    renderSidebar(makeFakePageRepo(seedPages()));
    await findSeedPage();

    // 펼친 상태: "사이드바 접기"만 존재
    expect(
      screen.getByRole("button", { name: "사이드바 접기" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "사이드바 펼치기" }),
    ).not.toBeInTheDocument();

    // 접힌 상태: "사이드바 펼치기"만 존재
    await user.click(collapseButton());
    expect(
      screen.getByRole("button", { name: "사이드바 펼치기" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "사이드바 접기" }),
    ).not.toBeInTheDocument();
  });
});

describe("Sidebar 접힘 상태 유지 (003-sidebar-toggle US2)", () => {
  it("접힌 상태는 Sidebar가 언마운트됐다 재마운트되어도 유지된다", async () => {
    const user = userEvent.setup();
    const { rerender } = renderSidebar(makeFakePageRepo(seedPages()));
    await findSeedPage();

    await user.click(collapseButton());

    // 라우트 이동 재현: 같은 StoreProvider 아래에서 Sidebar만 내렸다 다시 올린다.
    rerender(<div />);
    rerender(<Sidebar />);

    expect(expandButton()).toBeInTheDocument();
    expect(screen.queryByPlaceholderText("검색")).not.toBeInTheDocument();
  });

  it("펼친 상태도 재마운트 후 그대로 유지된다", async () => {
    const user = userEvent.setup();
    const { rerender } = renderSidebar(makeFakePageRepo(seedPages()));
    await findSeedPage();

    await user.click(collapseButton());
    await user.click(expandButton());

    rerender(<div />);
    rerender(<Sidebar />);

    expect(collapseButton()).toBeInTheDocument();
    expect(screen.getByPlaceholderText("검색")).toBeInTheDocument();
  });

  it("접힘 상태는 localStorage에 저장되지 않는다 (비영속)", async () => {
    const user = userEvent.setup();
    renderSidebar(makeFakePageRepo(seedPages()));
    await findSeedPage();

    await user.click(collapseButton());

    // 계정 저장 전환(003-supabase-page-storage) 이후 스토어는 글을 localStorage에
    // 쓰지 않는다. 접힘 상태 역시 어떤 키로도 저장되지 않아야 한다.
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i) as string;
      expect(key).not.toMatch(/sidebar/i);
      expect(localStorage.getItem(key) ?? "").not.toMatch(/sidebar/i);
    }
  });
});

describe("Sidebar 접기/펼치기 토글 (003-sidebar-toggle US1)", () => {
  it("접기 버튼을 클릭하면 사이드바 내용이 숨겨지고 펼치기 버튼만 남는다", async () => {
    const user = userEvent.setup();
    renderSidebar(makeFakePageRepo(seedPages()));
    await findSeedPage();

    await user.click(collapseButton());

    expect(screen.queryByPlaceholderText("검색")).not.toBeInTheDocument();
    expect(screen.queryByText("＋ 새 페이지")).not.toBeInTheDocument();
    expect(screen.queryByText("회의 노트")).not.toBeInTheDocument();
    expect(screen.queryByText("마이페이지")).not.toBeInTheDocument();
    expect(expandButton()).toBeInTheDocument();
  });

  it("접힌 상태에서 펼치기 버튼을 클릭하면 사이드바가 복원된다", async () => {
    const user = userEvent.setup();
    renderSidebar(makeFakePageRepo(seedPages()));
    await findSeedPage();

    await user.click(collapseButton());
    await user.click(expandButton());

    expect(screen.getByPlaceholderText("검색")).toBeInTheDocument();
    expect(screen.getByText("＋ 새 페이지")).toBeInTheDocument();
    expect(screen.getByText("회의 노트")).toBeInTheDocument();
    expect(collapseButton()).toBeInTheDocument();
  });

  it("검색어를 입력한 채 접었다 펼치면 검색어와 필터된 목록이 보존된다", async () => {
    const user = userEvent.setup();
    renderSidebar(makeFakePageRepo(seedPages()));
    await findSeedPage();

    const search = screen.getByPlaceholderText("검색");
    await user.type(search, "회의");
    expect(screen.queryByText("이번 주 할 일")).not.toBeInTheDocument();

    await user.click(collapseButton());
    await user.click(expandButton());

    expect(screen.getByPlaceholderText("검색")).toHaveValue("회의");
    expect(screen.getByText("회의 노트")).toBeInTheDocument();
    expect(screen.queryByText("이번 주 할 일")).not.toBeInTheDocument();
  });

  it("토글을 3회 연속 클릭하면 정확히 교대하여 접힌 상태로 끝난다", async () => {
    const user = userEvent.setup();
    renderSidebar(makeFakePageRepo(seedPages()));
    await findSeedPage();

    await user.click(collapseButton()); // 1: 접힘
    await user.click(expandButton()); // 2: 펼침
    await user.click(collapseButton()); // 3: 접힘

    expect(screen.queryByPlaceholderText("검색")).not.toBeInTheDocument();
    expect(expandButton()).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "사이드바 접기" }),
    ).not.toBeInTheDocument();
  });
});
