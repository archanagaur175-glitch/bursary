import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

import { baseDir } from "./args.js";
import { htmlToText } from "../verify/page-text.js";
import { formatVerificationReport, verifyAndScore } from "../verify/scoring.js";

interface VerifyArgs {
  extraction: string | null;
  page: string | null;
  source: string | null;
  checkedAt: string | null;
  httpStatus: string | null;
  contentHash: string | null;
  json: boolean;
}

const VALUE_FLAGS = new Set([
  "--extraction",
  "--page",
  "--source",
  "--checked-at",
  "--http-status",
  "--content-hash",
]);

const KEY_BY_FLAG: Record<string, keyof Omit<VerifyArgs, "json">> = {
  "--extraction": "extraction",
  "--page": "page",
  "--source": "source",
  "--checked-at": "checkedAt",
  "--http-status": "httpStatus",
  "--content-hash": "contentHash",
};

function parseVerifyArgs(argv: readonly string[]): VerifyArgs {
  const args: VerifyArgs = {
    extraction: null,
    page: null,
    source: null,
    checkedAt: null,
    httpStatus: null,
    contentHash: null,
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
    if (!VALUE_FLAGS.has(flag)) throw new Error(`Unknown option: ${arg}`);

    const value = inline ?? argv[index + 1] ?? null;
    if (inline === null) index += 1;
    args[KEY_BY_FLAG[flag]!] = value;
  }

  return args;
}

export async function runVerify(argv: readonly string[]): Promise<number> {
  const args = parseVerifyArgs(argv);
  if (!args.extraction || !args.page || !args.source) {
    console.error("verify requires --extraction <file> --page <file> --source <slug>");
    return 1;
  }

  const extraction = JSON.parse(
    await readFile(resolve(baseDir(), args.extraction), "utf8"),
  ) as unknown;
  const page = await readFile(resolve(baseDir(), args.page), "utf8");
  const httpStatus = args.httpStatus === null ? null : Number.parseInt(args.httpStatus, 10);

  const report = verifyAndScore({
    extraction,
    pageText: htmlToText(page),
    sourceSlug: args.source,
    checkedAt: args.checkedAt ?? new Date().toISOString(),
    httpStatus: Number.isFinite(httpStatus) ? httpStatus : null,
    contentHash: args.contentHash,
  });

  if (args.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(formatVerificationReport(report));
  }

  return report.ok ? 0 : 1;
}
