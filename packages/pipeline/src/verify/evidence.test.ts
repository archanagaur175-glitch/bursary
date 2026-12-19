import { scholarshipExtractionSchema, type ScholarshipExtraction } from "@bursary/schema";
import { describe, expect, it } from "vitest";

import { htmlToText } from "./page-text.js";
import { verifyExtraction } from "./evidence.js";

const PAGE = htmlToText(`
  <html><body>
    <h1>Example Global Scholarship</h1>
    <p>The grant is EUR 1,200 per month.</p>
    <p>Applications close on 15 January 2027.</p>
    <p>Applicants from the United States are not eligible.</p>
    <p>Postgraduate study in any discipline.</p>
    <p>The scholarship covers full tuition and fees.</p>
  </body></html>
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

describe("evidence verifier", () => {
  it("keeps a candidate whose claims are verbatim on the page", () => {
    const result = verifyExtraction(sample(), PAGE);

    expect(result.ok).toBe(true);
    expect(result.removed).toEqual([]);
    expect(result.value?.amount_min).toBe(1200);
    expect(result.value?.eligibility.citizenship_not_in).toEqual(["US"]);
  });

  it("nulls an amount and its currency when the snippet is missing, keeping the stated value", () => {
    const draft = sample({ value_text: "full tuition and fees" });
    delete draft.evidence.amount_min;
    delete draft.evidence.amount_max;
    delete draft.evidence.currency;
    draft.evidence.value_text = "The scholarship covers full tuition and fees";

    const result = verifyExtraction(draft, PAGE);

    expect(result.ok).toBe(true);
    expect(result.removed).toEqual(["amount_min", "amount_max", "currency"]);
    expect(result.value?.amount_min).toBeNull();
    expect(result.value?.amount_max).toBeNull();
    expect(result.value?.currency).toBeNull();
    expect(result.value?.value_text).toBe("full tuition and fees");
  });

  it("nulls a claim whose snippet is not on the page", () => {
    const result = verifyExtraction(
      sample({
        evidence: { ...sample().evidence, next_deadline: "Applications close on 1 March 2027" },
      }),
      PAGE,
    );

    expect(result.ok).toBe(true);
    expect(result.removed).toContain("next_deadline");
    expect(result.value?.next_deadline).toBeNull();
  });

  it("nulls an amount whose snippet states a different number", () => {
    const snippet = "The grant is EUR 1,700 per month";
    const page = `${PAGE} ${snippet}`;
    const draft = sample({ value_text: "full tuition and fees" });
    draft.evidence.amount_min = snippet;
    draft.evidence.amount_max = snippet;
    draft.evidence.currency = snippet;
    draft.evidence.value_text = "The scholarship covers full tuition and fees";
    const result = verifyExtraction(draft, page);

    expect(result.ok).toBe(true);
    expect(result.removed).toEqual(["amount_min", "amount_max", "currency"]);
    expect(result.value?.amount_min).toBeNull();
  });

  it("nulls an amount whose snippet names a different currency", () => {
    const draft = sample({ currency: "USD", value_text: "full tuition and fees" });
    draft.evidence.value_text = "The scholarship covers full tuition and fees";
    const result = verifyExtraction(draft, PAGE);

    expect(result.removed).toEqual(["amount_min", "amount_max", "currency"]);
    expect(result.value?.currency).toBeNull();
  });

  it("rejects a candidate when the study level cannot be proven", () => {
    const draft = sample();
    delete draft.evidence["eligibility.levels"];

    const result = verifyExtraction(draft, PAGE);

    expect(result.ok).toBe(false);
    expect(result.value).toBeNull();
    expect(result.rejectedReason).toMatch(/eligibility\.levels/);
  });

  it("empties an eligibility list that the page does not support", () => {
    const draft = sample();
    delete draft.evidence["eligibility.citizenship_not_in"];

    const result = verifyExtraction(draft, PAGE);

    expect(result.ok).toBe(true);
    expect(result.removed).toContain("eligibility.citizenship_not_in");
    expect(result.value?.eligibility.citizenship_not_in).toEqual([]);
  });

  it("rejects a candidate whose snippet is longer than thirty words", () => {
    const long = Array.from({ length: 31 }, (_, index) => `word${index}`).join(" ");
    const draft = sample();
    draft.evidence.next_deadline = long;

    const result = verifyExtraction(draft, PAGE);

    expect(result.ok).toBe(false);
    expect(result.rejectedReason).toMatch(/extraction schema/);
  });

  it("removes evidence entries for dropped fields", () => {
    const draft = sample();
    delete draft.evidence.amount_min;
    delete draft.evidence.amount_max;
    delete draft.evidence.currency;

    const result = verifyExtraction(draft, PAGE);

    expect(result.value?.evidence.amount_min).toBeUndefined();
    expect(result.value?.evidence.currency).toBeUndefined();
  });

  it("rejects a schema-invalid candidate", () => {
    const result = verifyExtraction({ title: "missing fields" }, PAGE);

    expect(result.ok).toBe(false);
    expect(result.rejectedReason).toMatch(/extraction schema/);
  });

  it("refuses to verify against empty page text", () => {
    const result = verifyExtraction(sample(), "   \n  ");

    expect(result.ok).toBe(false);
    expect(result.rejectedReason).toMatch(/page text is empty/);
  });

  it("matches snippets across line wrapping", () => {
    const wrapped = PAGE.replace("Applications close on", "Applications\nclose   on");
    const result = verifyExtraction(sample(), wrapped);

    expect(result.ok).toBe(true);
    expect(result.removed).toEqual([]);
  });

  it("keeps a verbatim value_text when no numeric amount is proven", () => {
    const page = `${PAGE} The scholarship covers full tuition and fees.`;
    const draft = sample({
      amount_min: null,
      amount_max: null,
      currency: null,
      value_text: "full tuition and fees",
    });
    delete draft.evidence.amount_min;
    delete draft.evidence.amount_max;
    delete draft.evidence.currency;
    draft.evidence.value_text = "The scholarship covers full tuition and fees";

    const result = verifyExtraction(draft, page);

    expect(result.ok).toBe(true);
    expect(result.removed).toEqual([]);
    expect(result.value?.value_text).toBe("full tuition and fees");
    expect(result.value?.amount_min).toBeNull();
  });

  it("drops a value_text whose snippet states different words", () => {
    const page = `${PAGE} The scholarship covers full tuition and fees.`;
    const draft = sample();
    draft.value_text = "monthly stipend";
    draft.evidence.value_text = "The scholarship covers full tuition and fees";

    const result = verifyExtraction(draft, page);

    expect(result.ok).toBe(true);
    expect(result.removed).toEqual(["value_text"]);
    expect(result.value?.value_text).toBeNull();
    expect(result.value?.evidence.value_text).toBeUndefined();
    expect(result.value?.amount_min).toBe(1200);
  });

  it("drops a value_text with no evidence snippet", () => {
    const draft = sample();
    draft.value_text = "full tuition and fees";

    const result = verifyExtraction(draft, PAGE);

    expect(result.ok).toBe(true);
    expect(result.removed).toContain("value_text");
    expect(result.value?.value_text).toBeNull();
  });

  it("rejects a candidate with no numeric amount and no value_text", () => {
    const draft = sample({
      amount_min: null,
      amount_max: null,
      currency: null,
    });
    delete draft.evidence.amount_min;
    delete draft.evidence.amount_max;
    delete draft.evidence.currency;

    const result = verifyExtraction(draft, PAGE);

    expect(result.ok).toBe(false);
    expect(result.value).toBeNull();
    expect(result.rejectedReason).toMatch(/stated value/);
  });

  it("accepts a silent effort", () => {
    const result = verifyExtraction(sample({ effort: null }), PAGE);

    expect(result.ok).toBe(true);
    expect(result.value?.effort).toBeNull();
  });
});
