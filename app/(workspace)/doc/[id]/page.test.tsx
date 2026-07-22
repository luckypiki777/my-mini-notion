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
 * 통합 본문 에디터(004)의 첫 줄 입력을 찾는다(스토어 하이드레이션 대기 포함).
 * 제목 입력(placeholder "제목 없음")을 제외한 첫 textbox = 본문 첫 줄.
 */
async function findBodyInput(): Promise<HTMLInputElement> {
  const boxes = await screen.findAllByRole("textbox");
  const body = boxes.find(
    (el) => el.getAttribute("placeholder") !== "제목 없음",
  );
  if (!body) throw new Error("본문 입력을 찾지 못했습니다");
  return body as HTMLInputElement;
}

describe("DocPage character counter (US1)", () => {
  beforeEach(() => {
    params.id = "p1";
  });

  it("shows 0자 when the 내용 field is empty", async () => {
    const user = userEvent.setup();
    renderDocPage();
    const area = await findBodyInput();
    await user.clear(area);
    expect(screen.getByText("0자")).toBeInTheDocument();
  });

  it("counts characters as the user types", async () => {
    const user = userEvent.setup();
    renderDocPage();
    const area = await findBodyInput();
    await user.clear(area);
    await user.type(area, "안녕하세요");
    expect(screen.getByText("5자")).toBeInTheDocument();
  });

  it("decreases the count as characters are deleted", async () => {
    const user = userEvent.setup();
    renderDocPage();
    const area = await findBodyInput();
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
    const area = await findBodyInput();
    await user.clear(area);
    await user.paste("a".repeat(100));
    expect(screen.getByText("100자")).toBeInTheDocument();
  });

  it("shows 0자 after clearing all content", async () => {
    const user = userEvent.setup();
    renderDocPage();
    const area = await findBodyInput();
    await user.clear(area);
    expect(screen.getByText("0자")).toBeInTheDocument();
  });

  it("shows the current count immediately when a saved doc is opened", async () => {
    renderDocPage(); // 기본 하네스: p1의 저장된 내용은 "hello"
    await findBodyInput();
    expect(screen.getByText("5자")).toBeInTheDocument();
  });

  it("updates to the new document's count when switching docs (no stale value)", async () => {
    const harness = makeDocHarness();
    const { rerender } = renderDocPage(harness);
    await findBodyInput();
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
    await findBodyInput();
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
    await findBodyInput();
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
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("본인 글 id로 접근하면 내용이 렌더된다", async () => {
    params.id = "p1";
    renderDocPage();
    expect(await findBodyInput()).toBeInTheDocument();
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
    const area = await findBodyInput();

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
    await findBodyInput();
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
    await findBodyInput();
    const cover = container.querySelector(".mn-cover");
    const title = container.querySelector(".mn-title-in");
    expect(cover).toBeInTheDocument();
    expect(title).toBeInTheDocument();
    // The cover must appear before the title in document order.
    const rel = cover!.compareDocumentPosition(title!);
    expect(rel & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("keeps the same cover image while editing the title (fixed per document)", async () => {
    const user = userEvent.setup();
    const { container } = renderDocPage();
    await findBodyInput();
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

// 004-checklist-todo — 통합 에디터에서 할 일 체크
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

function emptyPages(): Page[] {
  return [{ id: "empty1", icon: "📄", title: "빈 글", content: "", updatedAt: 0 }];
}

describe("DocPage 체크리스트 (US1)", () => {
  beforeEach(() => {
    params.id = "cb1";
  });

  it("체크박스 본문을 클릭 가능한 체크박스로 렌더한다", async () => {
    renderDocPage(makeDocHarness(cbPages()));
    expect(await screen.findByRole("checkbox", { name: "할 일" })).toHaveAttribute(
      "aria-checked",
      "false",
    );
    expect(screen.getByRole("checkbox", { name: "끝난 일" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
  });

  it("체크박스를 클릭하면 즉시 완료로 표시된다 (낙관적, 모드 전환 없이)", async () => {
    const user = userEvent.setup();
    renderDocPage(makeDocHarness(cbPages()));
    const box = await screen.findByRole("checkbox", { name: "할 일" });
    expect(box).toHaveAttribute("aria-checked", "false");
    await user.click(box);
    expect(screen.getByRole("checkbox", { name: "할 일" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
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

describe("DocPage 빈 본문 안내 (004)", () => {
  it("빈 글이면 체크박스 만드는 법 안내를 보여준다", async () => {
    params.id = "empty1";
    renderDocPage(makeDocHarness(emptyPages()));
    expect(
      await screen.findByPlaceholderText("체크박스를 만들려면 -- 를 눌러주세요"),
    ).toBeInTheDocument();
  });

  it("본문에 내용이 있어도 상단에 체크리스트 생성 안내를 항상 보여준다", async () => {
    params.id = "p1"; // content "hello" (비어 있지 않음)
    renderDocPage();
    await findBodyInput();
    expect(screen.getByText(/줄 맨 앞에 .*체크박스/)).toBeInTheDocument();
  });
});
