import { describe, expect, it } from "vitest";

import type { GenericHostConfig } from "./config.js";
import { readGenericPage } from "./page.js";

const config: GenericHostConfig = {
  id: "sample",
  hosts: ["awards.sample.edu"],
  detailPath: "/awards/",
  excludePath: "/awards/archive/",
  contentSelector: "#content",
  titleSelector: "h1",
  summarySelector: ".summary",
  requiredSelectors: ["[data-award]"],
  providerName: "Sample University",
  providerCountry: "US",
  providerUrl: "https://sample.edu/",
};

const url = "https://awards.sample.edu/awards/global";

function pageHtml(
  input: { title?: string; summary?: string; content?: string; award?: boolean } = {},
): string {
  const award = input.award === false ? "" : " data-award='1'";
  return [
    "<html><body><nav>Navigation noise</nav><main>",
    `<article${award}>`,
    `<h1>${input.title ?? "Sample Global Award"}</h1>`,
    `<p class="summary">${input.summary ?? "A summary of the award."}</p>`,
    `<section id="content">${input.content ?? "<p>Open to master's students.</p>"}</section>`,
    "</article></main></body></html>",
  ].join("");
}

describe("generic page reader", () => {
  it("reads title, summary and content text from the original inner HTML", () => {
    const page = readGenericPage(
      url,
      pageHtml({ content: "<p>Award is <strong>$5,000</strong>.</p>" }),
      config,
    );

    expect(page).toMatchObject({
      url,
      title: "Sample Global Award",
      summary: "A summary of the award.",
    });
    expect(page?.text).toContain("Award is $5,000");
    expect(page?.contentHtml).toBe("<p>Award is <strong>$5,000</strong>.</p>");
  });

  it("clips long title and summary to the 300-character contract", () => {
    const long = "word ".repeat(100).trim();
    const page = readGenericPage(url, pageHtml({ title: long, summary: long }), config);

    expect(page?.title.length).toBeLessThanOrEqual(300);
    expect(page?.summary.length).toBeLessThanOrEqual(300);
  });

  it("refuses a page missing a required selector", () => {
    expect(readGenericPage(url, pageHtml({ award: false }), config)).toBeNull();
  });

  it("refuses the wrong host, excluded paths and non-detail paths", () => {
    expect(readGenericPage("https://other.edu/awards/global", pageHtml(), config)).toBeNull();
    expect(
      readGenericPage("https://awards.sample.edu/awards/archive/2025", pageHtml(), config),
    ).toBeNull();
    expect(readGenericPage("https://awards.sample.edu/about", pageHtml(), config)).toBeNull();
  });

  it("refuses an index path even when it matches the detail prefix", () => {
    const indexed: GenericHostConfig = {
      ...config,
      detailPath: "/awards/",
      indexPaths: ["/awards/all"],
    };

    expect(readGenericPage("https://awards.sample.edu/awards/all", pageHtml(), indexed)).toBeNull();
    expect(
      readGenericPage("https://awards.sample.edu/awards/global", pageHtml(), indexed),
    ).not.toBeNull();
  });

  it("refuses empty title, summary or content text", () => {
    expect(readGenericPage(url, pageHtml({ title: "  " }), config)).toBeNull();
    expect(readGenericPage(url, pageHtml({ summary: "" }), config)).toBeNull();
    expect(readGenericPage(url, pageHtml({ content: " <span></span> " }), config)).toBeNull();
  });
});
