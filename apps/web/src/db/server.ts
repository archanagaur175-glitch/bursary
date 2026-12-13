import { createDatabase } from "@bursary/db";

/**
 * One connection pool per server process, shared by every server-side reader.
 *
 * The pool is created on first use, so importing this module never opens a
 * socket: `next build` and the type checker stay database-free.
 */
let connection: ReturnType<typeof createDatabase> | null = null;

export function serverDatabase() {
  connection ??= createDatabase();
  return connection.db;
}

export type ServerDatabase = ReturnType<typeof serverDatabase>;
