import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, waitFor, act } from "@testing-library/react";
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
const replaceMock = vi.fn();
vi.mock("next/navigation", () => ({
  useParams: () => params,
  useRouter: () => ({ replace: replaceMock, push: () => {} }),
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

/**
 * Find the 내용 (content) textarea, waiting for the store to hydrate.
 * 004 이후 비어 있지 않은 글은 보기 모드로 열리므로(FR-014), 상단 "편집" 토글로
 * 편집 모드에 진입한 뒤 textarea를 찾는다. (커버·메타 등 공통 요소 검증에도 그대로 사용)
 */
async function findContentArea() {
  const user = userEvent.setup();
  const toEdit = await screen.findByRole("button", { name: "편집 모드로 전환" });
  await user.click(toEdit);
  return screen.findByPlaceholderText("내용을 입력하세요…");
}

describe("DocPage character counter (US1)", () => {
  beforeEach(() => {
    params.id = "p1";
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

describe("DocPage 접근 제어 (003-supabase-page-storage US2)", () => {
  beforeEach(() => {
    replaceMock.mockClear();
  });

  it("목록에 없는 글 id로 접근하면 내용 없이 홈으로 돌려보낸다 (타인 글 = RLS로 0행 = 같은 경로)", async () => {
    params.id = "someone-elses-page";
    renderDocPage(); // repo에는 p1/p2만 존재
    await waitFor(() => expect(replaceMock).toHaveBeenCalledWith("/"));
    expect(
      screen.queryByPlaceholderText("내용을 입력하세요…"),
    ).not.toBeInTheDocument();
  });

  it("본인 글 id로 접근하면 내용이 렌더된다", async () => {
    params.id = "p1";
    renderDocPage();
    expect(await findContentArea()).toBeInTheDocument();
  });
});

describe("DocPage 자동 저장 표시 (003-supabase-page-storage US1)", () => {
  beforeEach(() => {
    params.id = "p1";
  });

  it("저장이 진행 중이면 '저장 중…'을, 끝나면 '저장됨 ✓'을 표시한다", async () => {
    // 하이드레이션(findBy)은 실제 타이머로 끝내고, 디바운스 구간만 페이크 타이머로
    // 제어한다 — RTL waitFor/findBy는 vitest 페이크 타이머 아래에서 멈춘다.
    const harness = makeDocHarness();
    const release = harness.repo.holdUpdates();
    renderDocPage(harness);
    const area = await findContentArea();

    vi.useFakeTimers();
    try {
      const user = userEvent.setup({
        advanceTimers: (ms) => {
          vi.advanceTimersByTime(ms);
        },
      });
      await user.type(area, "!");
      await act(async () => {
        await vi.advanceTimersByTimeAsync(800);
      });
      expect(screen.getByText("저장 중…")).toBeInTheDocument();

      release();
      await act(async () => {
        await vi.advanceTimersByTimeAsync(0);
      });
      expect(screen.getByText("저장됨 ✓")).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it("생성 시각 라벨을 '만든 날짜'로 표시한다 (수정 시각 컬럼 없음)", async () => {
    renderDocPage();
    await findContentArea();
    expect(screen.getByText(/만든 날짜/)).toBeInTheDocument();
    expect(screen.queryByText(/마지막 수정/)).not.toBeInTheDocument();
  });
});

describe("DocPage cover image (US1)", () => {
  beforeEach(() => {
    params.id = "p1";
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

// 004-checklist-todo US1 — 보기 모드에서 할 일 체크
function cbPages(): Page[] {
  return [
    {
      id: "cb1",
      icon: "📄",
      title: "체크",
      content: "- [ ] 할 일\n- [x] 끝난 일",
      updatedAt: 0,
    },
  ];
}

describe("DocPage 체크리스트 보기·토글 (US1)", () => {
  beforeEach(() => {
    params.id = "cb1";
  });

  it("비어 있지 않은 글은 보기 모드로 시작한다 (체크박스 렌더, textarea 없음)", async () => {
    renderDocPage(makeDocHarness(cbPages()));
    expect(await screen.findByRole("checkbox", { name: "할 일" })).toBeInTheDocument();
    expect(
      screen.queryByPlaceholderText("내용을 입력하세요…"),
    ).not.toBeInTheDocument();
  });

  it("보기 모드에서 체크박스를 클릭하면 즉시 완료로 표시된다 (낙관적)", async () => {
    const user = userEvent.setup();
    renderDocPage(makeDocHarness(cbPages()));
    const box = await screen.findByRole("checkbox", { name: "할 일" });
    expect(box).toHaveAttribute("aria-checked", "false");
    await user.click(box);
    expect(
      screen.getByRole("checkbox", { name: "할 일" }),
    ).toHaveAttribute("aria-checked", "true");
  });

  it("체크박스 토글이 자동 저장 경로로 토글된 본문을 저장한다 (SC-002)", async () => {
    const harness = makeDocHarness(cbPages());
    renderDocPage(harness);
    const box = await screen.findByRole("checkbox", { name: "할 일" });

    vi.useFakeTimers();
    try {
      const user = userEvent.setup({
        advanceTimers: (ms) => {
          vi.advanceTimersByTime(ms);
        },
      });
      await user.click(box);
      await act(async () => {
        await vi.advanceTimersByTimeAsync(800);
      });
      const saved = harness.repo.calls.find((c) => c.op === "updatePage");
      expect(saved?.args).toEqual([
        "cb1",
        { content: "- [x] 할 일\n- [x] 끝난 일" },
      ]);
    } finally {
      vi.useRealTimers();
    }
  });
});

// 004-checklist-todo US3 — 보기↔편집 전환
function emptyPages(): Page[] {
  return [{ id: "empty1", icon: "📄", title: "빈 글", content: "", updatedAt: 0 }];
}

describe("DocPage 보기↔편집 전환 (US3)", () => {
  it("본문이 빈 글은 편집 모드로 시작한다 (FR-014)", async () => {
    params.id = "empty1";
    renderDocPage(makeDocHarness(emptyPages()));
    expect(
      await screen.findByPlaceholderText("내용을 입력하세요…"),
    ).toBeInTheDocument();
  });

  it("토글 버튼이 보기↔편집을 전환하고 aria-pressed를 갱신한다 (FR-001)", async () => {
    params.id = "cb1";
    const user = userEvent.setup();
    renderDocPage(makeDocHarness(cbPages()));
    const toEdit = await screen.findByRole("button", { name: "편집 모드로 전환" });
    expect(toEdit).toHaveAttribute("aria-pressed", "false");

    await user.click(toEdit);
    expect(
      screen.getByPlaceholderText("내용을 입력하세요…"),
    ).toBeInTheDocument();
    const toView = screen.getByRole("button", { name: "보기 모드로 전환" });
    expect(toView).toHaveAttribute("aria-pressed", "true");

    await user.click(toView);
    expect(
      screen.queryByPlaceholderText("내용을 입력하세요…"),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "할 일" })).toBeInTheDocument();
  });

  it("편집 모드 입력이 보기 모드에 반영된다", async () => {
    params.id = "empty1";
    const user = userEvent.setup();
    renderDocPage(makeDocHarness(emptyPages()));
    const area = await screen.findByPlaceholderText("내용을 입력하세요…");
    await user.click(area);
    await user.paste("- [x] 완료");
    await user.click(screen.getByRole("button", { name: "보기 모드로 전환" }));
    expect(screen.getByRole("checkbox", { name: "완료" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
  });
});
