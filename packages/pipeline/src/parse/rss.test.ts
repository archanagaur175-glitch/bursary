import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { parseFeed } from "./rss.js";

const rss = readFileSync(new URL("../../fixtures/rss/scholarships.xml", import.meta.url), "utf8");
const atom = readFileSync(new URL("../../fixtures/rss/atom.xml", import.meta.url), "utf8");

describe("RSS 2.0", () => {
  const feed = parseFeed(rss);

  it("reads the channel header", () => {
    expect(feed.kind).toBe("rss");
    expect(feed.title).toBe("Example scholarships & funding");
    expect(feed.link).toBe("https://example.org/feed");
  });

  it("keeps item order and every required field", () => {
    expect(feed.items).toHaveLength(2);
    expect(feed.items[0]).toEqual({
      id: "global-2027",
      title: "Example Global Scholarship",
      link: "https://example.org/scholarships/global?utm_source=feed",
      summary: "EUR 1,200 per month & tuition.",
      published: "Mon, 07 Dec 2026 10:00:00 GMT",
      categories: ["Postgraduate", "Masters"],
    });
  });

  it("leaves absent fields null rather than inventing them", () => {
    const second = feed.items[1];

    expect(second?.title).toBe("Example Doctoral Award");
    expect(second?.id).toBeNull();
    expect(second?.published).toBe("2026-12-06");
    expect(second?.categories).toEqual([]);
  });
});

describe("Atom", () => {
  const feed = parseFeed(atom);

  it("reads the feed title and the alternate link", () => {
    expect(feed.kind).toBe("atom");
    expect(feed.title).toBe("Example funding feed");
    expect(feed.link).toBe("https://example.org/scholarships");
  });

  it("reads entry fields, self-closing links and term categories", () => {
    expect(feed.items).toHaveLength(1);
    expect(feed.items[0]).toEqual({
      id: "urn:example:scholarship:1",
      title: "Example Global Scholarship",
      link: "https://example.org/scholarships/global",
      summary: "EUR 1,200 per month.",
      published: "2026-12-07T10:00:00Z",
      categories: ["Postgraduate", "Masters"],
    });
  });
});

describe("feed detection", () => {
  it("reports unknown input as an empty feed", () => {
    expect(parseFeed("<html><body>not a feed</body></html>")).toEqual({
      kind: "unknown",
      title: null,
      link: null,
      items: [],
    });
  });

  it("does not confuse a channel title with an item title", () => {
    const feed = parseFeed(rss);

    expect(feed.items.map((item) => item.title)).not.toContain(feed.title);
  });
});
