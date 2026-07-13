import { describe, it, expect } from "vitest";
import { countChars } from "@/lib/count";

// Contract: countChars counts Unicode CODE POINTS (not UTF-16 units, not graphemes).
// Cases mirror specs/001-char-counter/contracts/count.md (C1–C7).
describe("countChars", () => {
  it("returns 0 for an empty string", () => {
    expect(countChars("")).toBe(0);
  });

  it("counts each Hangul syllable as 1", () => {
    expect(countChars("안녕하세요")).toBe(5);
  });

  it("counts ASCII characters", () => {
    expect(countChars("hello")).toBe(5);
  });

  it("includes spaces and newlines", () => {
    expect(countChars("a b\nc")).toBe(5);
  });

  it("counts a non-BMP emoji (surrogate pair) as 1", () => {
    expect(countChars("😀")).toBe(1);
  });

  it("counts a ZWJ-joined family emoji as its component code points", () => {
    expect(countChars("👨‍👩‍👧‍👦")).toBe(7);
  });

  it("counts mixed text without splitting a surrogate pair", () => {
    expect(countChars("a😀b")).toBe(3);
  });
});
