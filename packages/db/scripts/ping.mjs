import { existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import postgres from "postgres";

const repoRoot = fileURLToPath(new URL("../../../", import.meta.url));
const envPath = join(repoRoot, ".env");

if (!process.env.DATABASE_URL && existsSync(envPath)) {
  process.loadEnvFile(envPath);
}

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  console.error("BLOCKED: DATABASE_URL is not set.");
  console.error("Copy .env.example to .env and provide DATABASE_URL. The value is never printed.");
  process.exit(2);
}

const needsSsl = /sslmode=require/i.test(databaseUrl) || /neon\.tech/i.test(databaseUrl);

const sql = postgres(databaseUrl, {
  max: 1,
  connect_timeout: 15,
  idle_timeout: 5,
  onnotice: () => {},
  ...(needsSsl ? { ssl: "require" } : {}),
});

try {
  const [server] = await sql`select version() as version`;
  const rows = await sql`
    select name
    from pg_available_extensions
    where name in ('pg_trgm', 'vector')
    order by name
  `;

  const available = new Set(rows.map((row) => row.name));
  const missing = ["pg_trgm", "vector"].filter((name) => !available.has(name));

  console.log("Bursary database check");
  console.log(`- server: ${server?.version ?? "unknown"}`);
  console.log(`- pg_trgm: ${available.has("pg_trgm") ? "available" : "MISSING"}`);
  console.log(`- vector: ${available.has("vector") ? "available" : "MISSING"}`);

  if (missing.length > 0) {
    console.error(`FAIL: missing extensions: ${missing.join(", ")}`);
    console.error(
      "Enable them in the database: CREATE EXTENSION IF NOT EXISTS pg_trgm; CREATE EXTENSION IF NOT EXISTS vector;",
    );
    process.exitCode = 1;
  } else {
    console.log("PASS");
  }
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  const safeMessage = message.replace(/postgres(?:ql)?:\/\/\S+/gi, "[redacted connection string]");
  console.error(`FAIL: could not query the database: ${safeMessage}`);
  process.exitCode = 1;
} finally {
  await sql.end({ timeout: 5 });
}
