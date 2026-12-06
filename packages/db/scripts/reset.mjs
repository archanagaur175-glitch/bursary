/**
 * Destructive reset for local and CI databases.
 *
 * Drops the `public` and `drizzle` schemas, recreates the extensions and
 * replays every migration. It refuses to run when `NODE_ENV=production` unless
 * `ALLOW_DB_RESET=1` is set explicitly.
 */
import { existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

const packageDir = fileURLToPath(new URL("..", import.meta.url));
const repoRoot = fileURLToPath(new URL("../../../", import.meta.url));
const envPath = join(repoRoot, ".env");

if (!process.env.DATABASE_URL && existsSync(envPath)) {
  process.loadEnvFile(envPath);
}

const url = process.env.DATABASE_URL;

if (!url) {
  console.error("BLOCKED: DATABASE_URL is not set. Create .env from .env.example.");
  process.exit(2);
}

if (process.env.NODE_ENV === "production" && process.env.ALLOW_DB_RESET !== "1") {
  console.error("BLOCKED: refusing to reset a production database. Set ALLOW_DB_RESET=1 to override.");
  process.exit(2);
}

const needsSsl = /sslmode=require/i.test(url) || /neon\.tech/i.test(url);
const sql = postgres(url, {
  max: 1,
  connect_timeout: 15,
  onnotice: () => {},
  ...(needsSsl ? { ssl: "require" } : {}),
});

try {
  await sql`drop schema if exists public cascade`;
  await sql`drop schema if exists drizzle cascade`;
  await sql`create schema public`;
  await sql`create extension if not exists pg_trgm`;
  await sql`create extension if not exists vector`;
  await migrate(drizzle(sql), { migrationsFolder: join(packageDir, "migrations") });
  console.log("PASS: database reset and migrated");
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`FAIL: reset error: ${message.replace(/postgres(?:ql)?:\/\/\S+/gi, "[redacted]")}`);
  process.exitCode = 1;
} finally {
  await sql.end({ timeout: 5 });
}
