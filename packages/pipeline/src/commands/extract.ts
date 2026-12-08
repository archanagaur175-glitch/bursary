import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

import { dateOnly, seedDatasetSchema } from "@bursary/schema";

import type { DedupeIdentity } from "../dedupe/dedupe.js";
import { formatEndToEndReport, runEndToEnd, type PipelineDocument } from "../e2e/run.js";
import { MockExtractor, type MockPage } from "../extract/mock.js";
import { baseDir } from "./args.js";

interface ExtractArgs {
  document: string | null;
  candidates: string | null;
  url: string | null;
  source: string | null;
  today: string | null;
  checkedAt: string | null;
  existing: string | null;
  httpStatus: string | null;
  json: boolean;
}

const VALUE_FLAGS: Record<string, keyof Omit<ExtractArgs, "json">> = {
  "--document": "document",
  "--candidates": "candidates",
  "--url": "url",
  "--source": "source",
  "--today": "today",
  "--checked-at": "checkedAt",
  "--existing": "existing",
  "--http-status": "httpStatus",
};

function parseExtractArgs(argv: readonly string[]): ExtractArgs {
  const args: ExtractArgs = {
    document: null,
    candidates: null,
    url: null,
    source: null,
    today: null,
    checkedAt: null,
    existing: null,
    httpStatus: null,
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

function parseCandidates(raw: unknown, path: string): MockPage[] {
  if (!Array.isArray(raw)) {
    throw new Error(`Candidates file must be an array of pages: ${path}`);
  }
  return raw.map((page, index) => {
    const entry = page as { url?: unknown; items?: unknown };
    if (typeof entry.url !== "string" || !Array.isArray(entry.items)) {
      throw new Error(`Candidates page ${index} needs a url and an items array: ${path}`);
    }
    return { url: entry.url, items: entry.items } as MockPage;
  });
}

function identitiesOf(datasetPath: string, records: unknown): DedupeIdentity[] {
  const parsed = seedDatasetSchema.safeParse(records);
  if (!parsed.success) throw new Error(`Existing dataset failed validation: ${datasetPath}`);
  return parsed.data.map((record) => ({
    slug: record.slug,
    title: record.title,
    provider_name: record.provider_name,
    provider_country: record.provider_country,
    source_url: record.source_url,
  }));
}

export async function runExtract(argv: readonly string[]): Promise<number> {
  const args = parseExtractArgs(argv);
  if (!args.document || !args.candidates || !args.url || !args.source) {
    console.error(
      "extract requires --document <file> --candidates <file> --url <url> --source <slug>",
    );
    return 1;
  }

  const today = args.today ?? new Date().toISOString().slice(0, 10);
  if (!dateOnly.safeParse(today).success) {
    console.error(`--today must be an ISO date: ${today}`);
    return 1;
  }

  const documentPath = resolve(baseDir(), args.document);
  const candidatesPath = resolve(baseDir(), args.candidates);

  const body = await readFile(documentPath, "utf8");
  const pages = parseCandidates(
    JSON.parse(await readFile(candidatesPath, "utf8")) as unknown,
    candidatesPath,
  );

  const existing = args.existing
    ? identitiesOf(
        args.existing,
        JSON.parse(await readFile(resolve(baseDir(), args.existing), "utf8")) as unknown,
      )
    : [];

  const httpStatus = args.httpStatus === null ? 200 : Number.parseInt(args.httpStatus, 10);
  const document: PipelineDocument = {
    url: args.url,
    body,
    fetchedAt: today,
    httpStatus: Number.isFinite(httpStatus) ? httpStatus : 200,
  };

  const result = await runEndToEnd({
    extractor: new MockExtractor(pages),
    documents: [document],
    sourceSlug: args.source,
    checkedAt: args.checkedAt ?? new Date().toISOString(),
    today,
    existing,
  });

  if (args.json) {
    console.log(JSON.stringify({ today, ...result }, null, 2));
  } else {
    console.log(formatEndToEndReport(result, today));
  }

  return 0;
}
