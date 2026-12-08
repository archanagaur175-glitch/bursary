/**
 * Local crawl state for conditional GET.
 *
 * Phase 1 keeps validators and content hashes in `packages/pipeline/var/`, which
 * is git-ignored. The `source_documents` table takes over when the crawl job is
 * wired to Postgres; this file lets the fetcher be honest about `If-None-Match`
 * in the meantime.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

export interface DocumentState {
  url: string;
  etag: string | null;
  lastModified: string | null;
  contentHash: string;
  httpStatus: number;
  fetchedAt: string;
}

export type CrawlState = Record<string, DocumentState>;

export async function loadCrawlState(path: string): Promise<CrawlState> {
  try {
    const raw = await readFile(path, "utf8");
    const parsed = JSON.parse(raw) as unknown;
    if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("crawl state must be a JSON object");
    }
    return parsed as CrawlState;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return {};
    throw error;
  }
}

export async function saveCrawlState(path: string, state: CrawlState): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, `${JSON.stringify(state, null, 2)}\n`, "utf8");
}
