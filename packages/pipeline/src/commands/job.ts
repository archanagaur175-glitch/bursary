/**
 * `job` — the scheduled run over the approved registry.
 *
 * Cron (`.github/workflows/cron.yml`) invokes this daily. It uses the same
 * `DATABASE_URL` as migrations and review; a database failure prints the error
 * name only, because a driver message can carry the connection string.
 */
import { dateOnly } from "@bursary/schema";

import { createDatabase } from "@bursary/db";

import { EdinburghExtractor } from "../extract/edinburgh/index.js";
import { formatJobReport } from "../job/format.js";
import { runPipelineJob } from "../job/run.js";
import { loadSourceRegistry } from "../sources.js";

export const JOB_USAGE = "Usage: bursary-pipeline job [--today <YYYY-MM-DD>] [--json]";

interface JobArgs {
  today: string | null;
  json: boolean;
}

export function parseJobArgs(argv: readonly string[]): JobArgs {
  const args: JobArgs = { today: null, json: false };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === undefined) continue;
    if (arg === "--json") {
      args.json = true;
    } else if (arg === "--today") {
      const value = argv[index + 1] ?? null;
      if (value === null) throw new Error("Missing value for --today");
      args.today = value;
      index += 1;
    } else if (arg.startsWith("--today=")) {
      args.today = arg.slice("--today=".length);
    } else {
      throw new Error(`Unknown option: ${arg}`);
    }
  }
  return args;
}

export async function runJob(argv: readonly string[]): Promise<number> {
  let args: JobArgs;
  try {
    args = parseJobArgs(argv);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    console.error(JOB_USAGE);
    return 1;
  }

  if (args.today !== null && !dateOnly.safeParse(args.today).success) {
    console.error(`Invalid --today value: ${args.today} (expected YYYY-MM-DD)`);
    return 1;
  }

  let registry;
  try {
    registry = await loadSourceRegistry();
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    return 1;
  }

  let connection: ReturnType<typeof createDatabase>;
  try {
    connection = createDatabase();
  } catch (error) {
    console.error(error instanceof Error ? error.message : "Could not open the database.");
    return 1;
  }

  try {
    const result = await runPipelineJob({
      db: connection.db,
      registry,
      extractor: new EdinburghExtractor(),
      today: args.today ?? undefined,
    });

    if (args.json) {
      console.log(JSON.stringify(result, null, 2));
    } else {
      console.log(formatJobReport(result));
    }
    return 0;
  } catch (error) {
    console.error(
      `The pipeline job failed: ${error instanceof Error ? error.name : "unknown error"}.`,
    );
    return 1;
  } finally {
    await connection.close();
  }
}
