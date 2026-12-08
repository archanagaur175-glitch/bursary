import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

import { seedDatasetSchema } from "@bursary/schema";

import { formatSummary, summarizeDataset } from "../report.js";
import { baseDir } from "./args.js";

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

export async function runReport(argv: readonly string[]): Promise<number> {
  const args = parseReportArgs(argv);
  if (!args.dataset) {
    console.error("report requires --dataset <file>");
    return 1;
  }

  const path = resolve(baseDir(), args.dataset);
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
