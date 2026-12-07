import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import {
  extractJsonLdScripts,
  findNodesByType,
  jsonLdNodes,
  jsonLdTypes,
  nodeTypes,
  parseJsonLdBlocks,
  typeName,
} from "./jsonld.js";

const fixture = readFileSync(
  new URL("../../fixtures/jsonld/catalogue-page.html", import.meta.url),
  "utf8",
);

describe("JSON-LD extraction", () => {
  it("finds every ld+json script and keeps page order", () => {
    const scripts = extractJsonLdScripts(fixture);

    expect(scripts).toHaveLength(2);
    expect(scripts[0]).toContain('"@graph"');
    expect(scripts[1]).toBe('{ "broken":');
  });

  it("parses valid blocks and reports a malformed block instead of throwing", () => {
    const blocks = parseJsonLdBlocks(fixture);

    expect(blocks).toHaveLength(2);
    expect(blocks[0]?.error).toBeNull();
    expect(blocks[0]?.value).toMatchObject({ "@context": "https://schema.org" });
    expect(blocks[1]?.value).toBeNull();
    expect(blocks[1]?.error).toBeTruthy();
  });

  it("returns no blocks for a page without JSON-LD", () => {
    expect(parseJsonLdBlocks("<html><body>plain</body></html>")).toEqual([]);
  });

  it("tolerates HTML comments and a CDATA wrapper", () => {
    const html = [
      "<script type=\"application/ld+json\">",
      "<!--/*<![CDATA[*/",
      '{ "@type": "Scholarship", "name": "Wrapped" }',
      "/*]]>*/-->",
      "</script>",
    ].join("\n");

    const blocks = parseJsonLdBlocks(html);

    expect(blocks).toHaveLength(1);
    expect(blocks[0]?.value).toMatchObject({ name: "Wrapped" });
  });

  it("decodes an HTML-escaped payload", () => {
    const html =
      '<script type="application/ld+json">{ &quot;@type&quot;: &quot;Scholarship&quot; }</script>';

    const blocks = parseJsonLdBlocks(html);

    expect(blocks[0]?.error).toBeNull();
    expect(blocks[0]?.value).toEqual({ "@type": "Scholarship" });
  });
});

describe("JSON-LD nodes", () => {
  const blocks = parseJsonLdBlocks(fixture);

  it("expands @graph and nested objects", () => {
    const nodes = jsonLdNodes(blocks);

    const names = nodes.map((node) => node.value.name).filter((name) => typeof name === "string");
    expect(names).toContain("Example catalogue");
    expect(names).toContain("Example Global Scholarship");
    expect(names).toContain("Example University");
    expect(nodes.every((node) => node.blockIndex === 0)).toBe(true);
  });

  it("matches a requested type anywhere in the document", () => {
    const scholarships = findNodesByType(blocks, ["Scholarship"]);

    expect(scholarships).toHaveLength(1);
    expect(scholarships[0]?.value.url).toBe("https://example.org/scholarships/global");
  });

  it("matches every type when @type is an array", () => {
    const programs = findNodesByType(blocks, ["educationaloccupationalprogram"]);

    expect(programs).toHaveLength(1);
    expect(nodeTypes(programs[0]?.value)).toEqual(["Scholarship", "EducationalOccupationalProgram"]);
  });

  it("lists the distinct types present on the page", () => {
    expect(jsonLdTypes(blocks)).toEqual([
      "EducationalOccupationalProgram",
      "MonetaryAmount",
      "Organization",
      "Scholarship",
      "WebPage",
    ]);
  });

  it("ignores non-scholarship documents", () => {
    const unrelated = parseJsonLdBlocks(
      '<script type="application/ld+json">{"@type":"Article","name":"News"}</script>',
    );

    expect(findNodesByType(unrelated, ["Scholarship"])).toEqual([]);
  });

  it("strips a schema.org prefix from a type", () => {
    expect(typeName("https://schema.org/Scholarship")).toBe("Scholarship");
    expect(typeName("schema:Scholarship")).toBe("schema:Scholarship");
    expect(typeName("Scholarship")).toBe("Scholarship");
  });
});
