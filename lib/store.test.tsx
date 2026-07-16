import { describe, it, expect, beforeEach } from "vitest";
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
