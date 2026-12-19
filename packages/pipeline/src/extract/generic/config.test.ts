import { describe, expect, it } from "vitest";

import {
  GENERIC_HOST_CONFIGS,
  canonicalHostFor,
  configForUrl,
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
  it("starts with no approved generic hosts", () => {
    expect(GENERIC_HOST_CONFIGS).toEqual([]);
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
});
