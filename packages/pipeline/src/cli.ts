#!/usr/bin/env node
/**
 * Sourcing pipeline CLI.
 *
 * Commands live in `commands/` so each one stays small and testable. A command
 * that is not implemented yet exits with status 2 instead of pretending to run.
 */
import { runCrawl } from "./commands/crawl.js";
import { runParse } from "./commands/parse.js";
import { runReport } from "./commands/report.js";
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
  extract                            Not implemented until P1-T15

Options:
  -h, --help                         Show this message
`;

const PENDING: Record<string, string> = {
  extract: "P1-T15 (offline fixture end-to-end)",
};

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

  const pending = PENDING[command];
  if (pending) {
    console.error(`${command} is not implemented yet; it lands in ${pending}.`);
    return 2;
  }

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
