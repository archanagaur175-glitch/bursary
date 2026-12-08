/**
 * `MockExtractor` — the only extractor in Phase 1 (CR-5).
 *
 * It replays hand-checked candidates for known URLs, which keeps the offline
 * end-to-end test deterministic and proves the extractor boundary before a
 * real parser exists. It never invents a candidate for an unknown page.
 */
import type { ScholarshipExtraction } from "@bursary/schema";

import type { ExtractInput, Extractor } from "./types.js";

export interface MockPage {
  url: string;
  items: ScholarshipExtraction[];
}

export class MockExtractor implements Extractor {
  readonly name = "mock";

  private readonly pages: Map<string, ScholarshipExtraction[]>;

  constructor(pages: readonly MockPage[]) {
    this.pages = new Map(pages.map((page) => [page.url, page.items]));
  }

  async extract(input: ExtractInput): Promise<ScholarshipExtraction[]> {
    const items = this.pages.get(input.url);
    return items ? structuredClone(items) : [];
  }
}
