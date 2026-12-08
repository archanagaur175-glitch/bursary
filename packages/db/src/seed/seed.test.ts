import { describe, expect, it } from "vitest";

import { decodeEntities, htmlToText, textContainsAll } from "./html.js";
import { isPathAllowed, parseRobots } from "./fetch.js";
import { canonicalHash, fingerprintOf, normalizeUrl, sha256Hex } from "./normalize.js";
import {
  snippetStatesCurrency,
  snippetStatesNumber,
  sanitizeSeedRecord,
  validateSeedRecord,
} from "./validate.js";

const page = `
  <html><head><style>.x{color:red}</style><script>var a = "Award value";</script></head>
  <body><h1>Example Scholarship</h1>
  <p>Scholars receive up to EUR&nbsp;25,000 per year.</p>
  <p>Apply by 15&nbsp;January 2027. &amp; good luck.</p></body></html>
`;

const draft = {
  slug: "example-scholarship",
  title: "Example Scholarship",
  summary: "A short, neutral summary of the award.",
  provider_name: "Example University",
  provider_country: "GB",
  provider_url: "https://example.edu",
  source_url: "https://example.edu/scholarships/example",
  award_type: "tuition_only",
  amount_max: 25_000,
  currency: "EUR",
  effort: "short_form",
  status: "active",
  next_deadline: "2027-01-15",
  eligibility: { levels: ["pg"] },
  evidence: {
    amount_max: "up to EUR 25,000 per year",
    "eligibility.levels": "Scholars receive up to EUR 25,000 per year",
    next_deadline: "Apply by 15 January 2027",
  },
  last_verified_at: "2026-12-06",
};

describe("html to text", () => {
  it("drops scripts and styles but keeps visible words", () => {
    const text = htmlToText(page);
    expect(text).toContain("Scholars receive up to EUR 25,000 per year.");
    expect(text).toContain("good luck");
    expect(text).not.toContain("color:red");
    expect(text).not.toContain("var a");
  });

  it("decodes named and numeric entities", () => {
    expect(decodeEntities("&amp;&lt;&#39;&#x41;&nbsp;")).toBe("&<'A ");
    expect(decodeEntities("&unknown;")).toBe("&unknown;");
  });

  it("checks for required words case-insensitively", () => {
    expect(textContainsAll("A Master's degree in Europe", ["master's", "EUROPE"])).toBe(true);
  });
});

describe("robots rules", () => {
  it("honours a disallow for every agent", () => {
    const rules = parseRobots("User-agent: *\nDisallow: /private\nCrawl-delay: 3");
    expect(isPathAllowed(rules, "/award")).toBe(true);
    expect(isPathAllowed(rules, "/private/page")).toBe(false);
    expect(rules.crawlDelayMs).toBe(3000);
  });

  it("treats an empty disallow as no restriction", () => {
    const rules = parseRobots("User-agent: *\nDisallow:");
    expect(isPathAllowed(rules, "/anything")).toBe(true);
  });

  it("lets a longer allow rule win", () => {
    const rules = parseRobots("User-agent: *\nDisallow: /awards\nAllow: /awards/public");
    expect(isPathAllowed(rules, "/awards/private")).toBe(false);
    expect(isPathAllowed(rules, "/awards/public/x")).toBe(true);
  });

  it("ignores groups for other agents", () => {
    const rules = parseRobots("User-agent: Googlebot\nDisallow: /");
    expect(isPathAllowed(rules, "/award")).toBe(true);
  });
});

describe("canonical identity", () => {
  it("normalizes scheme, host, fragment and tracking parameters", () => {
    expect(normalizeUrl("http://Example.EDU/award/?utm_source=x&b=2#top")).toBe(
      "https://example.edu/award?b=2",
    );
    expect(normalizeUrl("https://example.edu")).toBe("https://example.edu/");
  });

  it("hashes deterministically", () => {
    expect(sha256Hex("a")).toHaveLength(64);
    expect(canonicalHash("https://example.edu/award")).toBe(
      canonicalHash("http://example.edu/award/#x"),
    );
  });

  it("fingerprints across case, accents and punctuation", () => {
    expect(
      fingerprintOf({ title: "Türkiye Bursları", provider_name: "YTB", provider_country: "TR" }),
    ).toBe(fingerprintOf({ title: "turkiye burslari", provider_name: "ytb", provider_country: "tr" }));
  });
});

describe("seed sanitisation", () => {
  const text = htmlToText(page);

  it("accepts a draft whose claims are on the page", () => {
    const result = sanitizeSeedRecord(draft, text);
    expect(result.blockers).toEqual([]);
    expect(result.nulled).toEqual([]);
    expect(result.record?.amount_max).toBe(25_000);
  });

  it("nulls an amount and currency that the page does not support", () => {
    const result = sanitizeSeedRecord({ ...draft, amount_max: 30_000 }, text);

    expect(result.record?.amount_max).toBeNull();
    expect(result.record?.currency).toBeNull();
    expect(result.nulled).toContain("amount_max");
  });

  it("reuses the amount snippet as currency evidence when the token is unambiguous", () => {
    const result = sanitizeSeedRecord(draft, text);

    expect(result.record?.currency).toBe("EUR");
    expect(result.record?.evidence.currency).toBe("up to EUR 25,000 per year");
  });

  it("blocks a record whose level is not evidenced instead of guessing", () => {
    const result = sanitizeSeedRecord(
      { ...draft, evidence: { ...draft.evidence, "eligibility.levels": "a doctoral programme" } },
      text,
    );

    expect(result.record).toBeNull();
    expect(result.blockers.join(" ")).toContain("eligibility.levels");
  });

  it("reports the raw audit separately from the sanitised record", () => {
    const raw = validateSeedRecord(draft, "A page about something else entirely");
    expect(raw.usable).toBe(false);
    expect(raw.evidence.some((entry) => entry.state === "unverified")).toBe(true);
  });
});

describe("currency tokens", () => {
  it("matches only unambiguous tokens", () => {
    expect(snippetStatesCurrency("stipend of £1,712 per month", "GBP")).toBe(true);
    expect(snippetStatesCurrency("award of HK$344,400", "HKD")).toBe(true);
    expect(snippetStatesCurrency("HUF 140,000 per month", "HUF")).toBe(true);
    expect(snippetStatesCurrency("valued at $10,000", "CAD")).toBe(false);
    expect(snippetStatesCurrency("valued at $10,000", "USD")).toBe(false);
  });
});

describe("numeric evidence", () => {
  it("accepts the thousands separators used in source pages", () => {
    expect(snippetStatesNumber("£1,712 per month", 1712)).toBe(true);
    expect(snippetStatesNumber("£1, 712 per month", 1712)).toBe(true);
    expect(snippetStatesNumber("HUF 140 000 per month", 140_000)).toBe(true);
    expect(snippetStatesNumber("CHF 2'450 per month", 2450)).toBe(true);
  });

  it("rejects a snippet that states a different number", () => {
    expect(snippetStatesNumber("£1,712 per month", 2000)).toBe(false);
    expect(snippetStatesNumber("around 70 scholarships", 17)).toBe(false);
  });
});
