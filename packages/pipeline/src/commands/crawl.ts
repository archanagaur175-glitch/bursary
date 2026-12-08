import { resolve } from "node:path";

import {
  DEFAULT_CRAWL_STATE_PATH,
  CrawlRefusedError,
  crawlSource,
  formatCrawlOutcome,
  type CrawlOutcome,
} from "../crawl.js";
import { loadSourceRegistry } from "../sources.js";
import { baseDir } from "./args.js";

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
    } else if (
      arg.startsWith("--source=") ||
      arg.startsWith("--url=") ||
      arg.startsWith("--state=")
    ) {
      const [key, ...rest] = arg.split("=");
      args[(key ?? "").slice(2) as "source" | "url" | "state"] = rest.join("=");
    } else {
      throw new Error(`Unknown option: ${arg}`);
    }
  }
  return args;
}

export async function runCrawl(argv: readonly string[]): Promise<number> {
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

  const statePath = args.state ? resolve(baseDir(), args.state) : DEFAULT_CRAWL_STATE_PATH;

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
