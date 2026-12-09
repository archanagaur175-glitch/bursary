import { defineConfig } from "vitest/config";

export default defineConfig({
  // The app's tsconfig keeps `jsx: preserve` for Next; tests need JSX compiled.
  oxc: { jsx: { runtime: "automatic" } },
  test: {
    include: [
      "tests/**/*.test.{ts,tsx}",
      "packages/*/src/**/*.test.{ts,tsx}",
      "apps/*/src/**/*.test.{ts,tsx}",
    ],
    environment: "node",
  },
});
