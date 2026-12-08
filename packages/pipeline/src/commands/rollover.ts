import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

import { dateOnly, seedDatasetSchema } from "@bursary/schema";

import { formatRolloverReport, rolloverDataset } from "../rollover/job.js";
import { baseDir } from "./args.js";

interface RolloverArgs {
  dataset: string | null;
  today: string | null;
  out: string | null;
  cycles: string | null;
  json: boolean;
}

const VALUE_FLAGS: Record<string, keyof Omit<RolloverArgs, "json">> = {
  "--dataset": "dataset",
  "--today": "today",
  "--out": "out",
  "--cycles": "cycles",
};

function parseRolloverArgs(argv: readonly string[]): RolloverArgs {
  const args: RolloverArgs = {
    dataset: null,
    today: null,
    out: null,
    cycles: null,
    json: false,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === undefined) continue;
    if (arg === "--json") {
      args.json = true;
      continue;
    }

    const equals = arg.indexOf("=");
    const flag = equals >= 0 ? arg.slice(0, equals) : arg;
    const inline = equals >= 0 ? arg.slice(equals + 1) : null;
    const key = VALUE_FLAGS[flag];
    if (!key) throw new Error(`Unknown option: ${arg}`);

    args[key] = inline ?? argv[index + 1] ?? null;
    if (inline === null) index += 1;
  }

  return args;
}

export async function runRollover(argv: readonly string[]): Promise<number> {
  const args = parseRolloverArgs(argv);
  if (!args.dataset) {
    console.error("rollover requires --dataset <file>");
    return 1;
  }

  const today = args.today ?? new Date().toISOString().slice(0, 10);
  if (!dateOnly.safeParse(today).success) {
    console.error(`--today must be an ISO date: ${today}`);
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

  const result = rolloverDataset(parsed.data, { today });

  if (args.out) {
    await writeFile(resolve(baseDir(), args.out), `${JSON.stringify(result.records, null, 2)}\n`);
  }
  if (args.cycles) {
    await writeFile(
      resolve(baseDir(), args.cycles),
      `${JSON.stringify(result.cycles, null, 2)}\n`,
    );
  }

  if (args.json) {
    console.log(JSON.stringify({ today, ...result }, null, 2));
  } else {
    console.log(formatRolloverReport(result, today));
    if (args.out) console.log(`\nRolled dataset written to ${args.out}`);
    if (args.cycles) console.log(`Cycle drafts written to ${args.cycles}`);
  }

  return 0;
}
