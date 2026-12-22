import { describe, expect, it } from "vitest";

import type { GenericHostConfig } from "./config.js";
import { discoverGenericLinks } from "./discover.js";

const config: GenericHostConfig = {
  id: "sample",
  hosts: ["awards.sample.edu"],
  aliases: { "www.awards.sample.edu": "awards.sample.edu" },
  detailPath: "/awards/",
  excludePath: "/awards/archive/",
  discoverSelector: "#list",
  contentSelector: "#content",
  titleSelector: "h1",
  summarySelector: ".summary",
  providerName: "Sample University",
  providerCountry: "US",
  providerUrl: "https://sample.edu/",
};

const entryUrl = "https://awards.sample.edu/list";

describe("generic discovery", () => {
  it("keeps same-host detail links inside the discovery root only", () => {
    const html = [
      "<html><body>",
      '<nav><a href="/awards/outside-nav">Nav</a></nav>',
      '<div id="list">',
      '<a href="/awards/one">One</a>',
      '<a href="/awards/one#again">One again</a>',
      '<a href="https://www.awards.sample.edu/awards/two?x=1&y=2#frag">Two</a>',
      '<a href="https://awards.sample.edu/awards/three">Three</a>',
      '<a href="https://other.edu/awards/four">Four</a>',
      '<a href="/awards/archive/old">Archived</a>',
      '<a href="/about/one">About</a>',
      '<a href="/awards/doc.pdf">Doc</a>',
      '<a href="/awards/page.ics">Calendar</a>',
      '<a href="/list">Self</a>',
      '<a href="#top">Top</a>',
      '<a href="mailto:awards@sample.edu">Mail</a>',
      '<a href="javascript:void(0)">JS</a>',
      '<a href="https://awards.sample.edu:8443/awards/port">Port</a>',
      "</div></body></html>",
    ].join("");

    expect(discoverGenericLinks(entryUrl, html, config)).toEqual([
      "https://awards.sample.edu/awards/one",
      "https://awards.sample.edu/awards/two",
      "https://awards.sample.edu/awards/three",
    ]);
  });

  it("keeps query strings when configured to stripQuery false", () => {
    const keepQuery = { ...config, stripQuery: false };
    const html = '<div id="list"><a href="/awards/detail?id=7">Detail</a></div>';

    expect(discoverGenericLinks(entryUrl, html, keepQuery)).toEqual([
      "https://awards.sample.edu/awards/detail?id=7",
    ]);
  });

  it("follows index patterns for discovery while keeping excluded pages out", () => {
    const paged: GenericHostConfig = {
      ...config,
      detailPath: undefined,
      excludePath: undefined,
      detailPatterns: [/^\/awards\/[^/]+$/],
      indexPatterns: [/^\/awards\/page\/\d+$/],
      excludePaths: ["/awards/archive"],
    };
    const html = [
      '<div id="list">',
      '<a href="/awards/page/2">Page two</a>',
      '<a href="/awards/one">One</a>',
      '<a href="/awards/archive/old">Old</a>',
      '<a href="/about">About</a>',
      "</div>",
    ].join("");

    expect(discoverGenericLinks(entryUrl, html, paged)).toEqual([
      "https://awards.sample.edu/awards/page/2",
      "https://awards.sample.edu/awards/one",
    ]);
  });

  it("returns nothing when the base host is refused or the root is missing", () => {
    const html = '<div id="list"><a href="/awards/one">One</a></div>';

    expect(discoverGenericLinks("https://other.edu/list", html, config)).toEqual([]);
    expect(
      discoverGenericLinks(entryUrl, '<main><a href="/awards/one">One</a></main>', config),
    ).toEqual([]);
    expect(discoverGenericLinks("not a url", html, config)).toEqual([]);
  });
});
