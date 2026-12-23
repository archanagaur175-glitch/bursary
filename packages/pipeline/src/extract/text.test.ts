import { describe, expect, it } from "vitest";

import { classifyEffort } from "../normalize/effort.js";
import {
  clip,
  snippetAt,
  snippetFor,
  splitSentences,
  statedValuePhrase,
  valueTextClaim,
} from "./text.js";

describe("text helpers", () => {
  it("keeps an abbreviation from ending a sentence", () => {
    const text = "Bring transcripts (e.g. your degree) and a CV. The deadline is in May.";
    const sentences = splitSentences(text);

    expect(sentences).toHaveLength(2);
    expect(sentences[0]?.text).toBe("Bring transcripts (e.g. your degree) and a CV.");
    expect(sentences[1]?.text).toBe("The deadline is in May.");
  });

  it("does not split times, decimals or initials inside words", () => {
    const text = "Doors open at 11.00am. The average is 2.5 points. Read more at 11.30.";
    const sentences = splitSentences(text);

    expect(sentences).toHaveLength(3);
    expect(sentences[0]?.text).toBe("Doors open at 11.00am.");
    expect(sentences[1]?.text).toBe("The average is 2.5 points.");
  });

  it("splits on question marks and exclamation marks too", () => {
    const sentences = splitSentences("Are you eligible? Yes! Apply by May.");

    expect(sentences.map((entry) => entry.text)).toEqual([
      "Are you eligible?",
      "Yes!",
      "Apply by May.",
    ]);
  });

  it("bounds a snippet to 30 words and 380 characters", () => {
    const text = `${"Context ".repeat(60)}The award is 1,400 euros ${"tail ".repeat(60)}`;
    const snippet = snippetAt(text, text.indexOf("1,400"), "1,400".length);

    expect(snippet.split(/\s+/).length).toBeLessThanOrEqual(30);
    expect(snippet.length).toBeLessThanOrEqual(380);
    expect(snippet).toContain("1,400");
  });

  it("returns the first match as a bounded snippet", () => {
    const claim = snippetFor("The value is 1,400 euros per month.", /1,400 euros/);

    expect(claim?.match).toBe("1,400 euros");
    expect(claim?.snippet).toBe("The value is 1,400 euros per month.");
  });

  it("clips a summary at a word boundary", () => {
    const clipped = clip("A long sentence ".repeat(30), 40);

    expect(clipped.length).toBeLessThanOrEqual(40);
    expect(clipped.endsWith("long")).toBe(true);
  });
});

describe("stated benefit phrases", () => {
  it("takes only narrow benefit phrases from a sentence", () => {
    expect(statedValuePhrase("The award covers full tuition fees.")).toBe("full tuition fees");
    expect(statedValuePhrase("It provides a monthly stipend to graduate students.")).toBe(
      "monthly stipend",
    );
    expect(statedValuePhrase("The award covers full tuition and fees.")).toBe(
      "full tuition and fees",
    );
    expect(statedValuePhrase("A scholarship for postgraduate study.")).toBeNull();
    expect(statedValuePhrase("The deadline is 1 April 2027.")).toBeNull();
  });

  it("returns a verbatim snippet and allows skipping sentences", () => {
    const text =
      "This was the full tuition fees. The scholarship covers full tuition fees for one year.";
    const claim = valueTextClaim(text, (sentence) => sentence.includes("This was"));
    expect(claim).toEqual({
      text: "full tuition fees",
      snippet: "The scholarship covers full tuition fees for one year.",
    });
    expect(valueTextClaim("Nothing about benefits here.")).toBeNull();
  });

  it("recognises waivers, housing, materials and cost-of-attendance benefits", () => {
    expect(statedValuePhrase("The award covers a full tuition waiver.")).toBe(
      "full tuition waiver",
    );
    expect(statedValuePhrase("It provides housing and course materials.")).toBe(
      "housing and course materials",
    );
    expect(statedValuePhrase("The scholarship funds room and board.")).toBe("room and board");
    expect(statedValuePhrase("The package covers the full cost of attendance.")).toBe(
      "full cost of attendance",
    );
    expect(statedValuePhrase("It pays educational expenses up to the limit.")).toBe(
      "educational expenses",
    );
    expect(statedValuePhrase("A living stipend is included.")).toBe("living stipend");
  });

  it("refuses locally negated benefits but keeps a later positive clause", () => {
    expect(statedValuePhrase("The scholarship does not cover full tuition fees.")).toBeNull();
    expect(statedValuePhrase("No stipend is provided.")).toBeNull();
    expect(
      statedValuePhrase("There is no application fee, and the award covers full tuition."),
    ).toBe("full tuition");
    expect(
      statedValuePhrase("It does not cover books, but provides housing and a monthly stipend."),
    ).toBe("housing and a monthly stipend");
    expect(
      statedValuePhrase("The award does not cover books, housing or full tuition fees."),
    ).toBeNull();
  });

  it("recognises plural benefits, tuition-free and housing subsidies without matching accommodations", () => {
    expect(statedValuePhrase("The program provides stipends for scholars.")).toBe("stipends");
    expect(statedValuePhrase("The fellowship offers full scholarships to graduates.")).toBe(
      "full scholarships",
    );
    expect(statedValuePhrase("Residents can attend college tuition-free.")).toBe("tuition-free");
    expect(statedValuePhrase("It adds a housing subsidy for summer scholars.")).toBe(
      "housing subsidy",
    );
    expect(statedValuePhrase("Share living accommodations with a host.")).toBeNull();
  });

  it("refuses a hyphen suffix on a benefit phrase", () => {
    expect(statedValuePhrase("A tuition-paying family may apply.")).toBeNull();
  });

  it("lets a caller skip an earlier phrase and accept a later one", () => {
    let seen = 0;
    const accepted = statedValuePhrase("The tuition award funds a living stipend.", () => {
      seen += 1;
      return true;
    });
    expect(accepted).toBe("tuition");

    const skipped = statedValuePhrase(
      "The tuition award funds a living stipend.",
      (sentence, phrase, at, length) => {
        expect(sentence.length).toBeGreaterThan(at + length);
        return phrase !== "tuition";
      },
    );
    expect(skipped).toBe("living stipend");
    expect(seen).toBeGreaterThan(0);
  });

  it("passes the raw matched length to the accept predicate", () => {
    const sentence = "The award covers full   tuition waiver for one year.";
    const lengths: number[] = [];
    const result = statedValuePhrase(sentence, (_sentence, phrase, _at, length) => {
      expect(phrase).toBe("full tuition waiver");
      lengths.push(length);
      return true;
    });
    expect(result).toBe("full tuition waiver");
    expect(lengths).toEqual(["full   tuition waiver".length]);

    expect(valueTextClaim(sentence, undefined, () => false)).toBeNull();
  });
});

describe("extended essay wording", () => {
  it("recognises a comprehensive statement about the applicant", () => {
    expect(classifyEffort("Submit a comprehensive statement about your background.")).toBe("essay");
    expect(classifyEffort("Include a detailed statement on your research plans.")).toBe("essay");
  });

  it("recognises a statement of reasons", () => {
    expect(classifyEffort("Write a statement of reasons for your choice.")).toBe("essay");
  });
});
