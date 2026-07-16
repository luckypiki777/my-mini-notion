import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StoreProvider } from "@/lib/store";
import { Sidebar } from "./Sidebar";

// The sidebar reads routing state via next/navigation. Mock only that framework
// boundary; the store, component, and DOM are all real (per the TDD mocking policy).
//
// US3 note: the keyboard/a11y tests passed on their first run (2026-07-16) —
// the toggles were built as native <button aria-label=...> in US1, whose tests
// already query by role+name. They are kept as regression guards for the a11y
// contract (contracts/ui-contract.md C6/C7).
vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({ replace: () => {}, push: () => {} }),
}));

function renderSidebar() {
  return render(
    <StoreProvider>
      <Sidebar />
    </StoreProvider>,
  );
}

/** Wait for the store to hydrate (seed pages appear in the list). */
function findSeedPage() {
  return screen.findByText("회의 노트");
}

const collapseButton = () =>
  screen.getByRole("button", { name: "사이드바 접기" });
const expandButton = () =>
  screen.getByRole("button", { name: "사이드바 펼치기" });

describe("Sidebar 키보드·보조기술 접근성 (US3)", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  /** Tab으로 대상 버튼까지 포커스를 옮긴다 (DOM 순서 변화에 견고하도록 한정 루프). */
  async function tabTo(user: ReturnType<typeof userEvent.setup>, el: HTMLElement) {
    for (let i = 0; i < 10 && document.activeElement !== el; i++) {
      await user.tab();
    }
    expect(el).toHaveFocus();
  }

  it("키보드 Tab + Enter로 사이드바를 접을 수 있다", async () => {
    const user = userEvent.setup();
    renderSidebar();
    await findSeedPage();

    await tabTo(user, collapseButton());
    await user.keyboard("{Enter}");

    expect(expandButton()).toBeInTheDocument();
    expect(screen.queryByPlaceholderText("검색")).not.toBeInTheDocument();
  });

  it("키보드 Tab + Space로 사이드바를 펼칠 수 있다", async () => {
    const user = userEvent.setup();
    renderSidebar();
    await findSeedPage();

    await user.click(collapseButton());
    await tabTo(user, expandButton());
    await user.keyboard(" ");

    expect(collapseButton()).toBeInTheDocument();
    expect(screen.getByPlaceholderText("검색")).toBeInTheDocument();
  });

  it("토글 버튼은 수행할 동작을 설명하는 접근 가능한 이름을 가진다", async () => {
    const user = userEvent.setup();
    renderSidebar();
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

describe("Sidebar 접힘 상태 유지 (US2)", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("접힌 상태는 Sidebar가 언마운트됐다 재마운트되어도 유지된다", async () => {
    const user = userEvent.setup();
    const { rerender } = renderSidebar();
    await findSeedPage();

    await user.click(collapseButton());

    // 라우트 이동 재현: 같은 StoreProvider 아래에서 Sidebar만 내렸다 다시 올린다.
    rerender(
      <StoreProvider>
        <div />
      </StoreProvider>,
    );
    rerender(
      <StoreProvider>
        <Sidebar />
      </StoreProvider>,
    );

    expect(expandButton()).toBeInTheDocument();
    expect(screen.queryByPlaceholderText("검색")).not.toBeInTheDocument();
  });

  it("펼친 상태도 재마운트 후 그대로 유지된다", async () => {
    const user = userEvent.setup();
    const { rerender } = renderSidebar();
    await findSeedPage();

    await user.click(collapseButton());
    await user.click(expandButton());

    rerender(
      <StoreProvider>
        <div />
      </StoreProvider>,
    );
    rerender(
      <StoreProvider>
        <Sidebar />
      </StoreProvider>,
    );

    expect(collapseButton()).toBeInTheDocument();
    expect(screen.getByPlaceholderText("검색")).toBeInTheDocument();
  });

  it("접힘 상태는 localStorage에 저장되지 않는다 (비영속)", async () => {
    const user = userEvent.setup();
    renderSidebar();
    await findSeedPage();

    await user.click(collapseButton());

    const raw = localStorage.getItem("mininotion.v2");
    expect(raw).not.toBeNull();
    const persisted = JSON.parse(raw as string) as Record<string, unknown>;
    expect(persisted).not.toHaveProperty("sidebarCollapsed");
    expect(raw).not.toMatch(/sidebar/i);
  });
});

describe("Sidebar 접기/펼치기 토글 (US1)", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("접기 버튼을 클릭하면 사이드바 내용이 숨겨지고 펼치기 버튼만 남는다", async () => {
    const user = userEvent.setup();
    renderSidebar();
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
    renderSidebar();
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
    renderSidebar();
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
    renderSidebar();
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
