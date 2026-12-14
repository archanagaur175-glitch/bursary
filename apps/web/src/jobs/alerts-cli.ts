/**
 * Entry point bundled by `apps/web/scripts/alerts-job.mjs` for cron.
 *
 * The web package is TypeScript-only and Node cannot run extensionless imports,
 * so esbuild flattens this entry into `apps/web/.jobs/alerts.mjs` (git-ignored)
 * with workspace packages left external. Only the error name is logged.
 */
import { createDatabase } from "@bursary/db";

import { selectMailer } from "../mail/mailer";
import { siteUrl } from "../site";
import { runAlertsJob } from "./alerts";

async function main(): Promise<number> {
  let connection: ReturnType<typeof createDatabase>;
  try {
    connection = createDatabase();
  } catch (error) {
    console.error(error instanceof Error ? error.message : "Could not open the database.");
    return 1;
  }

  try {
    const result = await runAlertsJob(connection.db, selectMailer(), {
      now: new Date(),
      origin: siteUrl(),
    });
    const { reminders, digests } = result;
    console.log(
      `Reminders: due ${reminders.due}, sent ${reminders.sent}, failed ${reminders.failed}`,
    );
    console.log(
      `Digests:   filters ${digests.filters}, sent ${digests.sent}, skipped ${digests.skipped}, failed ${digests.failed}`,
    );
    return reminders.failed > 0 || digests.failed > 0 ? 1 : 0;
  } catch (error) {
    console.error(
      `The alerts job failed: ${error instanceof Error ? error.name : "unknown error"}.`,
    );
    return 1;
  } finally {
    await connection.close();
  }
}

process.exitCode = await main();
