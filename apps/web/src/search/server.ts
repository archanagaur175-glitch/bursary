import { createDatabase } from "@bursary/db";

/**
 * One connection pool per server process. The page only renders when a request
 * asks for it, so importing this module never opens a socket: `next build` and
 * the type checker stay database-free.
 */
let connection: ReturnType<typeof createDatabase> | null = null;

export function searchDatabase() {
  connection ??= createDatabase();
  return connection.db;
}
