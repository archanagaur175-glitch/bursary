/**
 * Apply migrations after ensuring the required extensions exist.
 *
 * `pg_trgm` powers fuzzy title matching and `vector` stores embeddings, so both
 * must be present before the first table is created. The connection string is
 * never printed.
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

const needsSsl = /sslmode=require/i.test(url) || /neon\.tech/i.test(url);
const sql = postgres(url, {
  max: 1,
  connect_timeout: 15,
  onnotice: () => {},
  ...(needsSsl ? { ssl: "require" } : {}),
});

try {
  await sql`create extension if not exists pg_trgm`;
  await sql`create extension if not exists vector`;
  await migrate(drizzle(sql), { migrationsFolder: join(packageDir, "migrations") });
  console.log("PASS: migrations applied");
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`FAIL: migration error: ${message.replace(/postgres(?:ql)?:\/\/\S+/gi, "[redacted]")}`);
  process.exitCode = 1;
} finally {
  await sql.end({ timeout: 5 });
}
