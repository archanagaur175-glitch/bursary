import { describe, expect, it } from "vitest";

import {
  auditEvidence,
  countWords,
  evidenceMapSchema,
  evidenceSnippet,
  isVerbatim,
  normalizeWhitespace,
  requiredEvidenceKeys,
  requiredSeedEvidenceKeys,
} from "./evidence.js";

describe("evidence helpers", () => {
  it("collapses whitespace and counts words", () => {
    expect(normalizeWhitespace("  a\n\n b\t c ")).toBe("a b c");
    expect(countWords("  a\n\n b\t c ")).toBe(3);
    expect(countWords("   ")).toBe(0);
  });

  it("matches verbatim snippets across line wrapping", () => {
    const page = "Award value\nis up to EUR 25,000 per year.";
    expect(isVerbatim("is up to EUR 25,000 per year", page)).toBe(true);
    expect(isVerbatim("is up to EUR 30,000 per year", page)).toBe(false);
    expect(isVerbatim("   ", page)).toBe(false);
  });

  it("rejects snippets longer than 30 words", () => {
    const okay = Array.from({ length: 30 }, () => "word").join(" ");
    const tooLong = `${okay} extra`;

    expect(evidenceSnippet.safeParse(okay).success).toBe(true);
    expect(evidenceSnippet.safeParse(tooLong).success).toBe(false);
    expect(evidenceSnippet.safeParse("").success).toBe(false);
  });

  it("requires evidence only for values that are present", () => {
    const keys = requiredEvidenceKeys({
      amount_max: 25000,
      next_deadline: null,
      apply_url: "",
      evidence: {},
      eligibility: {
        levels: ["pg"],
        study_countries: [],
        need_based: null,
        merit_based: true,
      },
    });

    expect(keys).toContain("amount_max");
    expect(keys).toContain("eligibility.levels");
    expect(keys).toContain("eligibility.merit_based");
    expect(keys).not.toContain("next_deadline");
    expect(keys).not.toContain("apply_url");
    expect(keys).not.toContain("eligibility.study_countries");
    expect(keys).not.toContain("eligibility.need_based");
  });

  it("reports missing, unverified and malformed evidence separately", () => {
    const value = {
      amount_max: 25000,
      currency: "EUR",
      next_deadline: "2027-01-15",
      eligibility: { levels: ["pg"] },
    };
    const evidence = {
      amount_max: "up to EUR 25,000 per year",
      currency: "awarded in euros",
      next_deadline: Array.from({ length: 31 }, () => "word").join(" "),
    };
    const page = "Scholars receive up to EUR 25,000 per year. Apply by 15 January 2027.";

    const audit = auditEvidence(value, evidence, page);

    expect(audit.missing).toEqual(["eligibility.levels"]);
    expect(audit.unverified).toEqual(["currency", "next_deadline"]);
    expect(audit.malformed).toEqual(["next_deadline"]);
  });

  it("rejects evidence keys that are not known field paths", () => {
    expect(evidenceMapSchema.safeParse({ amount_max: "up to EUR 25,000" }).success).toBe(true);
    expect(evidenceMapSchema.safeParse({ amountMax: "up to EUR 25,000" }).success).toBe(false);
  });

  it("requires seed evidence only for amount, deadline and eligibility claims", () => {
    const value = {
      title: "Example Scholarship",
      source_url: "https://example.edu/award",
      status: "active",
      amount_max: 25000,
      currency: "EUR",
      eligibility: { levels: ["pg"], citizenship_in: ["IN"] },
    };

    expect(requiredSeedEvidenceKeys(value)).toEqual([
      "amount_max",
      "currency",
      "eligibility.levels",
      "eligibility.citizenship_in",
    ]);
  });

  it("requires seed evidence for a stated text value and accepts its key", () => {
    const value = {
      value_text: "full tuition fees",
      eligibility: { levels: ["pg"] },
    };

    expect(requiredSeedEvidenceKeys(value)).toEqual(["value_text", "eligibility.levels"]);
    expect(evidenceMapSchema.safeParse({ value_text: "full tuition fees" }).success).toBe(true);
  });

  it("audits against an explicit key list without skipping missing ones", () => {
    const value = { title: "Example", amount_max: 25000 };
    const audit = auditEvidence(value, { title: "Example" }, "Example award of 25000", [
      "title",
      "amount_max",
    ]);

    expect(audit.missing).toEqual(["amount_max"]);
    expect(audit.unverified).toEqual([]);
  });
});
