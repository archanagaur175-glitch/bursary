import { describe, expect, it } from "vitest";

import {
  formatRegistry,
  loadSourceRegistry,
  parseSourceRegistry,
  summarizeRegistry,
  SourceRegistryError,
} from "./sources.js";

const userAgent =
  "BursaryBot/0.1 (+https://github.com/archanagaur175-glitch/bursary; scholarship verification)";

function definition(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    slug: "example-source",
    name: "Example Source",
    kind: "catalogue",
    tier: "A",
    country: null,
    base_url: "https://example.org/scholarships",
    robots_url: "https://example.org/robots.txt",
    tos_url: "https://example.org/terms",
    enabled: false,
    approval_status: "pending",
    approved_at: null,
    approved_by: null,
    robots_findings: "Fetched for the test.",
    tos_findings: "Reviewed for the test.",
    rate_limit_ms: 1000,
    user_agent: userAgent,
    discovery: "manual",
    notes: null,
    ...overrides,
  };
}

describe("source registry", () => {
  it("loads the three Phase 1 sources from the committed YAML", async () => {
    const sources = await loadSourceRegistry();

    expect(sources.map((source) => source.slug).sort()).toEqual([
      "daad-scholarship-database",
      "edinburgh-student-funding",
      "erasmus-mundus-catalogue",
    ]);
    expect(sources.map((source) => source.tier).sort()).toEqual(["A", "A", "B"]);
  });

  it("records the human sign-off on every source", async () => {
    const sources = await loadSourceRegistry();

    for (const source of sources) {
      expect(source.enabled).toBe(true);
      expect(source.approval_status).toBe("approved");
      expect(source.approved_at).toMatch(/^2026-12-07T/);
      expect(source.approved_by).toBe("archanagaur175-glitch");
      expect(source.robots_findings).toBeTruthy();
      expect(source.tos_findings).toBeTruthy();
      expect(source.rate_limit_ms).toBeGreaterThanOrEqual(1000);
      expect(source.user_agent).toContain("https://");
    }
  });

  it("refuses to enable a source whose approval is pending", () => {
    expect(() => parseSourceRegistry([definition({ enabled: true })])).toThrow(SourceRegistryError);
    expect(() => parseSourceRegistry([definition({ enabled: true })])).toThrow(
      /enabled|approval_status/,
    );
  });

  it("refuses duplicate slugs", () => {
    expect(() =>
      parseSourceRegistry([
        definition({ slug: "same-slug" }),
        definition({ slug: "same-slug", tier: "B" }),
      ]),
    ).toThrow(/unique/i);
  });

  it("rejects a rate limit below one request per second", () => {
    expect(() => parseSourceRegistry([definition({ rate_limit_ms: 250 })])).toThrow(
      SourceRegistryError,
    );
  });
});

describe("registry summary", () => {
  it("counts enabled, pending and per-tier sources", () => {
    const sources = parseSourceRegistry([
      definition(),
      definition({ slug: "second-source", tier: "B", enabled: true, approval_status: "approved" }),
      definition({ slug: "third-source", tier: "B", tos_findings: null }),
    ]);

    const summary = summarizeRegistry(sources);

    expect(summary.total).toBe(3);
    expect(summary.enabled).toBe(1);
    expect(summary.pending).toBe(2);
    expect(summary.byTier).toEqual({ A: 1, B: 2, C: 0 });
    expect(summary.withRobotsFindings).toBe(3);
    expect(summary.withTosFindings).toBe(2);
  });

  it("renders a table with the approved sources", async () => {
    const text = formatRegistry(await loadSourceRegistry());

    expect(text).toContain("Source registry: 3 sources");
    expect(text).toContain("3 enabled");
    expect(text).toMatch(/erasmus-mundus-catalogue\s+A\s+catalogue\s+-\s+yes\s+approved/);
    expect(text).toContain("Confirm the sign-off is recorded in STATUS.md.");
  });
});
