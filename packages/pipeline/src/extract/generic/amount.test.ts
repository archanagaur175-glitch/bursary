import { describe, expect, it } from "vitest";

import { extractAmount, extractValueText } from "./amount.js";

describe("generic amount extraction", () => {
  it("reads US dollars, qualified symbols and suffix currency words", () => {
    expect(extractAmount("The fellowship awards $25,000 to each recipient.")).toMatchObject({
      min: 25_000,
      max: 25_000,
      currency: "USD",
    });
    expect(extractAmount("The award provides US$5,000 per year.")).toMatchObject({
      currency: "USD",
    });
    expect(extractAmount("The scholarship provides C$7,500.")).toMatchObject({
      currency: "CAD",
    });
    expect(extractAmount("The scholarship provides 15,000 euros.")).toMatchObject({
      min: 15_000,
      max: 15_000,
      currency: "EUR",
    });
    expect(extractAmount("The scholarship provides 15,000 CAD.")).toMatchObject({
      currency: "CAD",
    });
  });

  it("reads ranges with and without a repeated currency", () => {
    expect(extractAmount("The award is between $5,000 and $8,000.")).toMatchObject({
      min: 5_000,
      max: 8_000,
      currency: "USD",
    });
    expect(extractAmount("The award ranges from $1,500 to 2,500.")).toMatchObject({
      min: 1_500,
      max: 2_500,
      currency: "USD",
    });
    expect(extractAmount("The award is €1,000–€2,000.")).toMatchObject({
      min: 1_000,
      max: 2_000,
      currency: "EUR",
    });
  });

  it("reads stated minimum and maximum cues", () => {
    expect(extractAmount("The programme offers a minimum of £10,000.")).toMatchObject({
      min: 10_000,
      max: null,
      currency: "GBP",
    });
    expect(extractAmount("The maximum scholarship available is £5,070.")).toMatchObject({
      min: null,
      max: 5_070,
      currency: "GBP",
    });
    expect(extractAmount("The award provides up to $25,000.")).toMatchObject({
      min: null,
      max: 25_000,
      currency: "USD",
    });
  });

  it("reads scaled values", () => {
    expect(extractAmount("The fellowship provides 1.5 million dollars in funding.")).toMatchObject({
      min: 1_500_000,
      max: 1_500_000,
      currency: "USD",
    });
  });

  it("refuses historical, supplement, fee and applicant-cost wording", () => {
    expect(
      extractAmount("The stipend rate for 2026-2027 is to be confirmed (this was $25,301)."),
    ).toBeNull();
    expect(
      extractAmount("A top-up of $1,200 will also be awarded to support living costs."),
    ).toBeNull();
    expect(extractAmount("The application fee is $75.")).toBeNull();
    expect(extractAmount("Students will pay $5,000 toward tuition.")).toBeNull();
    expect(extractAmount("The cost of attendance is $30,000 for the academic year.")).toBeNull();
    expect(extractAmount("The award supports students in many fields.")).toBeNull();
  });

  it("returns a snippet that proves the amount", () => {
    const claim = extractAmount("The fellowship awards $25,000 to each recipient.");

    expect(claim?.snippet).toContain("$25,000");
  });
});

describe("generic stated value text", () => {
  it("reads a stated benefit phrase without a numeric figure", () => {
    expect(extractValueText("The scholarship covers full tuition and fees.")).toMatchObject({
      text: "full tuition and fees",
    });
    expect(extractValueText("The award includes a monthly stipend.")?.text).toBe("monthly stipend");
  });

  it("refuses historical, supplement, fee and negated wording", () => {
    expect(extractValueText("This was the full tuition fees award for 2026.")).toBeNull();
    expect(extractValueText("A top-up will also be awarded for travel costs.")).toBeNull();
    expect(extractValueText("Non-refundable housing deposit is required.")).toBeNull();
    expect(extractValueText("The scholarship does not cover full tuition fees.")).toBeNull();
  });
});
