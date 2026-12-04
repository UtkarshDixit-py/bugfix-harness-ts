import { defineConfig } from "vitest/config";

// Only run the harness's own tests. The tiny buggy repos under evals/cases
// are fixtures for the eval runner and would fail if Vitest picked them up.
export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    exclude: ["evals/**", "node_modules/**"],
  },
});
