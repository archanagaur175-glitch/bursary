/**
 * Host-routed extractor for the scheduled job.
 *
 * Approved sources live on distinct hosts with their own page shapes: the DAAD
 * scholarship database serves detail pages keyed by `?detail=`, while the
 * Edinburgh funding subsite serves Drupal <main> pages. The registry stays one
 * source definition per host, so routing by URL chooses the deterministic
 * reader without adding a source-specific column.
 */
import { DaadExtractor } from "./daad/index.js";
import { EdinburghExtractor } from "./edinburgh/index.js";
import type { DiscoverInput, ExtractInput, Extractor } from "./types.js";
import type { ScholarshipExtraction } from "@bursary/schema";

export function isDaadHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return host === "daad.de" || host.endsWith(".daad.de");
}

export function extractorForUrl(url: string): Extractor {
  let hostname: string;
  try {
    hostname = new URL(url).hostname;
  } catch {
    hostname = "";
  }
  return isDaadHost(hostname) ? new DaadExtractor() : new EdinburghExtractor();
}

export class RoutedExtractor implements Extractor {
  readonly name = "routed";

  discover(input: DiscoverInput): readonly string[] {
    const extractor = extractorForUrl(input.url);
    return extractor.discover?.(input) ?? [];
  }

  async extract(input: ExtractInput): Promise<ScholarshipExtraction[]> {
    return extractorForUrl(input.url).extract(input);
  }
}
