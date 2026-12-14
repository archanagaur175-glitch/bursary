#!/usr/bin/env node
/**
 * Sourcing pipeline CLI.
 *
 * Commands live in `commands/` so each one stays small and testable. A command
 * that is not implemented yet exits with status 2 instead of pretending to run.
 */
import { runCrawl } from "./commands/crawl.js";
import { runExtract } from "./commands/extract.js";
import { runJob } from "./commands/job.js";
import { runParse } from "./commands/parse.js";
import { runReport } from "./commands/report.js";
import { runReview } from "./commands/review.js";
import { runRollover } from "./commands/rollover.js";
import { runSources } from "./commands/sources.js";
import { runVerify } from "./commands/verify.js";

const USAGE = `Usage: bursary-pipeline <command> [options]

Commands:
  report --dataset <file> [--json]   Summarise a validated seed dataset
  sources [--file <path>] [--json]   Validate and list the source registry
  crawl --source <slug> [--url <url>] [--state <file>] [--json]
                                     Fetch one approved source document
  parse --file <path> [--json]       Inspect a fetched page for JSON-LD and feeds
  verify --extraction <file> --page <file> --source <slug> [--json]
                                     Verify claims and emit a verification event
  rollover --dataset <file> [--today <date>] [--out <file>] [--cycles <file>] [--json]
                                     Close passed cycles and project the next one
  extract --document <file> --candidates <file> --url <url> --source <slug> [--json]
                                     Run the offline extract → verify → dedupe → rollover chain
  review list [--status <pending|approved|rejected|merged|all>] [--reason <reason>]
              [--limit <1-200>] [--json]
                                     List review-queue rows, newest first
  review resolve --id <uuid> --decision <approve|reject|merge> [--notes <text>]
              [--actor <name>] [--json]
                                     Record a decision for one pending row
  job [--today <YYYY-MM-DD>] [--json]
                                     Crawl, verify, record and roll over the catalogue

Options:
  -h, --help                         Show this message
`;

async function main(argv: readonly string[]): Promise<number> {
  const [command, ...rest] = argv;

  if (!command || command === "--help" || command === "-h") {
    console.log(USAGE);
    return command ? 0 : 1;
  }

  if (command === "report") return runReport(rest);
  if (command === "sources") return runSources(rest);
  if (command === "parse") return runParse(rest);
  if (command === "crawl") return runCrawl(rest);
  if (command === "verify") return runVerify(rest);
  if (command === "rollover") return runRollover(rest);
  if (command === "extract") return runExtract(rest);
  if (command === "review") return runReview(rest);
  if (command === "job") return runJob(rest);

  console.error(`Unknown command: ${command}`);
  console.error(USAGE);
  return 1;
}

try {
  process.exitCode = await main(process.argv.slice(2));
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
