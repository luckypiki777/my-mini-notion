import { describe, it, expect, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ThemeToggle } from "@/components/ThemeToggle";
import { THEME_STORAGE_KEY } from "@/lib/theme";

describe("ThemeToggle", () => {
  beforeEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset.theme;
  });

  it("renders a native button named 다크모드로 전환 in light theme", () => {
    render(<ThemeToggle />);
    expect(
      screen.getByRole("button", { name: "다크모드로 전환" }),
    ).toBeInTheDocument();
  });

  it("shows the moon icon with the 다크모드 label in light theme", () => {
    render(<ThemeToggle />);
    expect(screen.getByText(/🌙/)).toBeInTheDocument();
    expect(screen.getByText(/다크모드/)).toBeInTheDocument();
  });

  it("is not pressed in light theme", () => {
    render(<ThemeToggle />);
    expect(screen.getByRole("button")).toHaveAttribute("aria-pressed", "false");
  });

  it("switches the app to dark on click", async () => {
    render(<ThemeToggle />);
    await userEvent.click(screen.getByRole("button"));
    expect(document.documentElement.dataset.theme).toBe("dark");
  });

  it("persists the chosen theme on click", async () => {
    render(<ThemeToggle />);
    await userEvent.click(screen.getByRole("button"));
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
  });

  it("shows the sun icon named 라이트모드로 전환 after switching to dark", async () => {
    render(<ThemeToggle />);
    await userEvent.click(screen.getByRole("button"));
    expect(
      screen.getByRole("button", { name: "라이트모드로 전환" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/☀️/)).toBeInTheDocument();
  });

  it("is pressed in dark theme", async () => {
    render(<ThemeToggle />);
    await userEvent.click(screen.getByRole("button"));
    expect(screen.getByRole("button")).toHaveAttribute("aria-pressed", "true");
  });

  it("returns the app to light on a second click", async () => {
    render(<ThemeToggle />);
    await userEvent.click(screen.getByRole("button"));
    await userEvent.click(screen.getByRole("button"));
    expect(document.documentElement.dataset.theme).toBe("light");
  });

  it("reflects a pre-applied dark theme on mount", () => {
    document.documentElement.dataset.theme = "dark";
    render(<ThemeToggle />);
    expect(
      screen.getByRole("button", { name: "라이트모드로 전환" }),
    ).toBeInTheDocument();
  });
});
