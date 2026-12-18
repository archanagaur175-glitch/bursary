/**
 * Deletes the accounts created by the onboarding Playwright journey.
 *
 * Every run uses a unique `playwright-<timestamp>@example.org` address, so the
 * sign-up is always a new account; this script removes all of them, including
 * leftovers from an interrupted run. The user's profile, applications (with
 * tasks, notes and reminders), saved scholarships, saved filters (with digests)
 * and notifications all cascade from `"user"`, as do the auth tables.
 *
 * Rate-limit buckets are transient and not owned by a user, so they are cleared
 * too and the next run starts with a fresh budget.
 */
import { like } from "drizzle-orm";

import { createDatabase, rateLimits, user } from "../dist/index.js";

const { db, close } = createDatabase();

try {
  await db.delete(rateLimits);
  await db.delete(user).where(like(user.email, "playwright-%@example.org"));
} finally {
  await close();
}
