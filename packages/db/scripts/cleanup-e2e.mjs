/**
 * Deletes the accounts created by the onboarding Playwright journey.
 *
 * Every run uses a unique `playwright-<timestamp>@example.org` address, so the
 * sign-up is always a new account; this script removes all of them, including
 * leftovers from an interrupted run. Neither `profiles.user_id` nor
 * `applications.user_id` has a foreign key to `user.id`, so both go first; the
 * auth tables cascade from the user.
 */
import { inArray, like } from "drizzle-orm";

import { applications, createDatabase, profiles, savedFilters, user } from "../dist/index.js";

const { db, close } = createDatabase();

try {
  const rows = await db
    .select({ id: user.id })
    .from(user)
    .where(like(user.email, "playwright-%@example.org"));

  const ids = rows.map((row) => row.id);
  if (ids.length > 0) {
    // Digests cascade from a saved filter; applications cascade their tasks,
    // notes and reminders. The two user_id columns have no foreign key yet.
    await db.delete(savedFilters).where(inArray(savedFilters.user_id, ids));
    await db.delete(applications).where(inArray(applications.user_id, ids));
    await db.delete(profiles).where(inArray(profiles.user_id, ids));
    await db.delete(user).where(inArray(user.id, ids));
  }
} finally {
  await close();
}
