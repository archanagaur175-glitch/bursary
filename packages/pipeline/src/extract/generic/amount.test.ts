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

  it("refuses household income, examples and eligibility-value figures", () => {
    expect(
      extractAmount("Families earning $80,000 or less may apply for a $5,000 scholarship."),
    ).toBeNull();
    expect(
      extractAmount("The scholarship is open to households with annual income below $60,000."),
    ).toBeNull();
    expect(
      extractAmount(
        "For example, a student who enrolls in 14 hours and pays $5,067 tuition would receive the scholarship.",
      ),
    ).toBeNull();
    expect(extractAmount("The stipend is paid at a flat rate of $2,000 per month.")).toBeNull();
    expect(extractAmount("The award also offers an example stipend of $1,000.")).toBeNull();
  });

  it("reads labeled minimum and maximum pairs with intervening years", () => {
    expect(extractAmount("Award Minimum: $200 2026-2027 Award Maximum: $14,086")).toMatchObject({
      min: 200,
      max: 14_086,
      currency: "USD",
    });
    expect(extractAmount("Award Maximum: $14,086 Award Minimum: $200")).toMatchObject({
      min: 200,
      max: 14_086,
      currency: "USD",
    });
  });

  it("accepts a zero lower bound in a range but refuses a standalone zero", () => {
    expect(extractAmount("Awards range from $0 to $3,500 per year.")).toMatchObject({
      min: 0,
      max: 3_500,
      currency: "USD",
    });
    expect(extractAmount("The scholarship offers $0 in funding.")).toBeNull();
    expect(extractAmount("Awards range from $0 to $0 per year.")).toBeNull();
  });

  it("reads a stated maximum when wording says a figure must not exceed a cap", () => {
    expect(
      extractAmount(
        "SUPPLEMENTAL FUNDING AMOUNT The total amount of funding requested must not exceed $55,000 per student per six-month period.",
      ),
    ).toMatchObject({
      min: null,
      max: 55_000,
      currency: "USD",
    });
    expect(extractAmount("Awards shall not exceed €10,000 per year.")).toMatchObject({
      min: null,
      max: 10_000,
      currency: "EUR",
    });
  });

  it("returns a snippet that proves the amount", () => {
    const claim = extractAmount("The fellowship awards $25,000 to each recipient.");

    expect(claim?.snippet).toContain("$25,000");
  });

  it("refuses eligibility-income, aid-index and applicant-cost figures observed live", () => {
    expect(
      extractAmount(
        "The scholarship has income limits: $125,000 or less net taxable income (NTI) for the household.",
      ),
    ).toBeNull();
    expect(extractAmount("Charged at least $200 tuition per year.")).toBeNull();
    expect(
      extractAmount(
        "A Student Aid Index (SAI) over $10,000 makes a student ineligible for this scholarship.",
      ),
    ).toBeNull();
    expect(
      extractAmount(
        "Students must have an AGI less than $49,999, and maintain a 2.0 GPA for this scholarship.",
      ),
    ).toBeNull();
    expect(
      extractAmount(
        "The scholarship is for Utah residents who have annual family income and assets each totaling less than $100,000.",
      ),
    ).toBeNull();
    expect(
      extractAmount(
        "UT Promise Scholarship is offered to students who have an adjusted gross income (AGI) of $75,000 or less per year.",
      ),
    ).toBeNull();
    expect(extractAmount("Your infographic could win you a $5,000 scholarship!")).toBeNull();
  });

  it("reads a capped award figure as a maximum when the sentence says whichever is less", () => {
    expect(
      extractAmount(
        "The award is $3,535 per semester or the actual tuition charged, whichever is less.",
      ),
    ).toMatchObject({ min: null, max: 3_535, currency: "USD" });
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

  it("refuses eligibility-value wording as a stated benefit", () => {
    expect(
      extractValueText("Undocumented students eligible for in-state tuition may qualify."),
    ).toBeNull();
    expect(
      extractValueText("Students who qualify for tuition may apply for this scholarship."),
    ).toBeNull();
  });

  it("refuses programme labels, rate definitions and estimated caps observed live", () => {
    expect(extractValueText("Share living accommodations with a host family.")).toBeNull();
    expect(extractValueText("Enhanced Tuition Award (ETA) students can qualify.")).toBeNull();
    expect(
      extractValueText(
        "a regularly organized summer term for which a separate tuition charge is made",
      ),
    ).toBeNull();
    expect(
      extractValueText(
        "Application Award Eligibility Help & Resources Tuition award for students in STEM.",
      ),
    ).toBeNull();
    expect(
      extractValueText(
        "Scholarship Court Reporter Equipment Grant Iowa Tuition Grant Iowa Workforce Grant",
      ),
    ).toBeNull();
    expect(
      extractValueText(
        "is based on the cost of tuition set by the administering agency for a student",
      ),
    ).toBeNull();
    expect(
      extractValueText("The Housing Authority of Baltimore City Police Force; 14."),
    ).toBeNull();
    expect(
      extractValueText(
        "Juvenile Justice Workforce Tuition Assistance Program will continue to receive awards.",
      ),
    ).toBeNull();
    expect(
      extractValueText(
        "These award amounts are based on international students receiving out-of-state tuition and fee charges.",
      ),
    ).toBeNull();
    expect(
      extractValueText(
        "The HOPE Scholarship may be combined with any financial aid up to the full estimated cost of attendance.",
      ),
    ).toBeNull();
    expect(
      extractValueText(
        "residents of Utah or non-residents from states other than those eligible for the Western Undergraduate Exchange (WUE) Tuition Rate.",
      ),
    ).toBeNull();
    expect(
      extractValueText(
        "This is a tuition rate for eligible transfer students who are a permanent resident of a WUE State.",
      ),
    ).toBeNull();
  });

  it("refuses benefit phrases read from definitions and programme labels observed live", () => {
    expect(
      extractValueText(
        "TOPS Tech Award Amounts TOPS Award Amount The TOPS Tech Award pays the TOPS Award Amount, which is based on the cost of tuition set by the administering agency for a student at that particular institution for the 2016-2017 academic year unless increased by an Act of the Legislature.",
      ),
    ).toBeNull();
    expect(
      extractValueText(
        "You may be eligible to receive payment for attendance at a regularly organized summer term for which a separate tuition charge is made, provided you: Earn a minimum of 24 credits applicable to your degree in the prior two semesters.",
      ),
    ).toBeNull();
    expect(
      extractValueText(
        "Guidance Award Amount Upon receiving your Tuition Assistance Program (TAP) award estimate, please note that this figure represents the amount you would be eligible to receive if you were enrolled",
      ),
    ).toBeNull();
    expect(
      extractValueText(
        "Your TAP award will be adjusted based on actual credits taken and actual tuition.",
      ),
    ).toBeNull();
    expect(
      extractValueText(
        "Employment as a nurse at a health maintenance organization (HMO) or a physician's private office does not meet the service requirement.",
      ),
    ).toBeNull();
  });

  it("keeps genuine stated benefits observed live", () => {
    const sample = (sentence: string): string | null => extractValueText(sentence)?.text ?? null;

    expect(
      sample(
        "Receive up to $6,000 for tuition expenses Adjusted combined federal household income of $125,000 or less Pursuing an undergraduate degree at participating private college or university Enrolled in full-time study",
      ),
    ).toBe("tuition expenses");
    expect(
      sample("This is a grant covering tuition, fees, books and supplies for dependents."),
    ).toBe("tuition");
    expect(
      sample("Each year Gates Cambridge offers ~80 full scholarships to outstanding applicants."),
    ).toBe("full scholarships");
    expect(
      sample("The fellowship includes a housing subsidy for scholars who do not reside at home."),
    ).toBe("housing subsidy");
    expect(
      sample("The Fellowship offers full funding for one year of master’s-level study in France."),
    ).toBe("full funding");
    expect(
      sample("The program provides stipends, language training, and professional placement."),
    ).toBe("stipends");
    expect(sample("The award covers all reasonable educational costs for the scholar.")).toBe(
      "educational costs",
    );
    expect(sample("All host organizations provide a local living stipend for each fellow.")).toBe(
      "living stipend",
    );
    expect(sample("The award covers educational and living expenses.")).toBe("living expenses");
    expect(sample("The fellowship covers tuition and fees, accommodation, and living costs.")).toBe(
      "tuition and fees, accommodation",
    );
    expect(
      sample(
        "Students from families earning $125,000 or less can attend a state-operated SUNY or CUNY college tuition-free.",
      ),
    ).toBe("tuition-free");
    expect(
      sample(
        "Funding is discretionary and can be used towards any direct or indirect cost of attendance.",
      ),
    ).toBe("cost of attendance");
    expect(
      sample(
        "Covers cost of attendance at a state-operated SUNY or the actual cost of attendance, whichever is less.",
      ),
    ).toBe("cost of attendance");
    expect(sample("Award : Tuition & Mandatory Fees; 4-year award Deadline : November 1")).toBe(
      "Tuition & Mandatory Fees",
    );
    expect(
      sample("The Zell Miller Scholarship pays the standard undergraduate tuition rate."),
    ).toBe("tuition");
    expect(
      sample(
        "four years of tuition and mandatory fees are covered by grant and scholarship assistance",
      ),
    ).toBe("tuition and mandatory fees");
    expect(
      sample("is awarded toward the cost of tuition annually to the winner of each category."),
    ).toBe("tuition");
    expect(
      sample("West Virginia Invests covers your tuition to any state Community College."),
    ).toBe("tuition");
    expect(
      sample(
        "eligible College Bound students get free public college tuition, or an equivalent amount.",
      ),
    ).toBe("tuition");
    expect(
      sample("Maximum NGG awards can also include a one-time allowance for books and supplies."),
    ).toBe("books and supplies");
    expect(
      sample(
        "the scholarship award is equivalent to 100% of the annual tuition, mandatory fees, and room and board.",
      ),
    ).toBe("tuition");
    expect(
      sample(
        "An annual award shall be at least 50 percent of the student’s actual annual tuition and mandatory fees.",
      ),
    ).toBe("tuition and mandatory fees");
    expect(
      sample(
        "The fellowship offers: Five-year award with support: $37,000 stipend plus cost of education.",
      ),
    ).toBe("stipend");
    expect(
      sample("The funds may be used to pay for educational expenses including tuition and fees."),
    ).toBe("educational expenses");
    expect(
      sample(
        "This program is intended to cover any remaining gap between federal and state grants/scholarships and tuition and qualified fees.",
      ),
    ).toBe("tuition");
    expect(sample("LAICU Award Amount Tuition and Fees or $8,500 (whichever is less)")).toBe(
      "Tuition and Fees",
    );
  });
});
