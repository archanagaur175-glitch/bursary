/**
 * Deletes the accounts created by the onboarding Playwright journey.
 *
 * Every run uses a unique `playwright-<timestamp>@example.org` address, so the
 * sign-up is always a new account; this script removes all of them, including
 * leftovers from an interrupted run. `profiles.user_id` has no foreign key to
 * `user.id`, so the profile row goes first; the auth tables cascade from the
 * user.
 */
import { inArray, like } from "drizzle-orm";

import { createDatabase, profiles, user } from "../dist/index.js";

const { db, close } = createDatabase();

try {
  const rows = await db
    .select({ id: user.id })
    .from(user)
    .where(like(user.email, "playwright-%@example.org"));

  const ids = rows.map((row) => row.id);
  if (ids.length > 0) {
    await db.delete(profiles).where(inArray(profiles.user_id, ids));
    await db.delete(user).where(inArray(user.id, ids));
  }
} finally {
  await close();
}
