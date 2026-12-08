import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { defineConfig } from "drizzle-kit";

const repoRoot = fileURLToPath(new URL("../../", import.meta.url));
const envPath = `${repoRoot}.env`;

if (!process.env["DATABASE_URL"] && existsSync(envPath)) {
  process.loadEnvFile(envPath);
}

const url = process.env["DATABASE_URL"];

if (!url) {
  throw new Error(
    "DATABASE_URL is not set. Copy .env.example to .env before running drizzle-kit.",
  );
}

export default defineConfig({
  schema: "./src/schema/index.ts",
  out: "./migrations",
  dialect: "postgresql",
  dbCredentials: { url },
  strict: true,
  verbose: true,
});
