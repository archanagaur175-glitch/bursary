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

import { seedDatasetSchema, type SourceRegistry } from "@bursary/schema";

import { formatSummary, summarizeDataset } from "./report.js";
import { formatParseReport, inspectDocument } from "./parse/inspect.js";
import {
  DEFAULT_CRAWL_STATE_PATH,
  CrawlRefusedError,
  crawlSource,
  formatCrawlOutcome,
  type CrawlOutcome,
} from "./crawl.js";
import {
  DEFAULT_REGISTRY_PATH,
  formatRegistry,
  loadSourceRegistry,
  SourceRegistryError,
  summarizeRegistry,
} from "./sources.js";

const USAGE = `Usage: bursary-pipeline <command> [options]

Commands:
  report --dataset <file> [--json]   Summarise a validated seed dataset
  sources [--file <path>] [--json]   Validate and list the source registry
  crawl --source <slug> [--url <url>] [--state <file>] [--json]
                                     Fetch one approved source document
  parse --file <path> [--json]       Inspect a fetched page for JSON-LD and feeds
  extract                            Not implemented until P1-T10
  verify                             Not implemented until P1-T13
  rollover                           Not implemented until P1-T14

Options:
  -h, --help                         Show this message
`;

const PENDING: Record<string, string> = {
  extract: "P1-T10 (extractor and evidence verifier)",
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

interface FileArgs {
  file: string | null;
  json: boolean;
}

function parseFileArgs(argv: readonly string[]): FileArgs {
  const args: FileArgs = { file: null, json: false };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === undefined) continue;
    if (arg === "--json") {
      args.json = true;
    } else if (arg === "--file") {
      args.file = argv[index + 1] ?? null;
      index += 1;
    } else if (arg.startsWith("--file=")) {
      args.file = arg.slice("--file=".length);
    } else {
      throw new Error(`Unknown option: ${arg}`);
    }
  }
  return args;
}

async function sources(argv: readonly string[]): Promise<number> {
  const args = parseFileArgs(argv);
  const baseDir = process.env.INIT_CWD ?? process.cwd();
  const path = args.file ? resolve(baseDir, args.file) : DEFAULT_REGISTRY_PATH;

  let registry: SourceRegistry;
  try {
    registry = await loadSourceRegistry(path);
  } catch (error) {
    if (error instanceof SourceRegistryError) {
      console.error(`${error.message}\n  file: ${path}`);
      return 1;
    }
    throw error;
  }

  if (args.json) {
    console.log(
      JSON.stringify({ path, summary: summarizeRegistry(registry), sources: registry }, null, 2),
    );
  } else {
    console.log(formatRegistry(registry));
  }
  return 0;
}

async function parseDocument(argv: readonly string[]): Promise<number> {
  const args = parseFileArgs(argv);
  if (!args.file) {
    console.error("parse requires --file <path>");
    return 1;
  }

  const baseDir = process.env.INIT_CWD ?? process.cwd();
  const path = resolve(baseDir, args.file);
  const report = inspectDocument(await readFile(path, "utf8"));

  if (args.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(formatParseReport(path, report));
  }
  return 0;
}

interface CrawlArgs {
  source: string | null;
  url: string | null;
  state: string | null;
  json: boolean;
}

function parseCrawlArgs(argv: readonly string[]): CrawlArgs {
  const args: CrawlArgs = { source: null, url: null, state: null, json: false };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === undefined) continue;
    if (arg === "--json") {
      args.json = true;
    } else if (arg === "--source" || arg === "--url" || arg === "--state") {
      const value = argv[index + 1] ?? null;
      args[arg.slice(2) as "source" | "url" | "state"] = value;
      index += 1;
    } else if (arg.startsWith("--source=") || arg.startsWith("--url=") || arg.startsWith("--state=")) {
      const [key, ...rest] = arg.split("=");
      args[(key ?? "").slice(2) as "source" | "url" | "state"] = rest.join("=");
    } else {
      throw new Error(`Unknown option: ${arg}`);
    }
  }
  return args;
}

async function crawl(argv: readonly string[]): Promise<number> {
  const args = parseCrawlArgs(argv);
  if (!args.source) {
    console.error("crawl requires --source <slug>");
    return 1;
  }

  const registry = await loadSourceRegistry();
  const source = registry.find((entry) => entry.slug === args.source);
  if (!source) {
    console.error(`Unknown source: ${args.source}`);
    console.error(`Known sources: ${registry.map((entry) => entry.slug).join(", ")}`);
    return 1;
  }

  const baseDir = process.env.INIT_CWD ?? process.cwd();
  const statePath = args.state ? resolve(baseDir, args.state) : DEFAULT_CRAWL_STATE_PATH;

  let outcome: CrawlOutcome;
  try {
    outcome = await crawlSource({
      source,
      statePath,
      url: args.url ?? undefined,
    });
  } catch (error) {
    if (error instanceof CrawlRefusedError) {
      console.error(error.message);
      return 1;
    }
    throw error;
  }

  if (args.json) {
    console.log(JSON.stringify(outcome, null, 2));
  } else {
    console.log(formatCrawlOutcome(outcome));
  }

  const ok =
    outcome.error === null &&
    outcome.status !== null &&
    ((outcome.status >= 200 && outcome.status < 300) || outcome.status === 304);
  return ok ? 0 : 1;
}

async function main(argv: readonly string[]): Promise<number> {
  const [command, ...rest] = argv;

  if (!command || command === "--help" || command === "-h") {
    console.log(USAGE);
    return command ? 0 : 1;
  }

  if (command === "report") return report(rest);
  if (command === "sources") return sources(rest);
  if (command === "parse") return parseDocument(rest);
  if (command === "crawl") return crawl(rest);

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
