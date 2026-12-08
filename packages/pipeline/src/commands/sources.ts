import { resolve } from "node:path";

import type { SourceRegistry } from "@bursary/schema";

import {
  DEFAULT_REGISTRY_PATH,
  formatRegistry,
  loadSourceRegistry,
  SourceRegistryError,
  summarizeRegistry,
} from "../sources.js";
import { baseDir, parseFileArgs } from "./args.js";

export async function runSources(argv: readonly string[]): Promise<number> {
  const args = parseFileArgs(argv);
  const path = args.file ? resolve(baseDir(), args.file) : DEFAULT_REGISTRY_PATH;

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
