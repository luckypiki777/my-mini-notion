import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { StoreProvider } from "@/lib/store";
import {
  makeFakePageRepo,
  makeFakeAuth,
  makeFakeProfileRepo,
  testUser,
} from "@/lib/testing/fakes";
import WorkspaceLayout from "./layout";

// next/navigation is the framework boundary — mock only the router hooks.
const replaceMock = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: replaceMock, push: () => {} }),
  usePathname: () => "/",
}));

function renderLayout(auth: ReturnType<typeof makeFakeAuth>) {
  return render(
    <StoreProvider
      repo={makeFakePageRepo([])}
      auth={auth}
      profile={makeFakeProfileRepo()}
    >
      <WorkspaceLayout>
        <div data-testid="workspace-content">본문</div>
      </WorkspaceLayout>
    </StoreProvider>,
  );
}

beforeEach(() => {
  replaceMock.mockClear();
});

describe("WorkspaceLayout 인증 가드 (003-supabase-page-storage US4)", () => {
  it("로그아웃 상태면 본문 없이 로그인 화면으로 보낸다 (FR-008)", async () => {
    renderLayout(makeFakeAuth(null));
    await waitFor(() => expect(replaceMock).toHaveBeenCalledWith("/login"));
    expect(screen.queryByTestId("workspace-content")).not.toBeInTheDocument();
  });

  it("로그인 상태면 본문을 렌더한다", async () => {
    renderLayout(makeFakeAuth({ user: testUser }));
    expect(await screen.findByTestId("workspace-content")).toBeInTheDocument();
    expect(replaceMock).not.toHaveBeenCalledWith("/login");
  });
});
