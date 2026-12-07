import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { formatParseReport, inspectDocument, isFeedDocument } from "./inspect.js";

const html = readFileSync(
  new URL("../../fixtures/jsonld/catalogue-page.html", import.meta.url),
  "utf8",
);
const rss = readFileSync(new URL("../../fixtures/rss/scholarships.xml", import.meta.url), "utf8");

describe("document inspection", () => {
  it("counts JSON-LD blocks, errors and scholarship nodes", () => {
    const report = inspectDocument(html);

    expect(report.jsonLd.blocks).toBe(2);
    expect(report.jsonLd.errors).toBe(1);
    expect(report.jsonLd.scholarships).toBe(1);
    expect(report.jsonLd.types).toContain("Scholarship");
    expect(report.feed.kind).toBe("unknown");
  });

  it("detects a feed document", () => {
    expect(isFeedDocument(rss)).toBe(true);
    expect(isFeedDocument(html)).toBe(false);

    const report = inspectDocument(rss);
    expect(report.feed.kind).toBe("rss");
    expect(report.feed.items).toBe(2);
    expect(report.jsonLd.blocks).toBe(0);
  });

  it("formats a human-readable report", () => {
    const text = formatParseReport("fixtures/page.html", inspectDocument(html));

    expect(text).toContain("JSON-LD: 2 block(s), 1 invalid, 1 scholarship node(s)");
    expect(text).toContain("Feed:    not an RSS or Atom document");
  });
});
