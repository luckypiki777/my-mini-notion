import { describe, it, expect, afterEach, vi } from "vitest";
import { relTime } from "@/lib/time";

// Harness verification test for the Vitest + `@/` alias + fake-timers setup.
// relTime() is a pure function of (now - ts); we control `now` with fake timers
// rather than mocking, so we exercise real behavior (per the TDD mocking policy).
describe("relTime", () => {
  const NOW = new Date("2026-07-09T00:00:00Z");

  afterEach(() => {
    vi.useRealTimers();
  });

  it('returns "방금" for a timestamp under a minute ago', () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    expect(relTime(Date.now() - 30_000)).toBe("방금");
  });

  it("returns minutes for under an hour", () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    expect(relTime(Date.now() - 5 * 60_000)).toBe("5분 전");
  });

  it("returns hours for under a day", () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    expect(relTime(Date.now() - 3 * 60 * 60_000)).toBe("3시간 전");
  });
});
