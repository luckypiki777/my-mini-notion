import { describe, it, expect } from "vitest";
import { INTRO_MAX_LENGTH, clampIntro, normalizeIntro } from "./intro";

describe("INTRO_MAX_LENGTH", () => {
  it("is 500 (FR-006)", () => {
    expect(INTRO_MAX_LENGTH).toBe(500);
  });
});

describe("clampIntro", () => {
  it("returns short input unchanged", () => {
    expect(clampIntro("안녕하세요")).toBe("안녕하세요");
  });

  it("returns empty string unchanged", () => {
    expect(clampIntro("")).toBe("");
  });

  it("keeps a string of exactly 500 code points intact", () => {
    const exact = "가".repeat(500);
    expect(clampIntro(exact)).toBe(exact);
  });

  it("truncates the 501st code point", () => {
    const over = "가".repeat(501);
    expect(clampIntro(over)).toBe("가".repeat(500));
  });

  it("counts a surrogate-pair emoji as one character when truncating", () => {
    const emojis = "😀".repeat(501);
    const clamped = clampIntro(emojis);
    expect(Array.from(clamped).length).toBe(500);
    expect(clamped).toBe("😀".repeat(500));
  });
});

describe("normalizeIntro", () => {
  it("returns null for an empty string (unregistered)", () => {
    expect(normalizeIntro("")).toBeNull();
  });

  it("returns null when input is only spaces and newlines (FR-007)", () => {
    expect(normalizeIntro("  \n\n \t ")).toBeNull();
  });

  it("trims leading and trailing whitespace", () => {
    expect(normalizeIntro("  반가워요  ")).toBe("반가워요");
  });

  it("preserves interior newlines (multi-line intro)", () => {
    expect(normalizeIntro("첫 줄\n둘째 줄")).toBe("첫 줄\n둘째 줄");
  });
});
