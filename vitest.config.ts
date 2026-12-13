import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

export default defineConfig({
  // Route handlers and server actions import through the app's `@/` alias; the
  // authorization tests exercise those modules directly, so Vitest needs the
  // same mapping the Next build uses.
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./apps/web", import.meta.url)),
    },
  },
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
