import { describe, expect, it } from "vitest";

import { runEndToEnd } from "../../e2e/run.js";
import { htmlToText } from "../../verify/page-text.js";
import { verifyAndScore } from "../../verify/scoring.js";
import type { GenericHostConfig } from "./config.js";
import { GenericHtmlExtractor } from "./index.js";

const url = "https://awards.sample.edu/awards/global-fellowship";
const fetchedAt = "2026-12-20";

const config: GenericHostConfig = {
  id: "sample",
  hosts: ["awards.sample.edu"],
  aliases: { "www.awards.sample.edu": "awards.sample.edu" },
  discoverSelector: "#awards-list",
  detailPath: "/awards/",
  excludePath: "/awards/archive/",
  contentSelector: "#award-content",
  titleSelector: "h1",
  summarySelector: ".summary",
  requiredSelectors: ["article[data-award]"],
  providerName: "Sample University",
  providerCountry: "US",
  providerUrl: "https://awards.sample.edu/",
  studyCountryRules: [{ code: "US", pattern: /\bUnited States\b/i }],
  dayFirst: false,
};

const mainContent = [
  "Open to undergraduate and master's students.",
  "The fellowship provides $25,000 per year.",
  "The deadline is 03/04/2027.",
  "U.S. citizens and permanent residents are eligible to apply.",
  "Citizens of China are not eligible.",
  "Students study in the United States.",
  "The award is based on academic merit and financial need.",
  "The award is renewable annually.",
].join(" ");

function pageHtml(input: {
  title?: string;
  summary?: string;
  content?: string;
  nav?: string;
  award?: boolean;
}): string {
  const award = input.award === false ? "" : " data-award";
  const content = input.content ?? mainContent;
  return [
    "<!doctype html><html><head><title>Sample awards</title></head><body>",
    `<nav>${input.nav ?? "Home About"}</nav>`,
    "<main>",
    `<article${award}>`,
    `<h1>${input.title ?? "Sample Global Fellowship"}</h1>`,
    `<p class="summary">${input.summary ?? "A fellowship for graduate study in the United States."}</p>`,
    `<section id="award-content">${content}</section>`,
    "</article></main>",
    "<footer>Footer links</footer>",
    "</body></html>",
  ].join("");
}

const extractor = new GenericHtmlExtractor(config);

describe("generic evidence-backed extractor", () => {
  it("reads a US-style page and verifies every claim with verbatim evidence", async () => {
    const nav =
      "The award provides $99,000 and is open to PhD students. A personal statement is required.";
    const body = pageHtml({ nav });
    const pageText = htmlToText(body);
    const candidates = await extractor.extract({ url, body, pageText, fetchedAt });

    expect(candidates).toHaveLength(1);
    const candidate = candidates[0]!;
    expect(candidate).toMatchObject({
      title: "Sample Global Fellowship",
      provider_name: "Sample University",
      provider_country: "US",
      award_type: "fellowship",
      amount_min: 25_000,
      amount_max: 25_000,
      currency: "USD",
      value_text: null,
      effort: null,
      status: "active",
      recurrence: "annual",
      next_deadline: "2027-03-04",
    });
    expect(candidate.eligibility).toMatchObject({
      levels: ["ug", "pg"],
      citizenship_in: ["US"],
      citizenship_not_in: ["CN"],
      residency_in: ["US"],
      study_countries: ["US"],
      merit_based: true,
      need_based: true,
    });
    expect(candidate.evidence["eligibility.levels"]).toContain("undergraduate");
    expect(candidate.evidence.amount_min).toContain("$25,000");
    expect(candidate.evidence.next_deadline).toContain("03/04/2027");
    expect(candidate.evidence["eligibility.citizenship_not_in"]).toContain("China");

    const report = verifyAndScore({
      extraction: candidate,
      pageText,
      sourceSlug: "sample-awards",
      checkedAt: "2026-12-20T12:00:00Z",
      httpStatus: 200,
    });
    expect(report).toMatchObject({
      ok: true,
      outcome: "verified",
      removed: [],
      rejectedReason: null,
      confidence: 0.9,
    });
    expect(report.record?.confidence).toBe(0.9);
  });

  it("accepts silent effort and a stated value text when no amount is stated", async () => {
    const body = pageHtml({
      title: "Sample Tuition Scholarship",
      content: [
        "Open to master's students.",
        "The scholarship covers full tuition and fees.",
        "This award is non-renewable.",
      ].join(" "),
    });
    const pageText = htmlToText(body);
    const candidates = await extractor.extract({ url, body, pageText, fetchedAt });

    expect(candidates).toHaveLength(1);
    const candidate = candidates[0]!;
    expect(candidate).toMatchObject({
      amount_min: null,
      amount_max: null,
      currency: null,
      value_text: "full tuition and fees",
      effort: null,
      award_type: "tuition_only",
      recurrence: "one_time",
    });
    expect(candidate.evidence.value_text).toBe("The scholarship covers full tuition and fees.");

    const report = verifyAndScore({
      extraction: candidate,
      pageText,
      sourceSlug: "sample-awards",
      checkedAt: "2026-12-20T12:00:00Z",
    });
    expect(report).toMatchObject({ ok: true, outcome: "verified", removed: [] });
    expect(report.record?.value_text).toBe("full tuition and fees");
  });

  it("claims a stated effort when the page describes application work", async () => {
    const body = pageHtml({
      content: `${mainContent} A personal statement is required.`,
    });
    const pageText = htmlToText(body);
    const [candidate] = await extractor.extract({ url, body, pageText, fetchedAt });

    expect(candidate?.effort).toBe("essay");
  });

  it("leaves effort null for a bare application form and masks excluded sentences", async () => {
    const configured: GenericHostConfig = {
      ...config,
      sentenceExcludePatterns: [/Guard Award/i],
    };
    const guarded = new GenericHtmlExtractor(configured);
    const body = pageHtml({
      content: [
        "Open to master's students.",
        "The Louisiana National Guard Award provides a $600 book stipend.",
        "Complete the online application form.",
        "The scholarship provides $3,000 per year.",
      ].join(" "),
    });
    const pageText = htmlToText(body);
    const [candidate] = await guarded.extract({ url, body, pageText, fetchedAt });

    expect(candidate).toMatchObject({
      amount_min: 3_000,
      amount_max: 3_000,
      currency: "USD",
      effort: null,
    });
    expect(candidate?.evidence.amount_min).toContain("$3,000");
    expect(candidate?.evidence.amount_min).not.toContain("$600");
    expect(candidate?.evidence["eligibility.levels"]).toContain("master's");
    const report = verifyAndScore({
      extraction: candidate!,
      pageText,
      sourceSlug: "sample-awards",
      checkedAt: "2026-12-20T12:00:00Z",
    });
    expect(report).toMatchObject({ ok: true, outcome: "verified", removed: [] });
  });

  it("skips a page with no stated level or no stated value", async () => {
    const noLevel = pageHtml({
      content: "The scholarship provides $10,000 for study in the United States.",
    });
    const noValue = pageHtml({
      content: "Open to master's students. The fellowship supports research at the university.",
    });
    const noMarker = pageHtml({ award: false });

    expect(
      await extractor.extract({
        url,
        body: noLevel,
        pageText: htmlToText(noLevel),
        fetchedAt,
      }),
    ).toEqual([]);
    expect(
      await extractor.extract({
        url,
        body: noValue,
        pageText: htmlToText(noValue),
        fetchedAt,
      }),
    ).toEqual([]);
    expect(
      await extractor.extract({
        url,
        body: noMarker,
        pageText: htmlToText(noMarker),
        fetchedAt,
      }),
    ).toEqual([]);
  });

  it("falls back to the supplied page text when the content region is not inside it", async () => {
    const body = pageHtml({ content: mainContent });
    const suppliedText =
      "The deadline is 03/04/2027. Open to master's students. " +
      "The scholarship provides $10,000 per year.";
    const [candidate] = await extractor.extract({
      url,
      body,
      pageText: suppliedText,
      fetchedAt,
    });

    expect(candidate).toMatchObject({
      amount_min: 10_000,
      amount_max: 10_000,
      currency: "USD",
      next_deadline: "2027-03-04",
    });
    expect(candidate?.eligibility.levels).toEqual(["pg"]);
  });

  it("runs through the offline end-to-end chain and accepts the verified award", async () => {
    const body = pageHtml({});
    const result = await runEndToEnd({
      extractor,
      documents: [{ url, body, fetchedAt }],
      sourceSlug: "sample-awards",
      checkedAt: "2026-12-20T12:00:00Z",
      today: "2027-01-15",
    });

    expect(result.summary).toMatchObject({
      documents: 1,
      candidates: 1,
      accepted: 1,
      duplicates: 0,
      reviews: 0,
      rejected: 0,
      cycles: 0,
    });
    const row = result.documents[0]?.results[0];
    expect(row).toMatchObject({
      outcome: "accepted",
      slug: "sample-global-fellowship",
      status: "active",
      removed: [],
    });
    expect(row?.event.outcome).toBe("verified");
    expect(row?.record).toMatchObject({
      amount_min: 25_000,
      currency: "USD",
      effort: null,
      next_deadline: "2027-03-04",
      last_verified_at: fetchedAt,
    });
    expect(row?.record?.eligibility.levels).toEqual(["ug", "pg"]);
  });

  it("skips a news or announcement title and keeps awards, resetting stateful patterns", async () => {
    const newsExtractor = new GenericHtmlExtractor({
      ...config,
      titleExcludePatterns: [/^Sample News:/g],
    });
    const newsBody = pageHtml({ title: "Sample News: Student receives award" });
    expect(
      await newsExtractor.extract({
        url,
        body: newsBody,
        pageText: htmlToText(newsBody),
        fetchedAt,
      }),
    ).toEqual([]);
    expect(
      await newsExtractor.extract({
        url,
        body: pageHtml({}),
        pageText: htmlToText(pageHtml({})),
        fetchedAt,
      }),
    ).toHaveLength(1);
    expect(
      await newsExtractor.extract({
        url,
        body: pageHtml({ title: "Sample News: Another update" }),
        pageText: htmlToText(pageHtml({ title: "Sample News: Another update" })),
        fetchedAt,
      }),
    ).toEqual([]);
  });
});
