/**
 * Deletes the accounts created by the onboarding Playwright journey.
 *
 * Every run uses a unique `playwright-<timestamp>@example.org` address, so the
 * sign-up is always a new account; this script removes all of them, including
 * leftovers from an interrupted run. The user's profile, applications (with
 * tasks, notes and reminders), saved scholarships, saved filters (with digests)
 * and notifications all cascade from `"user"`, as do the auth tables.
 */
import { like } from "drizzle-orm";

import { createDatabase, user } from "../dist/index.js";

const { db, close } = createDatabase();

try {
  await db.delete(user).where(like(user.email, "playwright-%@example.org"));
} finally {
  await close();
}
