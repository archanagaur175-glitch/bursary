import { describe, expect, it } from "vitest";

import {
  canonicalUrl,
  fingerprintHash,
  fingerprintOf,
  normalizeFingerprintText,
} from "./canonical.js";

describe("canonical URL", () => {
  it("normalises scheme, host, port, fragment, tracking and trailing slash", () => {
    expect(
      canonicalUrl(
        "HTTPS://Example.ORG:443/scholarships/global/?utm_source=feed&b=2&a=1#apply",
      ),
    ).toBe("https://example.org/scholarships/global?a=1&b=2");
  });

  it("keeps meaningful query parameters and path case", () => {
    expect(canonicalUrl("http://example.org/Scholarships?degree=MSc")).toBe(
      "https://example.org/Scholarships?degree=MSc",
    );
  });

  it("drops a bare trailing slash", () => {
    expect(canonicalUrl("https://example.org/")).toBe("https://example.org/");
  });

  it("returns null for invalid input", () => {
    expect(canonicalUrl("not a url")).toBeNull();
    expect(canonicalUrl("")).toBeNull();
    expect(canonicalUrl(null)).toBeNull();
  });
});

describe("fingerprint", () => {
  it("ignores case, punctuation, spacing and diacritics", () => {
    const left = fingerprintOf({
      title: "Côte d’Ivoire  Excellence Scholarship!",
      provider_name: "Example University",
      provider_country: "CI",
    });
    const right = fingerprintOf({
      title: "cote d ivoire excellence scholarship",
      provider_name: "example university",
      provider_country: "ci",
    });

    expect(left).toBe(right);
  });

  it("separates different awards and providers", () => {
    const base = { title: "Global Scholarship", provider_name: "A", provider_country: "GB" };
    expect(fingerprintOf(base)).not.toBe(fingerprintOf({ ...base, provider_name: "B" }));
    expect(fingerprintOf(base)).not.toBe(fingerprintOf({ ...base, title: "Global Fellowship" }));
  });

  it("hashes deterministically", () => {
    const input = { title: "Global", provider_name: "A", provider_country: "GB" };
    expect(fingerprintHash(input)).toMatch(/^[a-f0-9]{64}$/);
    expect(fingerprintHash(input)).toBe(fingerprintHash(input));
  });

  it("flattens text for comparison", () => {
    expect(normalizeFingerprintText("  A&B  (Test) ")).toBe("a and b test");
  });
});
