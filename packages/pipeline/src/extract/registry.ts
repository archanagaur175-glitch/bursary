/**
 * Host-routed extractor for the scheduled job.
 *
 * Approved sources live on distinct hosts with their own page shapes: the DAAD
 * scholarship database serves detail pages keyed by `?detail=`, the Edinburgh
 * funding subsite serves Drupal <main> pages, and configured generic hosts
 * carry their selectors in a per-host config (CR-17). The registry stays one
 * source definition per host, so routing by URL chooses the reader without
 * adding a source-specific column; no generic host is enabled before its
 * robots.txt and ToS findings are signed off.
 */
import { GENERIC_HOST_CONFIGS, configForUrl, type GenericHostConfig } from "./generic/config.js";
import { GenericHtmlExtractor, type GenericExtractorOptions } from "./generic/index.js";
import { DaadExtractor } from "./daad/index.js";
import { EdinburghExtractor } from "./edinburgh/index.js";
import type { DiscoverInput, ExtractInput, Extractor } from "./types.js";
import type { ScholarshipExtraction } from "@bursary/schema";

export function isDaadHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return host === "daad.de" || host.endsWith(".daad.de");
}

export function isEdinburghHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return host === "registryservices.ed.ac.uk" || host === "www.ed.ac.uk";
}

export interface ExtractorRoutingOptions {
  /** Override the enabled generic host configs (tests); defaults to the approved registry. */
  configs?: readonly GenericHostConfig[];
  /** Override the committed country reference; mostly for tests. */
  countries?: GenericExtractorOptions["countries"];
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return "";
  }
}

export function extractorForUrl(url: string, options: ExtractorRoutingOptions = {}): Extractor {
  const hostname = hostOf(url);
  if (isDaadHost(hostname)) return new DaadExtractor();
  if (isEdinburghHost(hostname)) {
    return new EdinburghExtractor({ countries: options.countries });
  }
  const config = configForUrl(url, options.configs ?? GENERIC_HOST_CONFIGS);
  if (config) return new GenericHtmlExtractor(config, { countries: options.countries });
  return new EdinburghExtractor({ countries: options.countries });
}

export class RoutedExtractor implements Extractor {
  readonly name = "routed";
  private readonly options: ExtractorRoutingOptions;

  constructor(options: ExtractorRoutingOptions = {}) {
    this.options = options;
  }

  discover(input: DiscoverInput): readonly string[] {
    const extractor = extractorForUrl(input.url, this.options);
    return extractor.discover?.(input) ?? [];
  }

  async extract(input: ExtractInput): Promise<ScholarshipExtraction[]> {
    return extractorForUrl(input.url, this.options).extract(input);
  }
}
