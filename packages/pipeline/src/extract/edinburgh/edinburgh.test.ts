import { describe, expect, it } from "vitest";

import { htmlToText } from "../../verify/page-text.js";
import { verifyAndScore } from "../../verify/scoring.js";
import { discoverFundingLinks } from "./discover.js";
import {
  extractAmount,
  extractDeadline,
  extractLevels,
  extractValueText,
  statusFor,
} from "./fields.js";
import { EdinburghExtractor } from "./index.js";
import { snippetAt } from "./page.js";

const url = "https://registryservices.ed.ac.uk/student-funding/postgraduate/international/sample";
const fetchedAt = "2026-12-15";

function page(input: { title: string; lead: string; sections: string }): string {
  return [
    "<!doctype html><html><head><title>Test</title></head><body>",
    '<header><a href="/">Site chrome</a></header>',
    `<main id="main-content"><h1><span>${input.title}</span></h1>`,
    `<p class="lead">${input.lead}</p>`,
    input.sections,
    "</main><footer>© University</footer></body></html>",
  ].join("");
}

const extractor = new EdinburghExtractor();

async function extract(body: string) {
  return extractor.extract({
    url,
    body,
    pageText: htmlToText(body),
    fetchedAt,
  });
}

describe("Edinburgh amount extraction", () => {
  it("takes a stated minimum and its currency", () => {
    const claim = extractAmount(
      "The scholarship programme offers a minimum of £10,000 to students pursuing one-year postgraduate study.",
    );

    expect(claim).toMatchObject({ min: 10_000, max: null, currency: "GBP" });
    expect(claim?.snippet).toContain("£10,000");
  });

  it("takes a stated maximum", () => {
    const claim = extractAmount(
      "The maximum scholarship award available for 2026/2027 entry is £5070.",
    );

    expect(claim).toMatchObject({ min: null, max: 5070, currency: "GBP" });
  });

  it("reads a stated range as both bounds", () => {
    const claim = extractAmount("Each award is between £1,000 and £2,000.");

    expect(claim).toMatchObject({ min: 1000, max: 2000, currency: "GBP" });
  });

  it("refuses a to-be-confirmed figure and its past-year witness", () => {
    expect(
      extractAmount(
        "The stipend rate for 2026-2027 is to be confirmed (for 2025/2026 this was £25,301).",
      ),
    ).toBeNull();
  });

  it("refuses a living-cost supplement as if it were the award", () => {
    expect(
      extractAmount("Up to £1200 will also be awarded to support living costs in Edinburgh."),
    ).toBeNull();
  });
});

describe("Edinburgh deadline extraction", () => {
  it("reads one stated deadline", () => {
    const claim = extractDeadline(
      "The deadline to apply is 23:59 (UK Time) on Thursday 1st of April 2027.",
    );

    expect(claim.deadline).toBe("2027-04-01");
    expect(claim.explicitPassed).toBe(false);
  });

  it("keeps a silent deadline when several dates are stated", () => {
    const text =
      "The closing date for the Business School is 11th January 2027. The deadline for other schools is 22nd January 2027.";
    const claim = extractDeadline(text);

    expect(claim.deadline).toBeNull();
    expect(claim.dates).toEqual(["2027-01-11", "2027-01-22"]);
    expect(statusFor(claim, fetchedAt)).toBe("active");
  });

  it("closes an award whose only stated dates have passed", () => {
    const text = "The closing date was 30th January 2026. The deadline was 16th February 2026.";
    const claim = extractDeadline(text);

    expect(claim.deadline).toBeNull();
    expect(statusFor(claim, fetchedAt)).toBe("closed");
  });

  it("closes an award that says its deadline has passed with no date", () => {
    const claim = extractDeadline("The deadline has now passed.");

    expect(claim).toMatchObject({ deadline: null, explicitPassed: true });
    expect(statusFor(claim, fetchedAt)).toBe("closed");
  });

  it("lets a future stated date outrank passed wording for another school", () => {
    const text =
      "The deadline has now passed for Biological Sciences. The closing date for Chemistry is 11th January 2027.";
    const claim = extractDeadline(text);

    expect(claim.deadline).toBe("2027-01-11");
    expect(statusFor(claim, fetchedAt)).toBe("active");
  });
});

describe("Edinburgh level extraction", () => {
  it("ignores related links and prior-qualification wording", () => {
    const text = [
      "PhD scholarships for students starting their research at the University of Edinburgh.",
      "Candidates must have an honours degree at undergraduate level.",
      "The College is committed to widening access to postgraduate study.",
      "Related Links Postgraduate admission",
    ].join(" ");

    expect(extractLevels(text)?.levels).toEqual(["phd"]);
  });

  it("claims nothing when the page never names a level", () => {
    expect(extractLevels("A scholarship for study at the University of Edinburgh.")).toBeNull();
  });

  it("claims only the levels the chosen snippet states", () => {
    const text = [
      "Scholarships for PhD study at the University of Edinburgh.",
      "The University also offers postgraduate taught programmes across its colleges.",
    ].join(" ");

    const claim = extractLevels(text);

    expect(claim?.levels).toEqual(["phd"]);
    expect(claim?.snippet).toContain("PhD");
    expect(claim?.snippet).not.toContain("postgraduate taught");
  });

  it("keeps both levels when one sentence names both", () => {
    const text = "Awards are open to postgraduate masters and PhD applicants.";

    expect(extractLevels(text)?.levels).toEqual(["pg", "phd"]);
  });

  it("does not read a postgraduate office or job title as a level", () => {
    const text =
      "Contact Details Law School Postgraduate Research Office : phd.law@ed.ac.uk The Dean of Postgraduate Research hosts a session about the Open PhD competition.";

    expect(extractLevels(text)?.levels).toEqual(["phd"]);
  });

  it("ignores a prior-degree exclusion and a pathway to a further degree", () => {
    expect(
      extractLevels(
        "Not have already obtained a postgraduate degree, for example a Masters (taught or research), MPhil or PhD.",
      ),
    ).toBeNull();
    expect(
      extractLevels(
        "The LLM by Research can (but need not) be used as a pathway to further study for the degree of PhD.",
      ),
    ).toBeNull();
  });

  it("ignores a document list that only repeats a scheme name", () => {
    const text =
      "Document AHRC Doctoral Landscape Award Open Competition - Funding application form (51.89 KB / DOCX) AHRC Doctoral Landscape Award - Guidance for applicants (671.18 KB / PDF). The University of Edinburgh holds a Doctoral Landscape Award from the AHRC.";

    const claim = extractLevels(text);

    expect(claim?.levels).toEqual(["phd"]);
    expect(claim?.snippet).toContain("holds a Doctoral Landscape Award");
  });
});

describe("Edinburgh extractor", () => {
  it("builds a verified candidate from a detail page", async () => {
    const body = page({
      title: "Sample Global Scholarship",
      lead: "The University of Edinburgh offers scholarships for one-year postgraduate courses.",
      sections: [
        "<h2>Eligibility</h2>",
        "<p>Scholarships will be awarded to nationals of Ghana, Germany and Greece.</p>",
        "<h2>Applying</h2>",
        "<p>The scholarship programme offers a minimum of £10,000.</p>",
        "<p>The deadline to apply is Thursday 1st of April 2027.</p>",
        "<p>No personal statement is required; complete the online application form.</p>",
      ].join(""),
    });

    const [item] = await extract(body);

    expect(item).toBeDefined();
    expect(item?.title).toBe("Sample Global Scholarship");
    expect(item?.amount_min).toBe(10_000);
    expect(item?.amount_max).toBeNull();
    expect(item?.currency).toBe("GBP");
    expect(item?.next_deadline).toBe("2027-04-01");
    expect(item?.status).toBe("active");
    expect(item?.effort).toBe("no_essay");
    expect(item?.eligibility.levels).toEqual(["pg"]);
    expect(item?.eligibility.citizenship_in).toEqual(["DE", "GH", "GR"]);
    expect(item?.eligibility.study_countries).toEqual(["GB"]);
    expect(item?.evidence["eligibility.levels"]).toBeTruthy();

    const report = verifyAndScore({
      extraction: item,
      pageText: htmlToText(body),
      sourceSlug: "edinburgh-student-funding",
      checkedAt: "2026-12-15T10:00:00.000Z",
      httpStatus: 200,
      contentHash: "a".repeat(64),
    });

    expect(report.ok).toBe(true);
    expect(report.removed).toEqual([]);
    expect(report.confidence).toBeGreaterThanOrEqual(0.7);
  });

  it("maps the People's Republic of China alias", async () => {
    const body = page({
      title: "China Scholarships Council/University of Edinburgh Scholarships",
      lead: "Scholarships for PhD study to candidates who are citizens and permanent residents of the People's Republic of China at the time of applying.",
      sections: [
        "<h2>Eligibility</h2>",
        "<p>The award covers full tuition fees.</p>",
        "<p>Complete the online application form if you are eligible.</p>",
      ].join(""),
    });

    const [item] = await extract(body);

    expect(item?.eligibility.levels).toEqual(["phd"]);
    expect(item?.eligibility.citizenship_in).toEqual(["CN"]);
    expect(item?.eligibility.residency_in).toEqual(["CN"]);
    expect(item?.value_text).toBe("full tuition fees");
    expect(item?.amount_min).toBeNull();
    expect(item?.evidence.value_text).toBeTruthy();
  });

  it("accepts a page that never states an effort level and states a benefit", async () => {
    const body = page({
      title: "Silent Effort Scholarship",
      lead: "A scholarship for postgraduate study at the University of Edinburgh.",
      sections: [
        "<h2>Eligibility</h2>",
        "<p>Open to postgraduate applicants.</p>",
        "<p>The scholarship covers full tuition fees.</p>",
        "<p>The deadline to apply is 1 April 2027.</p>",
      ].join(""),
    });

    const [item] = await extract(body);

    expect(item?.effort).toBeNull();
    expect(item?.value_text).toBe("full tuition fees");
    expect(item?.amount_min).toBeNull();
    expect(item?.eligibility.levels).toEqual(["pg"]);
    expect(item?.evidence.value_text).toBeTruthy();
    const scored = verifyAndScore({
      extraction: item!,
      pageText: htmlToText(body),
      sourceSlug: "edinburgh-student-funding",
      checkedAt: "2026-12-15T10:00:00.000Z",
      httpStatus: 200,
      contentHash: "b".repeat(64),
    });
    expect(scored.outcome).toBe("verified");
    expect(scored.removed).toEqual([]);
  });

  it("skips a page that states no value at all", async () => {
    const body = page({
      title: "No Stated Value Scholarship",
      lead: "A scholarship for postgraduate study at the University of Edinburgh.",
      sections: [
        "<h2>Eligibility</h2>",
        "<p>Open to postgraduate applicants.</p>",
        "<p>The deadline to apply is 1 April 2027.</p>",
      ].join(""),
    });

    expect(await extract(body)).toEqual([]);
  });

  it("refuses historical and add-on benefit wording", () => {
    expect(extractValueText("This was the full tuition fees award for 2026.")).toBeNull();
    expect(extractValueText("A top-up will also be awarded for travel costs.")).toBeNull();
    expect(extractValueText("The scholarship covers full tuition fees and a stipend.")?.text).toBe(
      "full tuition fees and a stipend",
    );
  });

  it("skips a listing page with no eligibility section", async () => {
    const body = page({
      title: "School of Law",
      lead: "There are a number of funding sources available to students at the School.",
      sections: '<ul><li><a href="/student-funding/award">An award</a></li></ul>',
    });

    expect(await extract(body)).toEqual([]);
  });

  it("bounds a snippet to 30 words", () => {
    const text = `${"Context ".repeat(60)}The award is £2,000 ${"tail ".repeat(60)}`;
    const snippet = snippetAt(text, text.indexOf("£2,000"), "£2,000".length);

    expect(snippet.split(/\s+/).length).toBeLessThanOrEqual(30);
    expect(snippet.length).toBeLessThanOrEqual(400);
    expect(snippet).toContain("£2,000");
  });
});

describe("Edinburgh discovery", () => {
  it("follows only approved funding paths on the approved host", () => {
    const html = [
      "<html><body><main>",
      '<a href="/student-funding/a">A</a>',
      '<a href="/student-funding/a#again">A again</a>',
      '<a href="https://www.ed.ac.uk/student-funding/b?level=pg#frag">B</a>',
      '<a href="https://registryservices.ed.ac.uk/scholarships-and-student-funding/c">C</a>',
      '<a href="/student-funding/doc.pdf">D</a>',
      '<a href="https://example.org/student-funding/x">X</a>',
      '<a href="mailto:funding@ed.ac.uk">M</a>',
      '<a href="#top">T</a>',
      '<a href="https://www.law.ed.ac.uk/">L</a>',
      '<a href="/about">About</a>',
      "</main>",
      '<footer><a href="/student-funding/hidden">Hidden</a></footer>',
      "</body></html>",
    ].join("");

    expect(discoverFundingLinks(url, html)).toEqual([
      "https://registryservices.ed.ac.uk/student-funding/a",
      "https://registryservices.ed.ac.uk/student-funding/b",
      "https://registryservices.ed.ac.uk/scholarships-and-student-funding/c",
    ]);
  });

  it("returns nothing for a page without a main element", () => {
    expect(discoverFundingLinks(url, '<a href="/student-funding/a">A</a>')).toEqual([]);
  });
});
