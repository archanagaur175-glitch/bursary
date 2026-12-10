/**
 * Database client factory.
 *
 * The connection string is read from the environment or the repository's
 * untracked `.env`. It is never logged, echoed or included in errors.
 */
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import * as schema from "./schema/index.js";

// Assembled from parts: a literal relative URL here is scanned by Turbopack as
// an asset/import reference and fails the web app's build.
const repoRoot = fileURLToPath(new URL(["..", "..", "..", ""].join("/"), import.meta.url));
const envPath = `${repoRoot}.env`;

let envLoaded = false;

function loadEnvOnce(): void {
  if (envLoaded) return;
  envLoaded = true;
  if (!process.env["DATABASE_URL"] && existsSync(envPath)) {
    process.loadEnvFile(envPath);
  }
}

export function requireDatabaseUrl(): string {
  loadEnvOnce();
  const url = process.env["DATABASE_URL"];
  if (!url) {
    throw new Error(
      "DATABASE_URL is not set. Copy .env.example to .env and provide the connection string.",
    );
  }
  return url;
}

export function createDatabase(url: string = requireDatabaseUrl()) {
  const needsSsl = /sslmode=require/i.test(url) || /neon\.tech/i.test(url);

  const sql = postgres(url, {
    max: 10,
    connect_timeout: 15,
    idle_timeout: 20,
    prepare: false,
    onnotice: () => {},
    ...(needsSsl ? { ssl: "require" as const } : {}),
  });

  const db = drizzle(sql, { schema });

  return {
    db,
    sql,
    close: () => sql.end({ timeout: 5 }),
  };
}

export type Database = ReturnType<typeof createDatabase>;
