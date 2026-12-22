import { describe, expect, it } from "vitest";

import {
  GENERIC_HOST_CONFIGS,
  canonicalHostFor,
  configForUrl,
  isDetailPath,
  isDiscoverablePath,
  isExcludedPath,
  isIndexPath,
  normalizeHost,
  pathMatchesPrefix,
  type GenericHostConfig,
} from "./config.js";

const config: GenericHostConfig = {
  id: "sample",
  hosts: ["awards.sample.edu"],
  aliases: { "www.awards.sample.edu": "awards.sample.edu", "bad.alias.edu": "elsewhere.edu" },
  contentSelector: "main",
  titleSelector: "h1",
  summarySelector: ".summary",
  providerName: "Sample University",
  providerCountry: "US",
  providerUrl: "https://sample.edu/",
};

describe("generic host config", () => {
  it("lists the 15 signed-off Wave 1 US hosts", () => {
    expect(GENERIC_HOST_CONFIGS).toHaveLength(15);
    expect(GENERIC_HOST_CONFIGS.map((entry) => entry.id)).toEqual([
      "us-nsf",
      "us-doe",
      "us-orise",
      "us-hesc",
      "us-iowa",
      "us-wsac",
      "us-ache",
      "us-losfa",
      "us-mhec",
      "us-idaho",
      "us-cfwv",
      "us-berkeley",
      "us-uga",
      "us-utk",
      "us-utah",
    ]);
  });

  it("normalises hostnames", () => {
    expect(normalizeHost("  AWARDS.Sample.EDU. ")).toBe("awards.sample.edu");
  });

  it("accepts listed hosts and aliases only when the target is configured", () => {
    expect(canonicalHostFor("AWARDS.SAMPLE.EDU", config)).toBe("awards.sample.edu");
    expect(canonicalHostFor("www.awards.sample.edu", config)).toBe("awards.sample.edu");
    expect(canonicalHostFor("bad.alias.edu", config)).toBeNull();
    expect(canonicalHostFor("other.edu", config)).toBeNull();
  });

  it("finds the first config that accepts the URL host", () => {
    const second = { ...config, id: "second", hosts: ["other.edu"], aliases: {} };
    expect(configForUrl("https://www.awards.sample.edu/awards/1", [second, config])?.id).toBe(
      "sample",
    );
    expect(configForUrl("https://other.edu/a/1", [second, config])?.id).toBe("second");
    expect(configForUrl("https://unknown.edu/a/1", [second, config])).toBeNull();
    expect(configForUrl("not a url")).toBeNull();
  });

  it("matches path prefixes on segment boundaries", () => {
    expect(pathMatchesPrefix("/awards/one", "/awards")).toBe(true);
    expect(pathMatchesPrefix("/awards", "/awards/")).toBe(true);
    expect(pathMatchesPrefix("/awards-other/x", "/awards")).toBe(false);
    expect(pathMatchesPrefix("/anything", "/")).toBe(true);
    expect(pathMatchesPrefix("/anything", "  ")).toBe(false);
  });

  it("guards detail, index, excluded and discoverable paths by prefix and pattern", () => {
    const stateful = /^\/awards\/[^/]+$/g;
    const bounded: GenericHostConfig = {
      ...config,
      detailPaths: ["/awards/"],
      detailPatterns: [stateful],
      excludePaths: ["/awards/archive"],
      excludePatterns: [/^\/awards\/old-[^/]+$/],
      indexPaths: ["/awards/all"],
      indexPatterns: [/^\/awards\/page\/\d+$/],
    };

    expect(isDetailPath("/awards/one", bounded)).toBe(true);
    expect(isDetailPath("/awards/all", bounded)).toBe(false);
    expect(isDetailPath("/awards/page/2", bounded)).toBe(false);
    expect(isIndexPath("/awards/all", bounded)).toBe(true);
    expect(isIndexPath("/awards/page/2", bounded)).toBe(true);
    expect(isExcludedPath("/awards/archive/2025", bounded)).toBe(true);
    expect(isExcludedPath("/awards/old-2025", bounded)).toBe(true);
    expect(isDetailPath("/awards/archive/2025", bounded)).toBe(false);
    expect(isDetailPath("/awards/old-2025", bounded)).toBe(false);
    expect(isDiscoverablePath("/awards/archive/2025", bounded)).toBe(false);
    expect(isDiscoverablePath("/awards/old-2025", bounded)).toBe(false);
    expect(isDiscoverablePath("/awards/page/2", bounded)).toBe(true);
    expect(isDiscoverablePath("/awards/one", bounded)).toBe(true);
    expect(isDiscoverablePath("/about", bounded)).toBe(false);
    // A stateful pattern must not remember lastIndex between calls.
    expect(isDetailPath("/awards/two", bounded)).toBe(true);
  });

  it("treats every path as a detail path when no path rules are configured", () => {
    expect(isDetailPath("/anything", config)).toBe(true);
    expect(isDiscoverablePath("/anything", config)).toBe(true);
    expect(isIndexPath("/anything", config)).toBe(false);
    expect(isExcludedPath("/anything", config)).toBe(false);
  });
});
