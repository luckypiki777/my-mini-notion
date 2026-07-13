import { describe, it, expect, vi } from "vitest";
import { render, fireEvent, screen, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CoverImage } from "@/components/CoverImage";

// The cover image is a decorative banner shown above the document title. Tests
// drive the real <img> load/error lifecycle via fireEvent (no network mocks),
// per the TDD mocking policy.

describe("CoverImage (US1) — cover above the title", () => {
  it("renders an image from the cataas endpoint on mount", () => {
    const { container } = render(<CoverImage refreshKey="k1" />);
    const img = container.querySelector("img");
    expect(img).toBeInTheDocument();
    expect(img?.getAttribute("src")).toMatch(/cataas\.com\/cat\/cute\?n=\d+/);
  });

  it("renders the cover as decorative (empty alt)", () => {
    const { container } = render(<CoverImage refreshKey="k1" />);
    const img = container.querySelector("img");
    expect(img?.getAttribute("alt")).toBe("");
  });

  it("marks the cover loaded once the image finishes loading", () => {
    const { container } = render(<CoverImage refreshKey="k1" />);
    const cover = container.querySelector(".mn-cover");
    expect(cover?.getAttribute("data-status")).toBe("loading");
    fireEvent.load(container.querySelector("img")!);
    expect(cover?.getAttribute("data-status")).toBe("loaded");
  });

  it("re-requests a new image when refreshKey changes", () => {
    const { container, rerender } = render(<CoverImage refreshKey="k1" />);
    const src1 = container.querySelector("img")?.getAttribute("src");
    rerender(<CoverImage refreshKey="k2" />);
    const src2 = container.querySelector("img")?.getAttribute("src");
    expect(src2).not.toBe(src1);
    expect(container.querySelector(".mn-cover")?.getAttribute("data-status")).toBe(
      "loading",
    );
  });
});

describe("CoverImage (US2) — skeleton while loading", () => {
  it("shows a skeleton placeholder while loading, not a spinner", () => {
    const { container } = render(<CoverImage refreshKey="k1" />);
    expect(container.querySelector(".mn-skeleton")).toBeInTheDocument();
    // FR-003: a skeleton, never a loading spinner.
    expect(container.querySelector('[role="progressbar"]')).toBeNull();
  });

  it("removes the skeleton once the image has loaded", () => {
    const { container } = render(<CoverImage refreshKey="k1" />);
    fireEvent.load(container.querySelector("img")!);
    expect(container.querySelector(".mn-skeleton")).toBeNull();
  });

  it("shows the skeleton again after a refetch", () => {
    const { container, rerender } = render(<CoverImage refreshKey="k1" />);
    fireEvent.load(container.querySelector("img")!);
    expect(container.querySelector(".mn-skeleton")).toBeNull();
    rerender(<CoverImage refreshKey="k2" />);
    expect(container.querySelector(".mn-skeleton")).toBeInTheDocument();
  });
});

describe("CoverImage (US3) — failure, timeout, retry", () => {
  it("shows a retry button when the image fails to load", () => {
    const { container } = render(<CoverImage refreshKey="k1" />);
    fireEvent.error(container.querySelector("img")!);
    expect(screen.getByRole("button", { name: "다시 시도" })).toBeInTheDocument();
  });

  it("falls back to the error state after the timeout elapses with no load", () => {
    vi.useFakeTimers();
    try {
      render(<CoverImage refreshKey="k1" timeoutMs={5000} />);
      act(() => {
        vi.advanceTimersByTime(5000);
      });
      expect(
        screen.getByRole("button", { name: "다시 시도" }),
      ).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it("re-requests a new image when retry is clicked", async () => {
    const user = userEvent.setup();
    const { container } = render(<CoverImage refreshKey="k1" />);
    const src1 = container.querySelector("img")!.getAttribute("src");
    fireEvent.error(container.querySelector("img")!);
    await user.click(screen.getByRole("button", { name: "다시 시도" }));
    const img2 = container.querySelector("img");
    expect(img2).toBeInTheDocument();
    expect(img2!.getAttribute("src")).not.toBe(src1);
    expect(container.querySelector(".mn-skeleton")).toBeInTheDocument();
  });
});
