// Extends Vitest's `expect` with @testing-library/jest-dom matchers
// (e.g. toBeInTheDocument, toHaveTextContent). Imported by every test run
// via `setupFiles` in vitest.config.ts.
import "@testing-library/jest-dom/vitest";

// The Supabase client (lib/supabase.ts) requires these at module load.
// Tests never hit the network — getSession() only reads local storage.
process.env.NEXT_PUBLIC_SUPABASE_URL ??= "http://localhost:54321";
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??= "test-anon-key";
