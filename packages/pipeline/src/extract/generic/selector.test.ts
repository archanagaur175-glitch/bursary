import { describe, expect, it } from "vitest";

import { parseDocument, rawInnerHtml, rawOuterHtml } from "./dom.js";
import { parseSelector, querySelector, querySelectorAll } from "./selector.js";

describe("fail-closed selector engine", () => {
  const html =
    '<main id="content"><div class="card award" data-kind="award"><h1 class="title">Award</h1>' +
    '<p class="summary">Summary</p><a href="/awards/one">One</a><a href="/awards/two">Two</a></div>' +
    '<div class="card"><h2>Other</h2></div></main>';

  it("matches tags, ids, classes and attribute comparisons", () => {
    const doc = parseDocument(html);

    expect(querySelector(doc, "main#content")?.tagName).toBe("main");
    expect(querySelectorAll(doc, "div.card.award")).toHaveLength(1);
    expect(querySelectorAll(doc, 'div[data-kind="award"]')).toHaveLength(1);
    expect(querySelectorAll(doc, 'a[href^="/awards/"]')).toHaveLength(2);
    expect(querySelectorAll(doc, 'a[href$="/two"]')).toHaveLength(1);
    expect(querySelectorAll(doc, 'a[href*="one"]')).toHaveLength(1);
    expect(querySelectorAll(doc, "div.card > p.summary")).toHaveLength(1);
    expect(querySelectorAll(doc, "main p.summary")).toHaveLength(1);
    expect(querySelectorAll(doc, "h1, h2")).toHaveLength(2);
  });

  it("refuses unsupported grammar instead of matching something else", () => {
    const doc = parseDocument(html);

    expect(parseSelector("a:first-child")).toBeNull();
    expect(parseSelector("a + a")).toBeNull();
    expect(parseSelector("a ~ a")).toBeNull();
    expect(parseSelector("a[href~=awards]")).toBeNull();
    expect(parseSelector("a[href|=x]")).toBeNull();
    expect(parseSelector("")).toBeNull();
    expect(querySelectorAll(doc, "a:first-child")).toEqual([]);
    expect(querySelectorAll(doc, "div > > p")).toEqual([]);
  });
});

describe("parse5 raw source slicing", () => {
  it("slices the original inner and outer HTML", () => {
    const source =
      "<html><body><div id='x' class=\"a\" data-k='1'>  <p>Hello &amp; welcome</p></div></body></html>";
    const doc = parseDocument(source);
    const div = querySelector(doc, "#x");

    expect(div).not.toBeNull();
    expect(rawOuterHtml(source, div!)).toBe(
      "<div id='x' class=\"a\" data-k='1'>  <p>Hello &amp; welcome</p></div>",
    );
    expect(rawInnerHtml(source, div!)).toBe("  <p>Hello &amp; welcome</p>");
  });

  it("falls back to serialisation when a malformed element has no end tag", () => {
    const source = "<div id=x><span>Hi</span>";
    const doc = parseDocument(source);
    const div = querySelector(doc, "#x");

    expect(rawInnerHtml(source, div!)).toContain("Hi");
    expect(rawInnerHtml(source, div!).length).toBeGreaterThan(0);
  });
});
