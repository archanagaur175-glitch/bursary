/**
 * Extractor boundary.
 *
 * An extractor turns one fetched page into zero or more candidate awards. It
 * returns candidates only: nothing here decides whether a claim is true. The
 * evidence verifier does that, against the same page text.
 */
import type { ScholarshipExtraction } from "@bursary/schema";

export interface ExtractInput {
  /** Final URL of the fetched document. */
  url: string;
  /** Raw body, as returned by the fetcher. */
  body: string;
  /** Visible text of `body`, used later for evidence checks. */
  pageText: string;
  /** Fetch date as `YYYY-MM-DD`. */
  fetchedAt: string;
}

export interface Extractor {
  /** Stable name recorded with the extraction result. */
  readonly name: string;
  extract(input: ExtractInput): Promise<ScholarshipExtraction[]>;
}
