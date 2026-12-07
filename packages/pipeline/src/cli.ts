#!/usr/bin/env node
/**
 * Sourcing pipeline CLI.
 *
 * `report` is implemented now because it only reads a validated seed file.
 * The fetching commands are deliberately refused until their Phase 1 tasks land;
 * a command must never look like it crawled something when it did not.
 */
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

import { seedDatasetSchema } from "@bursary/schema";

import { formatSummary, summarizeDataset } from "./report.js";

const USAGE = `Usage: bursary-pipeline <command> [options]

Commands:
  report --dataset <file> [--json]   Summarise a validated seed dataset
  crawl                              Not implemented until P1-T08
  extract                            Not implemented until P1-T09/T10
  verify                             Not implemented until P1-T13
  rollover                           Not implemented until P1-T14

Options:
  -h, --help                         Show this message
`;

const PENDING: Record<string, string> = {
  crawl: "P1-T08 (fetcher with robots, rate limits and conditional GET)",
  extract: "P1-T09/T10 (parsers and extractor)",
  verify: "P1-T13 (verification and confidence scoring)",
  rollover: "P1-T14 (rollover job and status machine)",
};

interface ReportArgs {
  dataset: string | null;
  json: boolean;
}

function parseReportArgs(argv: readonly string[]): ReportArgs {
  const args: ReportArgs = { dataset: null, json: false };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === undefined) continue;
    if (arg === "--json") {
      args.json = true;
    } else if (arg === "--dataset") {
      args.dataset = argv[index + 1] ?? null;
      index += 1;
    } else if (arg.startsWith("--dataset=")) {
      args.dataset = arg.slice("--dataset=".length);
    } else {
      throw new Error(`Unknown option: ${arg}`);
    }
  }
  return args;
}

async function report(argv: readonly string[]): Promise<number> {
  const args = parseReportArgs(argv);
  if (!args.dataset) {
    console.error("report requires --dataset <file>");
    return 1;
  }

  // pnpm runs a filtered script from the package directory; INIT_CWD keeps a
  // path typed at the repository root meaningful.
  const baseDir = process.env.INIT_CWD ?? process.cwd();
  const path = resolve(baseDir, args.dataset);
  const raw = JSON.parse(await readFile(path, "utf8")) as unknown;
  const parsed = seedDatasetSchema.safeParse(raw);

  if (!parsed.success) {
    console.error(`Dataset failed validation: ${path}`);
    for (const issue of parsed.error.issues) {
      console.error(`  ${issue.path.join(".") || "(root)"}: ${issue.message}`);
    }
    return 1;
  }

  const summary = summarizeDataset(parsed.data);
  if (args.json) {
    console.log(JSON.stringify(summary, null, 2));
  } else {
    console.log(formatSummary(summary));
  }
  return 0;
}

async function main(argv: readonly string[]): Promise<number> {
  const [command, ...rest] = argv;

  if (!command || command === "--help" || command === "-h") {
    console.log(USAGE);
    return command ? 0 : 1;
  }

  if (command === "report") return report(rest);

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
