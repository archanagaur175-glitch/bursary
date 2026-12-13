import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const run = promisify(execFile);
const root = fileURLToPath(new URL("../", import.meta.url));

/**
 * Removes the accounts the onboarding journey creates.
 *
 * The cleanup runs through `@bursary/db`, which owns the database dependency
 * and the `.env` lookup; this file only spawns it, so the e2e suite needs no
 * direct database import. `profiles.user_id`, `applications.user_id` and
 * `saved_filters.user_id` have no foreign key to `user.id` yet, so all three are
 * deleted explicitly before the user (whose auth tables cascade). The pattern
 * also clears accounts left behind by an interrupted earlier run.
 */
export default async function globalTeardown() {
  await run(process.execPath, ["packages/db/scripts/cleanup-e2e.mjs"], { cwd: root });
}
