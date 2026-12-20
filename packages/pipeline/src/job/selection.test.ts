import { describe, expect, it } from "vitest";

import { sourceDefinitionSchema, type SourceDefinition } from "@bursary/schema";

import {
  approvedSources,
  selectCrawlSources,
  sourceInShard,
  unavailableSourceSlugs,
} from "./selection.js";

function source(slug: string, overrides: Partial<SourceDefinition> = {}): SourceDefinition {
  return sourceDefinitionSchema.parse({
    slug,
    name: `Source ${slug}`,
    kind: "catalogue",
    tier: "A",
    country: null,
    base_url: `https://${slug}.example/scholarships`,
    robots_url: null,
    tos_url: null,
    enabled: true,
    approval_status: "approved",
    approved_at: "2026-12-07T12:00:00Z",
    approved_by: "archanagaur175-glitch",
    robots_findings: "allowed",
    tos_findings: "allowed",
    rate_limit_ms: 1000,
    user_agent: "BursaryBot/0.1 (+https://example.org; test)",
    discovery: "manual",
    notes: null,
    ...overrides,
  });
}

describe("crawl source selection", () => {
  const registry = [
    source("zeta-source"),
    source("alpha-source"),
    source("pending-source", { approval_status: "pending", enabled: false }),
    source("disabled-source", { enabled: false }),
    source("beta-source"),
  ];

  it("keeps only enabled approved sources in slug order", () => {
    expect(approvedSources(registry).map((entry) => entry.slug)).toEqual([
      "alpha-source",
      "beta-source",
      "zeta-source",
    ]);
  });

  it("filters by requested slugs and ignores unavailable ones", () => {
    expect(
      selectCrawlSources(registry, { sourceSlugs: ["zeta-source", "pending-source"] }).map(
        (entry) => entry.slug,
      ),
    ).toEqual(["zeta-source"]);
    expect(unavailableSourceSlugs(registry, ["zeta-source", "pending-source", "missing"])).toEqual([
      "pending-source",
      "missing",
    ]);
  });

  it("splits approved sources into non-overlapping shards", () => {
    const shards = [1, 2, 3].map((index) =>
      selectCrawlSources(registry, { shard: { index, count: 3 } }).map((entry) => entry.slug),
    );
    expect(shards).toEqual([["alpha-source"], ["beta-source"], ["zeta-source"]]);
    expect(shards.flat().sort()).toEqual(["alpha-source", "beta-source", "zeta-source"]);
  });

  it("assigns positions round-robin and rejects an out-of-range shard", () => {
    expect(sourceInShard(0, { index: 1, count: 2 })).toBe(true);
    expect(sourceInShard(1, { index: 1, count: 2 })).toBe(false);
    expect(sourceInShard(3, { index: 2, count: 2 })).toBe(true);
    expect(
      selectCrawlSources(registry, {
        sourceSlugs: ["alpha-source", "beta-source"],
        shard: { index: 2, count: 2 },
      }).map((entry) => entry.slug),
    ).toEqual(["beta-source"]);
  });
});
