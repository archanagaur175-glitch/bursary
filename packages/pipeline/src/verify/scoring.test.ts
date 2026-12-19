import { scholarshipExtractionSchema, type ScholarshipExtraction } from "@bursary/schema";
import { describe, expect, it } from "vitest";

import { htmlToText } from "./page-text.js";
import { formatVerificationReport, verifyAndScore } from "./scoring.js";

const PAGE = htmlToText(`
  <p>The grant is EUR 1,200 per month.</p>
  <p>Applications close on 15 January 2027.</p>
  <p>Applicants from the United States are not eligible.</p>
  <p>Postgraduate study in any discipline.</p>
  <p>The scholarship covers full tuition and fees.</p>
`);

function sample(overrides: Partial<ScholarshipExtraction> = {}): ScholarshipExtraction {
  return scholarshipExtractionSchema.parse({
    title: "Example Global Scholarship",
    summary: "A scholarship for postgraduate study.",
    provider_name: "Example University",
    provider_country: "GB",
    provider_url: "https://example.org",
    source_url: "https://example.org/scholarships/global",
    award_type: "stipend",
    amount_min: 1200,
    amount_max: 1200,
    currency: "EUR",
    effort: "short_form",
    status: "active",
    next_deadline: "2027-01-15",
    eligibility: { levels: ["pg"], citizenship_not_in: ["US"] },
    evidence: {
      amount_min: "The grant is EUR 1,200 per month",
      amount_max: "The grant is EUR 1,200 per month",
      currency: "The grant is EUR 1,200 per month",
      next_deadline: "Applications close on 15 January 2027",
      "eligibility.citizenship_not_in": "Applicants from the United States are not eligible",
      "eligibility.levels": "Postgraduate study in any discipline",
    },
    ...overrides,
  });
}

function verify(input: ScholarshipExtraction, checkedAt = "2026-12-08T12:00:00Z") {
  return verifyAndScore({
    extraction: input,
    pageText: PAGE,
    sourceSlug: "example-source",
    checkedAt,
    httpStatus: 200,
    contentHash: "a".repeat(64),
  });
}

describe("confidence scoring", () => {
  it("marks a fully proven candidate verified", () => {
    const report = verify(sample());

    expect(report.outcome).toBe("verified");
    expect(report.removed).toEqual([]);
    expect(report.confidence).toBe(0.8);
    expect(report.band).toBe("high");
    expect(report.record?.confidence).toBe(0.8);
  });

  it("combines evidence coverage with the extractor confidence", () => {
    const report = verify(sample({ confidence: 1 }));

    expect(report.confidence).toBe(1);
    expect(report.band).toBe("high");
  });

  it("marks a partially proven candidate extracted and lowers its score", () => {
    const draft = sample({ value_text: "full tuition and fees" });
    delete draft.evidence.amount_min;
    delete draft.evidence.amount_max;
    delete draft.evidence.currency;
    draft.evidence.value_text = "The scholarship covers full tuition and fees.";

    const report = verify(draft);

    expect(report.outcome).toBe("extracted");
    expect(report.removed).toEqual(["amount_min", "amount_max", "currency"]);
    expect(report.confidence).toBe(0.543);
    expect(report.band).toBe("medium");
  });

  it("rejects a candidate with no level proof and scores zero", () => {
    const draft = sample();
    delete draft.evidence["eligibility.levels"];

    const report = verify(draft);

    expect(report.ok).toBe(false);
    expect(report.outcome).toBe("rejected");
    expect(report.record).toBeNull();
    expect(report.confidence).toBe(0);
    expect(report.event.notes).toMatch(/eligibility\.levels/);
  });

  it("scores a stated value_text candidate verified and rejects an unpriced award", () => {
    const page = `${PAGE} The scholarship covers full tuition and fees.`;
    const valueDraft = sample({
      amount_min: null,
      amount_max: null,
      currency: null,
      value_text: "full tuition and fees",
      effort: null,
      confidence: 0.75,
    });
    delete valueDraft.evidence.amount_min;
    delete valueDraft.evidence.amount_max;
    delete valueDraft.evidence.currency;
    valueDraft.evidence.value_text = "The scholarship covers full tuition and fees.";
    const verified = verifyAndScore({
      extraction: valueDraft,
      pageText: page,
      sourceSlug: "example-source",
      checkedAt: "2026-12-08T12:00:00Z",
    });

    expect(verified.outcome).toBe("verified");
    expect(verified.removed).toEqual([]);
    expect(verified.record?.value_text).toBe("full tuition and fees");
    expect(verified.record?.effort).toBeNull();

    const noValue = sample({ amount_min: null, amount_max: null, currency: null });
    delete noValue.evidence.amount_min;
    delete noValue.evidence.amount_max;
    delete noValue.evidence.currency;
    const rejected = verify(noValue);

    expect(rejected.ok).toBe(false);
    expect(rejected.outcome).toBe("rejected");
    expect(rejected.confidence).toBe(0);
    expect(rejected.event.notes).toMatch(/stated value/);
  });

  it("rejects an empty page", () => {
    const report = verifyAndScore({
      extraction: sample(),
      pageText: "",
      sourceSlug: "example-source",
      checkedAt: "2026-12-08T12:00:00Z",
    });

    expect(report.outcome).toBe("rejected");
    expect(report.event.http_status).toBeNull();
    expect(report.event.content_hash).toBeNull();
  });
});

describe("verification event", () => {
  it("records the source, time, status, hash and actor", () => {
    const report = verify(sample());

    expect(report.event.source_slug).toBe("example-source");
    expect(report.event.checked_at).toBe("2026-12-08T12:00:00Z");
    expect(report.event.http_status).toBe(200);
    expect(report.event.content_hash).toBe("a".repeat(64));
    expect(report.event.actor).toBe("pipeline");
    expect(report.event.outcome).toBe("verified");
  });

  it("rejects an invalid content hash or timestamp", () => {
    expect(() =>
      verifyAndScore({
        extraction: sample(),
        pageText: PAGE,
        sourceSlug: "example-source",
        checkedAt: "yesterday",
      }),
    ).toThrow();
    expect(() =>
      verifyAndScore({
        extraction: sample(),
        pageText: PAGE,
        sourceSlug: "example-source",
        checkedAt: "2026-12-08T12:00:00Z",
        contentHash: "not-a-hash",
      }),
    ).toThrow();
  });

  it("formats a readable report", () => {
    const text = formatVerificationReport(verify(sample()));

    expect(text).toContain("Outcome:    verified");
    expect(text).toContain("Confidence: 0.800 (high)");
    expect(text).toContain("Removed:    none");
  });
});
