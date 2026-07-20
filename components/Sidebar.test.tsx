import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StoreProvider } from "@/lib/store";
import {
  makeFakePageRepo,
  makeFakeAuth,
  makeFakeProfileRepo,
  testUser,
} from "@/lib/testing/fakes";
import { Sidebar } from "./Sidebar";

// next/navigation is the framework boundary — mock only the router hooks.
const push = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, replace: () => {} }),
  usePathname: () => "/",
}));

function renderSidebar(repo = makeFakePageRepo([])) {
  render(
    <StoreProvider
      repo={repo}
      auth={makeFakeAuth({ user: testUser })}
      profile={makeFakeProfileRepo()}
    >
      <Sidebar />
    </StoreProvider>,
  );
  return repo;
}

beforeEach(() => {
  push.mockClear();
});

describe("Sidebar 새 페이지 (003-supabase-page-storage US1)", () => {
  it("생성 성공 시 계정 저장소가 준 id로 이동한다", async () => {
    const user = userEvent.setup();
    const repo = renderSidebar();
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
    localStorage.clear();
    delete document.documentElement.dataset.theme;
  });

  it("renders the theme toggle button", () => {
    renderSidebar();
    expect(
      screen.getByRole("button", { name: "다크모드로 전환" }),
    ).toBeInTheDocument();
  });
});
