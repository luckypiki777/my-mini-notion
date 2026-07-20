import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "node:path";

// Vitest harness for the Next.js 15 / React 19 / TypeScript project.
// Mirrors the app's `@/*` path alias (see tsconfig.json) so tests import
// modules exactly as production code does.
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { "@": path.resolve(__dirname, ".") },
  },
  test: {
    // jsdom gives React Testing Library a DOM to render into.
    environment: "jsdom",
    // Allow describe/it/expect without imports, matching common RTL setups.
    globals: true,
    // Registers @testing-library/jest-dom matchers (see vitest.setup.ts).
    setupFiles: ["./vitest.setup.ts"],
    include: ["**/*.{test,spec}.{ts,tsx}"],
    exclude: [
      "**/node_modules/**",
      "**/.next/**",
      "**/dist/**",
      "**/.specify/**",
      "**/.claude/**",
    ],
    css: true,
    // lib/supabase.ts는 import 시점에 이 env를 요구한다. 실제 네트워크에 닿지 않는
    // 더미 값을 주입해, supabase 모듈을 모킹하지 않고 실제 코드를 렌더링한다.
    env: {
      NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "test-anon-key",
    },
  },
});
