import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StoreProvider } from "@/lib/store";
import { Toast } from "@/components/Toast";
import MyPage from "./page";

// MyPage는 인증이 필요한 화면이므로 네트워크 경계인 supabase 클라이언트만 대체한다
// (스토어·컴포넌트·DOM은 전부 실제 — TDD 모킹 정책). 대체 클라이언트는 실제 응답
// 형태({ data, error }, select된 컬럼만 반환)를 그대로 따른다.
const h = vi.hoisted(() => ({
  profileRow: null as {
    name: string | null;
    introduction: string | null;
    image_path?: string | null;
  } | null,
  upsertError: null as { message: string } | null,
  upsertCalls: [] as Array<Record<string, unknown>>,
  uploadError: null as { message: string } | null,
  uploadCalls: [] as Array<{ bucket: string; path: string }>,
  removeCalls: [] as string[][],
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: () => {}, push: () => {} }),
}));

vi.mock("@/lib/supabase", () => {
  const session = {
    user: { id: "u1", email: "ivy@example.com", user_metadata: {} },
  };
  const pickColumns = (cols: string) => {
    if (!h.profileRow) return null;
    const row = h.profileRow as unknown as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const col of cols.split(",").map((c) => c.trim())) {
      out[col] = row[col];
    }
    return out;
  };
  return {
    supabase: {
      auth: {
        getSession: async () => ({ data: { session } }),
        onAuthStateChange: () => ({
          data: { subscription: { unsubscribe: () => {} } },
        }),
        signInWithOAuth: async () => ({ data: {}, error: null }),
        signOut: async () => ({ error: null }),
      },
      from: (_table: string) => ({
        select: (cols: string) => ({
          eq: (_col: string, _val: string) => ({
            maybeSingle: async () => ({ data: pickColumns(cols), error: null }),
          }),
        }),
        upsert: (payload: Record<string, unknown>, _opts?: unknown) => {
          h.upsertCalls.push(payload);
          return Object.assign(Promise.resolve({ error: h.upsertError }), {
            select: (cols: string) => ({
              single: async () => ({
                data: pickColumns(cols),
                error: h.upsertError,
              }),
            }),
          });
        },
      }),
      storage: {
        from: (bucket: string) => ({
          upload: async (path: string, _file: unknown, _opts?: unknown) => {
            h.uploadCalls.push({ bucket, path });
            return h.uploadError
              ? { data: null, error: h.uploadError }
              : { data: { path }, error: null };
          },
          remove: async (paths: string[]) => {
            h.removeCalls.push(paths);
            return { data: [], error: null };
          },
        }),
      },
    },
  };
});

function renderMyPage() {
  return render(
    <StoreProvider>
      <MyPage />
      <Toast />
    </StoreProvider>,
  );
}

/** 자기소개 textarea를 찾는다 — 스토어 하이드레이션을 함께 기다린다. */
function findIntroArea() {
  return screen.findByPlaceholderText<HTMLTextAreaElement>(
    "자기소개를 입력하세요",
  );
}

// 프로필 이미지 공개 URL 앞부분 — 테스트는 가짜 값을 stub해 합성 규칙만 검증한다
// (실서비스 값은 .env.local의 NEXT_PUBLIC_PROFILE_IMAGE_BASE_URL)
const IMG_BASE =
  process.env.TEST_PROFILE_IMAGE_BASE_URL ??
  "https://img-base.test/profile-image";

beforeEach(() => {
  h.profileRow = { name: "아이비", introduction: null };
  h.upsertError = null;
  h.upsertCalls = [];
  h.uploadError = null;
  h.uploadCalls = [];
  h.removeCalls = [];
  vi.stubEnv("NEXT_PUBLIC_PROFILE_IMAGE_BASE_URL", IMG_BASE);
  localStorage.clear();
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("MyPage 자기소개 등록과 조회 (US1)", () => {
  it("미등록이면 자기소개 입력이 비어 있고 placeholder와 0/500 카운터가 보인다", async () => {
    renderMyPage();
    const area = await findIntroArea();
    expect(area.value).toBe("");
    expect(screen.getByText("자기소개")).toBeInTheDocument();
    expect(screen.getByText("0/500")).toBeInTheDocument();
  });

  it("저장된 자기소개를 불러와 줄바꿈 그대로 표시한다", async () => {
    h.profileRow = {
      name: "아이비",
      introduction: "안녕하세요\n미니 노션을 좋아해요",
    };
    renderMyPage();
    const area = await findIntroArea();
    expect(area.value).toBe("안녕하세요\n미니 노션을 좋아해요");
  });

  it("자기소개를 입력하고 저장하면 upsert에 자기소개가 담기고 성공 토스트가 뜬다", async () => {
    const user = userEvent.setup();
    renderMyPage();
    const area = await findIntroArea();
    await user.type(area, "반가워요");
    await user.click(screen.getByRole("button", { name: "저장" }));
    expect(await screen.findByText("프로필이 저장되었어요")).toBeInTheDocument();
    expect(h.upsertCalls).toHaveLength(1);
    expect(h.upsertCalls[0]).toEqual({
      user_id: "u1",
      name: "아이비",
      introduction: "반가워요",
    });
  });

  it("저장이 실패하면 실패 토스트가 뜨고 입력값은 화면에 남는다", async () => {
    const user = userEvent.setup();
    h.upsertError = { message: "network down" };
    renderMyPage();
    const area = await findIntroArea();
    await user.type(area, "반가워요");
    await user.click(screen.getByRole("button", { name: "저장" }));
    expect(
      await screen.findByText("저장에 실패했어요. 다시 시도해 주세요"),
    ).toBeInTheDocument();
    expect(area.value).toBe("반가워요");
  });

  it("500자를 넘는 붙여넣기는 500자로 잘리고 카운터가 500/500이 된다", async () => {
    const user = userEvent.setup();
    renderMyPage();
    const area = await findIntroArea();
    await user.click(area);
    await user.paste("a".repeat(501));
    expect(area.value).toBe("a".repeat(500));
    expect(screen.getByText("500/500")).toBeInTheDocument();
  });

  it("별명이 공백이면 안내 토스트가 뜨고 저장 요청을 보내지 않는다 (기존 동작 회귀 가드)", async () => {
    const user = userEvent.setup();
    renderMyPage();
    await findIntroArea();
    const nick = screen.getByPlaceholderText("별명을 입력하세요");
    await user.clear(nick);
    await user.click(screen.getByRole("button", { name: "저장" }));
    expect(await screen.findByText("별명을 입력해 주세요")).toBeInTheDocument();
    expect(h.upsertCalls).toHaveLength(0);
  });
});

describe("MyPage 자기소개 수정 (US2)", () => {
  it("저장된 자기소개가 채워져 있고, 수정해 저장하면 수정값이 반영된다", async () => {
    const user = userEvent.setup();
    h.profileRow = { name: "아이비", introduction: "옛 소개" };
    renderMyPage();
    const area = await findIntroArea();
    expect(area.value).toBe("옛 소개");
    await user.clear(area);
    await user.type(area, "새 소개");
    await user.click(screen.getByRole("button", { name: "저장" }));
    expect(await screen.findByText("프로필이 저장되었어요")).toBeInTheDocument();
    expect(h.upsertCalls).toHaveLength(1);
    expect(h.upsertCalls[0].introduction).toBe("새 소개");
    expect(area.value).toBe("새 소개");
  });

  it("별명과 자기소개를 함께 수정하면 단일 upsert에 두 값이 모두 담긴다", async () => {
    const user = userEvent.setup();
    h.profileRow = { name: "아이비", introduction: "옛 소개" };
    renderMyPage();
    const area = await findIntroArea();
    const nick = screen.getByPlaceholderText("별명을 입력하세요");
    await user.clear(nick);
    await user.type(nick, "새별명");
    await user.clear(area);
    await user.type(area, "새 소개");
    await user.click(screen.getByRole("button", { name: "저장" }));
    expect(await screen.findByText("프로필이 저장되었어요")).toBeInTheDocument();
    expect(h.upsertCalls).toHaveLength(1);
    expect(h.upsertCalls[0]).toEqual({
      user_id: "u1",
      name: "새별명",
      introduction: "새 소개",
    });
  });
});

describe("MyPage 자기소개 비우기 (US3)", () => {
  it("내용을 전부 지우고 저장하면 null이 저장되고 미등록 상태로 돌아간다", async () => {
    const user = userEvent.setup();
    h.profileRow = { name: "아이비", introduction: "지울 소개" };
    renderMyPage();
    const area = await findIntroArea();
    expect(area.value).toBe("지울 소개");
    await user.clear(area);
    await user.click(screen.getByRole("button", { name: "저장" }));
    expect(await screen.findByText("프로필이 저장되었어요")).toBeInTheDocument();
    expect(h.upsertCalls).toHaveLength(1);
    expect(h.upsertCalls[0].introduction).toBeNull();
    expect(area.value).toBe("");
    expect(area.placeholder).toBe("자기소개를 입력하세요");
    expect(screen.getByText("0/500")).toBeInTheDocument();
  });

  it("공백과 줄바꿈만 입력하고 저장하면 null이 저장된다 (FR-007)", async () => {
    const user = userEvent.setup();
    h.profileRow = { name: "아이비", introduction: "지울 소개" };
    renderMyPage();
    const area = await findIntroArea();
    await user.clear(area);
    await user.click(area);
    await user.paste("  \n\n  ");
    await user.click(screen.getByRole("button", { name: "저장" }));
    expect(await screen.findByText("프로필이 저장되었어요")).toBeInTheDocument();
    expect(h.upsertCalls).toHaveLength(1);
    expect(h.upsertCalls[0].introduction).toBeNull();
    expect(area.value).toBe("");
  });
});

describe("MyPage 프로필 이미지 업로드", () => {
  it("저장된 image_path가 있으면 아바타가 앞부분(env)+뒷부분(image_path) URL로 보인다", async () => {
    h.profileRow = { name: "아이비", introduction: null, image_path: "old.png" };
    renderMyPage();
    await findIntroArea();
    expect(screen.getByRole("img", { name: "아이비" })).toHaveAttribute(
      "src",
      `${IMG_BASE}/old.png`,
    );
  });

  it("이미지를 선택하면 uuid 파일명으로 버킷에 올리고 image_path를 저장한 뒤 아바타에 반영한다", async () => {
    const user = userEvent.setup();
    renderMyPage();
    await findIntroArea();
    await user.upload(
      screen.getByLabelText("프로필 이미지 파일"),
      new File(["img"], "me.png", { type: "image/png" }),
    );
    expect(
      await screen.findByText("프로필 이미지가 변경되었어요"),
    ).toBeInTheDocument();
    expect(h.uploadCalls).toHaveLength(1);
    expect(h.uploadCalls[0].bucket).toBe("profile-image");
    expect(h.uploadCalls[0].path).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.png$/,
    );
    expect(h.upsertCalls).toHaveLength(1);
    expect(h.upsertCalls[0]).toEqual({
      user_id: "u1",
      image_path: h.uploadCalls[0].path,
    });
    expect(screen.getByRole("img", { name: "아이비" })).toHaveAttribute(
      "src",
      `${IMG_BASE}/${h.uploadCalls[0].path}`,
    );
  });

  it("이미지를 교체하면 이전 파일을 버킷에서 정리한다", async () => {
    const user = userEvent.setup();
    h.profileRow = { name: "아이비", introduction: null, image_path: "old.png" };
    renderMyPage();
    await findIntroArea();
    await user.upload(
      screen.getByLabelText("프로필 이미지 파일"),
      new File(["img"], "me.jpg", { type: "image/jpeg" }),
    );
    expect(
      await screen.findByText("프로필 이미지가 변경되었어요"),
    ).toBeInTheDocument();
    expect(h.uploadCalls[0].path).toMatch(/\.jpg$/);
    expect(h.removeCalls).toEqual([["old.png"]]);
  });

  it("이미지가 아닌 파일은 안내 토스트만 뜨고 업로드하지 않는다", async () => {
    const user = userEvent.setup({ applyAccept: false });
    renderMyPage();
    await findIntroArea();
    await user.upload(
      screen.getByLabelText("프로필 이미지 파일"),
      new File(["x"], "doc.pdf", { type: "application/pdf" }),
    );
    expect(
      await screen.findByText("JPG·PNG·WebP·GIF 이미지만 올릴 수 있어요"),
    ).toBeInTheDocument();
    expect(h.uploadCalls).toHaveLength(0);
    expect(h.upsertCalls).toHaveLength(0);
  });

  it("업로드가 실패하면 실패 토스트가 뜨고 image_path 저장은 시도하지 않는다", async () => {
    const user = userEvent.setup();
    h.uploadError = { message: "storage down" };
    renderMyPage();
    await findIntroArea();
    await user.upload(
      screen.getByLabelText("프로필 이미지 파일"),
      new File(["img"], "me.png", { type: "image/png" }),
    );
    expect(
      await screen.findByText("이미지 업로드에 실패했어요. 다시 시도해 주세요"),
    ).toBeInTheDocument();
    expect(h.upsertCalls).toHaveLength(0);
  });
});

describe("MyPage 자기소개 여러 줄 (edge)", () => {
  it("여러 줄 자기소개는 내부 줄바꿈이 저장 페이로드와 화면에 그대로 보존된다", async () => {
    const user = userEvent.setup();
    renderMyPage();
    const area = await findIntroArea();
    await user.click(area);
    await user.paste("첫 줄\n둘째 줄\n\n넷째 줄");
    await user.click(screen.getByRole("button", { name: "저장" }));
    expect(await screen.findByText("프로필이 저장되었어요")).toBeInTheDocument();
    expect(h.upsertCalls[0].introduction).toBe("첫 줄\n둘째 줄\n\n넷째 줄");
    expect(area.value).toBe("첫 줄\n둘째 줄\n\n넷째 줄");
  });
});
