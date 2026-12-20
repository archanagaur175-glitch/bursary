/**
 * `job` — the scheduled run over the approved registry.
 *
 * Cron (`.github/workflows/cron.yml`) invokes this daily. It uses the same
 * `DATABASE_URL` as migrations and review; a database failure prints the error
 * name only, because a driver message can carry the connection string.
 *
 * A large crawl can be split across jobs with `--shard i/n` or narrowed with
 * `--source <slug>`; every run keeps the per-host rate limit and robots checks.
 */
import { dateOnly } from "@bursary/schema";

import { createDatabase } from "@bursary/db";

import { RoutedExtractor } from "../extract/registry.js";
import { formatJobReport } from "../job/format.js";
import { runPipelineJob } from "../job/run.js";
import {
  unavailableSourceSlugs,
  type CrawlShard,
} from "../job/selection.js";
import { loadSourceRegistry } from "../sources.js";

export const JOB_USAGE = [
  "Usage: bursary-pipeline job [options]",
  "",
  "  --today <YYYY-MM-DD>      Treat this day as today for rollover",
  "  --source <slug>           Crawl one approved source (repeatable)",
  "  --shard <index>/<count>   Crawl one 1-based shard of the approved sources",
  "  --max-pages <n>           Page cap per source for this run (1-10000)",
  "  --max-depth <n>           Discovery depth per source (0-20)",
  "  --json                    Print the full result as JSON",
].join("\n");

export const JOB_SHARD_MAX = 100;
export const JOB_MAX_PAGES_LIMIT = 10_000;
export const JOB_MAX_DEPTH_LIMIT = 20;

export interface JobArgs {
  today: string | null;
  json: boolean;
  sources: string[];
  shard: CrawlShard | null;
  maxPages: number | null;
  maxDepth: number | null;
}

function valueOf(
  argv: readonly string[],
  index: number,
  name: string,
): { value: string; next: number } {
  const arg = argv[index] ?? "";
  if (arg.startsWith(`${name}=`)) {
    return { value: arg.slice(name.length + 1), next: index };
  }
  const value = argv[index + 1] ?? null;
  if (value === null) throw new Error(`Missing value for ${name}`);
  return { value, next: index + 1 };
}

function parseInteger(value: string, name: string, min: number, max: number): number {
  if (!/^\d+$/.test(value)) throw new Error(`Invalid ${name} value: ${value}`);
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < min || parsed > max) {
    throw new Error(`Invalid ${name} value: ${value} (expected ${min}-${max})`);
  }
  return parsed;
}

export function parseShard(value: string): CrawlShard {
  const match = /^(\d+)\/(\d+)$/.exec(value);
  if (!match) throw new Error(`Invalid --shard value: ${value} (expected index/count)`);
  const index = parseInteger(match[1]!, "--shard index", 1, JOB_SHARD_MAX);
  const count = parseInteger(match[2]!, "--shard count", 1, JOB_SHARD_MAX);
  if (index > count) throw new Error(`Invalid --shard value: ${value} (index exceeds count)`);
  return { index, count };
}

export function parseJobArgs(argv: readonly string[]): JobArgs {
  const args: JobArgs = {
    today: null,
    json: false,
    sources: [],
    shard: null,
    maxPages: null,
    maxDepth: null,
  };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === undefined) continue;
    if (arg === "--json") {
      args.json = true;
    } else if (arg === "--today" || arg.startsWith("--today=")) {
      const parsed = valueOf(argv, index, "--today");
      args.today = parsed.value;
      index = parsed.next;
    } else if (arg === "--source" || arg.startsWith("--source=")) {
      const parsed = valueOf(argv, index, "--source");
      const slug = parsed.value.trim();
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
        throw new Error(`Invalid --source value: ${parsed.value}`);
      }
      if (!args.sources.includes(slug)) args.sources.push(slug);
      index = parsed.next;
    } else if (arg === "--shard" || arg.startsWith("--shard=")) {
      const parsed = valueOf(argv, index, "--shard");
      args.shard = parseShard(parsed.value);
      index = parsed.next;
    } else if (arg === "--max-pages" || arg.startsWith("--max-pages=")) {
      const parsed = valueOf(argv, index, "--max-pages");
      args.maxPages = parseInteger(parsed.value, "--max-pages", 1, JOB_MAX_PAGES_LIMIT);
      index = parsed.next;
    } else if (arg === "--max-depth" || arg.startsWith("--max-depth=")) {
      const parsed = valueOf(argv, index, "--max-depth");
      args.maxDepth = parseInteger(parsed.value, "--max-depth", 0, JOB_MAX_DEPTH_LIMIT);
      index = parsed.next;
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

  const unavailable = unavailableSourceSlugs(registry, args.sources);
  if (unavailable.length > 0) {
    console.error(`Unknown or unavailable source(s): ${unavailable.join(", ")}`);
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
      extractor: new RoutedExtractor(),
      sourceSlugs: args.sources.length > 0 ? args.sources : undefined,
      shard: args.shard,
      maxPages: args.maxPages ?? undefined,
      maxDepth: args.maxDepth ?? undefined,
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
