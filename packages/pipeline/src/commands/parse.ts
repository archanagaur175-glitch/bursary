import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

import { formatParseReport, inspectDocument } from "../parse/inspect.js";
import { baseDir, parseFileArgs } from "./args.js";

export async function runParse(argv: readonly string[]): Promise<number> {
  const args = parseFileArgs(argv);
  if (!args.file) {
    console.error("parse requires --file <path>");
    return 1;
  }

  const path = resolve(baseDir(), args.file);
  const report = inspectDocument(await readFile(path, "utf8"));

  if (args.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(formatParseReport(path, report));
  }
  return 0;
}
