import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { Sidebar } from "@/components/Sidebar";
import { StoreProvider } from "@/lib/store";

// next/navigation의 라우터 컨텍스트는 jsdom에 존재하지 않아 최소 모킹이 불가피하다
// (프레임워크 경계). 스토어·컴포넌트는 실제 코드를 그대로 렌더링한다.
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => "/",
}));

describe("Sidebar", () => {
  beforeEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset.theme;
  });

  it("renders the theme toggle button", () => {
    render(
      <StoreProvider>
        <Sidebar />
      </StoreProvider>,
    );
    expect(
      screen.getByRole("button", { name: "다크모드로 전환" }),
    ).toBeInTheDocument();
  });
});
