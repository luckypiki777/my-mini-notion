import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { CharCounter } from "@/components/CharCounter";

describe("CharCounter", () => {
  it("renders 0자 for a count of 0", () => {
    render(<CharCounter count={0} />);
    expect(screen.getByText("0자")).toBeInTheDocument();
  });

  it("renders the count with the 자 suffix", () => {
    render(<CharCounter count={5} />);
    expect(screen.getByText("5자")).toBeInTheDocument();
  });

  // Accessibility (clarification 2026-07-10): visual-only, no automatic
  // announcement. Guard against a future aria-live that would read the count
  // aloud on every keystroke.
  it("is not a live region", () => {
    const { container } = render(<CharCounter count={5} />);
    const badge = container.firstChild as HTMLElement;
    expect(badge).not.toHaveAttribute("aria-live");
  });
});
