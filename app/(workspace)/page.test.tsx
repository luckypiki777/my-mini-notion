import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StoreProvider } from "@/lib/store";
import {
  makeFakePageRepo,
  makeFakeAuth,
  makeFakeProfileRepo,
  samplePages,
  testUser,
} from "@/lib/testing/fakes";
import HomePage from "./page";

// next/navigation is the framework boundary — mock only the router.
const push = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, replace: () => {} }),
}));

function renderHome({
  repo = makeFakePageRepo(samplePages()),
  auth = makeFakeAuth({ user: testUser }),
} = {}) {
  const utils = render(
    <StoreProvider repo={repo} auth={auth} profile={makeFakeProfileRepo()}>
      <HomePage />
    </StoreProvider>,
  );
  return { repo, auth, ...utils };
}

const SLASH_PLACEHOLDER = "/page 를 입력해 새 글을 만들어 보세요…";

beforeEach(() => {
  push.mockClear();
});

describe("HomePage 새 글 만들기 (003-supabase-page-storage US1)", () => {
  it("생성 성공 시 계정 저장소가 준 id로 이동한다", async () => {
    const user = userEvent.setup();
    const { repo } = renderHome();
    const input = await screen.findByPlaceholderText(SLASH_PLACEHOLDER);
    await user.type(input, "/page 회고{Enter}");
    await waitFor(() => expect(push).toHaveBeenCalledWith("/doc/db-new-1"));
    expect(repo.calls).toContainEqual({
      op: "createPage",
      args: [" 회고", testUser.id],
    });
  });

  it("생성 실패 시 이동하지 않는다", async () => {
    const user = userEvent.setup();
    const repo = makeFakePageRepo(samplePages());
    repo.failOn("createPage");
    renderHome({ repo });
    const input = await screen.findByPlaceholderText(SLASH_PLACEHOLDER);
    await user.type(input, "/page 회고{Enter}");
    await waitFor(() =>
      expect(repo.calls).toContainEqual({
        op: "createPage",
        args: [" 회고", testUser.id],
      }),
    );
    expect(push).not.toHaveBeenCalled();
  });
});

describe("HomePage 빈 상태 (003-supabase-page-storage US4)", () => {
  it("글이 0개면 데모 글 없이 빈 상태 안내를 보여준다", async () => {
    renderHome({ repo: makeFakePageRepo([]) });
    expect(await screen.findByText("아직 글이 없어요")).toBeInTheDocument();
    expect(screen.queryByText("회의 노트")).not.toBeInTheDocument();
  });
});
