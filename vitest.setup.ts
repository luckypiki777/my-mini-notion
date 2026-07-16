// Extends Vitest's `expect` with @testing-library/jest-dom matchers
// (e.g. toBeInTheDocument, toHaveTextContent). Imported by every test run
// via `setupFiles` in vitest.config.ts.
import "@testing-library/jest-dom/vitest";
import { vi } from "vitest";

// @testing-library/dom은 전역 `jest`가 있을 때만 페이크 타이머를 감지해
// waitFor/asyncWrapper에서 타이머를 전진시킨다. vitest의 vi로 매핑하지 않으면
// vi.useFakeTimers() 중 user-event/waitFor가 영원히 멈춘다.
(globalThis as { jest?: { advanceTimersByTime: (ms: number) => void } }).jest = {
  advanceTimersByTime: (ms: number) => {
    vi.advanceTimersByTime(ms);
  },
};

// The Supabase client (lib/supabase.ts) requires these at module load.
// Tests never hit the network — getSession() only reads local storage.
process.env.NEXT_PUBLIC_SUPABASE_URL ??= "http://localhost:54321";
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??= "test-anon-key";
