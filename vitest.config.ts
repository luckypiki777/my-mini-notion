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
    exclude: ["node_modules", ".next", "dist", ".specify"],
    css: true,
  },
});
