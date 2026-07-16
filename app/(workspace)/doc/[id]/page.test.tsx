import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StoreProvider } from "@/lib/store";
import type { Page } from "@/lib/types";
import {
  makeFakePageRepo,
  makeFakeAuth,
  makeFakeProfileRepo,
  testUser,
} from "@/lib/testing/fakes";
import DocPage from "./page";

// The doc page reads route params via next/navigation. Mock only that framework
// boundary; the store, component, and DOM are all real (per the TDD mocking policy).
const params: { id: string } = { id: "p1" };
vi.mock("next/navigation", () => ({
  useParams: () => params,
  useRouter: () => ({ replace: () => {}, push: () => {} }),
}));

// 계정 저장 전환(003) 이후 글은 주입된 repo에서 온다 — localStorage 시딩 대신
// fake repo/auth/profile을 주입한다. 검증 대상 행동(카운터·커버)은 그대로다.
function docPages(): Page[] {
  return [
    { id: "p1", icon: "📄", title: "A", content: "hello", updatedAt: 0 },
    { id: "p2", icon: "📄", title: "B", content: "안녕", updatedAt: 0 },
  ];
}

function makeDocHarness(pages: Page[] = docPages()) {
  return {
    repo: makeFakePageRepo(pages),
    auth: makeFakeAuth({ user: testUser }),
    profile: makeFakeProfileRepo(),
  };
}

function renderDocPage(harness = makeDocHarness()) {
  const utils = render(
    <StoreProvider repo={harness.repo} auth={harness.auth} profile={harness.profile}>
      <DocPage />
    </StoreProvider>,
  );
  return { ...utils, harness };
}

/** Find the 내용 (content) textarea, waiting for the store to hydrate. */
function findContentArea() {
  return screen.findByPlaceholderText("내용을 입력하세요…");
}

describe("DocPage character counter (US1)", () => {
  beforeEach(() => {
    params.id = "p1";
    localStorage.clear();
  });

  it("shows 0자 when the 내용 field is empty", async () => {
    const user = userEvent.setup();
    renderDocPage();
    const area = await findContentArea();
    await user.clear(area);
    expect(screen.getByText("0자")).toBeInTheDocument();
  });

  it("counts characters as the user types", async () => {
    const user = userEvent.setup();
    renderDocPage();
    const area = await findContentArea();
    await user.clear(area);
    await user.type(area, "안녕하세요");
    expect(screen.getByText("5자")).toBeInTheDocument();
  });

  it("decreases the count as characters are deleted", async () => {
    const user = userEvent.setup();
    renderDocPage();
    const area = await findContentArea();
    await user.clear(area);
    await user.type(area, "hello");
    expect(screen.getByText("5자")).toBeInTheDocument();
    await user.type(area, "{Backspace}{Backspace}");
    expect(screen.getByText("3자")).toBeInTheDocument();
  });
});

describe("DocPage character counter accuracy (US2)", () => {
  beforeEach(() => {
    params.id = "p1";
    localStorage.clear();
  });

  it("shows 100자 after pasting a 100-character string", async () => {
    const user = userEvent.setup();
    renderDocPage();
    const area = await findContentArea();
    await user.clear(area);
    await user.paste("a".repeat(100));
    expect(screen.getByText("100자")).toBeInTheDocument();
  });

  it("shows 0자 after clearing all content", async () => {
    const user = userEvent.setup();
    renderDocPage();
    const area = await findContentArea();
    await user.clear(area); // select-all + delete
    expect(screen.getByText("0자")).toBeInTheDocument();
  });

  it("shows the current count immediately when a saved doc is opened", async () => {
    renderDocPage(); // 기본 하네스: p1의 저장된 내용은 "hello"
    await findContentArea();
    expect(screen.getByText("5자")).toBeInTheDocument();
  });

  it("updates to the new document's count when switching docs (no stale value)", async () => {
    const harness = makeDocHarness();
    const { rerender } = renderDocPage(harness);
    await findContentArea();
    expect(screen.getByText("5자")).toBeInTheDocument();

    params.id = "p2";
    rerender(
      <StoreProvider
        repo={harness.repo}
        auth={harness.auth}
        profile={harness.profile}
      >
        <DocPage />
      </StoreProvider>,
    );
    await findContentArea();
    expect(screen.getByText("2자")).toBeInTheDocument();
    expect(screen.queryByText("5자")).not.toBeInTheDocument();
  });
});

describe("DocPage character counter placement (US3)", () => {
  beforeEach(() => {
    params.id = "p1";
    localStorage.clear();
  });

  // Walk ancestors looking for an inline overflow:auto/scroll container.
  function hasScrollableAncestor(el: HTMLElement | null): boolean {
    let node = el?.parentElement ?? null;
    while (node) {
      const overflow = node.style.overflow;
      if (overflow === "auto" || overflow === "scroll") return true;
      node = node.parentElement;
    }
    return false;
  }

  it("renders the counter outside the scrollable editor region so it stays visible on scroll", async () => {
    renderDocPage();
    await findContentArea();
    const counter = screen.getByText(/^\d+자$/);
    expect(hasScrollableAncestor(counter)).toBe(false);
  });
});

describe("DocPage cover image (US1)", () => {
  beforeEach(() => {
    params.id = "p1";
    localStorage.clear();
  });

  it("renders the cover banner above the title input", async () => {
    const { container } = renderDocPage();
    await findContentArea();
    const cover = container.querySelector(".mn-cover");
    const title = container.querySelector(".mn-title-in");
    expect(cover).toBeInTheDocument();
    expect(title).toBeInTheDocument();
    // The cover must appear before the title in document order (FR-001).
    const rel = cover!.compareDocumentPosition(title!);
    expect(rel & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("keeps the same cover image while editing the title (fixed per document)", async () => {
    const user = userEvent.setup();
    const { container } = renderDocPage();
    await findContentArea();
    const srcBefore = container
      .querySelector(".mn-cover img")
      ?.getAttribute("src");
    await user.type(screen.getByPlaceholderText("제목 없음"), "X");
    const srcAfter = container
      .querySelector(".mn-cover img")
      ?.getAttribute("src");
    expect(srcAfter).toBe(srcBefore);
  });
});
