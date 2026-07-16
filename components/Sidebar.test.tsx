import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StoreProvider } from "@/lib/store";
import { Sidebar } from "./Sidebar";

// The sidebar reads routing state via next/navigation. Mock only that framework
// boundary; the store, component, and DOM are all real (per the TDD mocking policy).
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
