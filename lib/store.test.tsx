import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, waitFor, act } from "@testing-library/react";
import { StoreProvider, useStore } from "@/lib/store";
import {
  makeFakePageRepo,
  makeFakeAuth,
  makeFakeProfileRepo,
  samplePages,
  testUser,
} from "@/lib/testing/fakes";

// The store is exercised through its real public API (useStore); the only
// doubles are the injected repo/auth/profile seams (constitution I: DI over mocks).
let store!: ReturnType<typeof useStore>;
function Capture() {
  // eslint-disable-next-line react-hooks/globals -- 테스트 전용 캡처 헬퍼: 렌더마다 최신 스토어를 밖으로 노출한다
  store = useStore();
  return null;
}

function renderStore({
  repo = makeFakePageRepo(),
  auth = makeFakeAuth({ user: testUser }),
  profile = makeFakeProfileRepo(),
} = {}) {
  const utils = render(
    <StoreProvider repo={repo} auth={auth} profile={profile}>
      <Capture />
    </StoreProvider>,
  );
  return { repo, auth, profile, ...utils };
}

beforeEach(() => {
  localStorage.clear();
});

describe("StoreProvider 계정 기반 목록 로드 (Foundational)", () => {
  it("로그인 세션이 있으면 repo에서 글 목록을 불러온다", async () => {
    const repo = makeFakePageRepo(samplePages());
    renderStore({ repo });
    await waitFor(() => expect(store.hydrated).toBe(true));
    expect(store.pages).toEqual(samplePages());
    expect(repo.calls).toContainEqual({ op: "listPages", args: [] });
  });

  it("세션이 없으면 목록 로드 없이 빈 목록으로 hydrate된다", async () => {
    const repo = makeFakePageRepo(samplePages());
    renderStore({ repo, auth: makeFakeAuth(null) });
    await waitFor(() => expect(store.hydrated).toBe(true));
    expect(store.pages).toEqual([]);
    expect(repo.calls).not.toContainEqual({ op: "listPages", args: [] });
  });

  it("로그아웃 이벤트가 오면 목록을 비운다", async () => {
    const { auth } = renderStore({ repo: makeFakePageRepo(samplePages()) });
    await waitFor(() => expect(store.pages.length).toBe(2));
    act(() => auth.emit(null));
    await waitFor(() => expect(store.authed).toBe(false));
    expect(store.pages).toEqual([]);
  });

  it("시드 데모 글을 만들지 않는다 — 목록은 정확히 repo 결과다", async () => {
    renderStore({ repo: makeFakePageRepo([]) });
    await waitFor(() => expect(store.hydrated).toBe(true));
    expect(store.pages).toEqual([]);
  });

  it("글 데이터를 localStorage에 기록하지 않는다 (FR-010)", async () => {
    renderStore({ repo: makeFakePageRepo(samplePages()) });
    await waitFor(() => expect(store.hydrated).toBe(true));
    const keys = Object.keys(localStorage).filter((k) => k.includes("mininotion"));
    expect(keys).toEqual([]);
  });

  it("프로필 이름을 닉네임으로 로드한다", async () => {
    renderStore({ profile: makeFakeProfileRepo("길동") });
    await waitFor(() => expect(store.nickname).toBe("길동"));
  });
});

describe("자신의 글만 조회 (US2)", () => {
  it("목록은 RLS 스코프의 repo 결과와 병합·추가·필터 없이 동일하다 (FR-003/006)", async () => {
    const repo = makeFakePageRepo(samplePages());
    renderStore({ repo });
    await waitFor(() => expect(store.hydrated).toBe(true));
    expect(store.pages).toEqual(samplePages());
    expect(
      repo.calls.filter((c) => c.op === "listPages"),
    ).toHaveLength(1);
  });
});

describe("createPage — 계정 저장 (US1)", () => {
  it("repo에 세션 사용자의 글을 만들고 DB가 준 id를 반환하며 목록 선두에 추가한다", async () => {
    const { repo } = renderStore({ repo: makeFakePageRepo(samplePages()) });
    await waitFor(() => expect(store.hydrated).toBe(true));
    let id: string | null = null;
    await act(async () => {
      id = await store.createPage("  주간 회고  ");
    });
    expect(repo.calls).toContainEqual({
      op: "createPage",
      args: ["  주간 회고  ", testUser.id],
    });
    expect(id).toBe("db-new-1");
    expect(store.pages[0]).toMatchObject({ id: "db-new-1", title: "주간 회고" });
    expect(store.toast).toBe("새 글이 만들어졌어요");
  });

  it("repo 실패 시 null을 반환하고 목록을 바꾸지 않으며 실패를 알린다", async () => {
    const repo = makeFakePageRepo(samplePages());
    renderStore({ repo });
    await waitFor(() => expect(store.hydrated).toBe(true));
    repo.failOn("createPage");
    let id: string | null = "sentinel";
    await act(async () => {
      id = await store.createPage("x");
    });
    expect(id).toBeNull();
    expect(store.pages).toEqual(samplePages());
    expect(store.toast).toBe("글을 만들지 못했어요");
  });
});

describe("deletePage — 계정 저장소 삭제 (US3)", () => {
  it("repo 삭제 성공 시 목록에서 제거하고 확인 상태를 해제하며 알린다", async () => {
    const repo = makeFakePageRepo(samplePages());
    renderStore({ repo });
    await waitFor(() => expect(store.hydrated).toBe(true));

    act(() => store.askDelete("db-1"));
    await act(async () => {
      await store.deletePage("db-1");
    });
    expect(repo.calls).toContainEqual({ op: "deletePage", args: ["db-1"] });
    expect(store.pages.map((p) => p.id)).toEqual(["db-2"]);
    expect(store.confirmId).toBeNull();
    expect(store.toast).toBe("글이 삭제되었어요");
  });

  it("repo 삭제 실패 시 글을 보존하고 실패를 알린다 (FR-009)", async () => {
    const repo = makeFakePageRepo(samplePages());
    renderStore({ repo });
    await waitFor(() => expect(store.hydrated).toBe(true));

    repo.failOn("deletePage");
    await act(async () => {
      await store.deletePage("db-1");
    });
    expect(store.pages).toEqual(samplePages());
    expect(store.toast).toBe("삭제에 실패했어요");
  });

  it("확인 안내에서 취소하면 삭제되지 않는다", async () => {
    const repo = makeFakePageRepo(samplePages());
    renderStore({ repo });
    await waitFor(() => expect(store.hydrated).toBe(true));

    act(() => store.askDelete("db-1"));
    expect(store.confirmTitle).toBe("첫 글");
    act(() => store.cancelDelete());
    expect(store.confirmId).toBeNull();
    expect(store.pages).toEqual(samplePages());
    expect(repo.calls.filter((c) => c.op === "deletePage")).toHaveLength(0);
  });
});

describe("updatePage — 자동 저장 (US1)", () => {
  // 주의: RTL의 waitFor/findBy는 vitest 페이크 타이머를 감지하지 못한다.
  // 하이드레이션은 실제 타이머로 끝낸 뒤, 디바운스 구간에만 페이크 타이머를 쓰고
  // 이후에는 직접 단언한다 (waitFor 금지).
  afterEach(() => {
    vi.useRealTimers();
  });

  it("로컬 상태는 즉시 바뀌고, 입력이 멈춘 뒤 병합된 patch로 한 번만 저장된다", async () => {
    const repo = makeFakePageRepo(samplePages());
    renderStore({ repo });
    await waitFor(() => expect(store.hydrated).toBe(true));

    vi.useFakeTimers();
    act(() => store.updatePage("db-1", { title: "T1" }));
    expect(store.pages.find((p) => p.id === "db-1")?.title).toBe("T1");

    act(() => store.updatePage("db-1", { content: "C1" }));
    expect(repo.calls.filter((c) => c.op === "updatePage")).toHaveLength(0);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(800);
    });
    expect(repo.calls.filter((c) => c.op === "updatePage")).toEqual([
      { op: "updatePage", args: ["db-1", { title: "T1", content: "C1" }] },
    ]);
  });

  it("저장이 진행되는 동안 saving이 참이었다가 완료되면 거짓이 된다", async () => {
    const repo = makeFakePageRepo(samplePages());
    renderStore({ repo });
    await waitFor(() => expect(store.hydrated).toBe(true));

    vi.useFakeTimers();
    const release = repo.holdUpdates();
    act(() => store.updatePage("db-1", { content: "저장 중 내용" }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(800);
    });
    expect(store.saving).toBe(true);

    release();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(store.saving).toBe(false);
  });

  it("저장 실패 시 실패를 알린다 (FR-009)", async () => {
    const repo = makeFakePageRepo(samplePages());
    renderStore({ repo });
    await waitFor(() => expect(store.hydrated).toBe(true));

    vi.useFakeTimers();
    repo.failOn("updatePage");
    act(() => store.updatePage("db-1", { content: "x" }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(800);
    });
    expect(store.toast).toBe("저장에 실패했어요");
  });
});
