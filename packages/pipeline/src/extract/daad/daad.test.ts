import { describe, expect, it } from "vitest";

import { htmlToText } from "../../verify/page-text.js";
import { verifyAndScore } from "../../verify/scoring.js";
import { extractDisciplines, extractInstitutions } from "./catalog.js";
import { extractAmount, extractLanguage, extractLevels } from "./fields.js";
import { extractValueText } from "./fields.js";
import { DaadExtractor, decodeDaadEntities, readDaadPage } from "./index.js";

const detailUrl =
  "https://www2.daad.de/deutschland/stipendium/datenbank/en/21148-scholarship-database?detail=50015171";
const fetchedAt = "2026-12-16";

interface SectionInput {
  heading: string;
  body: string;
  raw?: string;
}

function daadPage(input: {
  title: string;
  objective: string;
  sections?: SectionInput[];
  daadSuffix?: boolean;
}): string {
  const suffix = input.daadSuffix === false ? "" : " <strong>&bull; DAAD</strong>";
  const sections = (input.sections ?? [])
    .map((section) => `<h3>${section.heading}</h3>${section.raw ?? `<p>${section.body}</p>`}`)
    .join("\n");
  return [
    "<!doctype html><html><head><title>Test</title></head><body>",
    '<header><a href="/">DAAD</a></header>',
    `<main><h2 class="title">${input.title}${suffix}</h2>`,
    `<h3>Objective</h3><p>${input.objective}</p>`,
    sections,
    "</main></body></html>",
  ].join("");
}

const extractor = new DaadExtractor();

async function extract(body: string, url = detailUrl) {
  return extractor.extract({ url, body, pageText: htmlToText(body), fetchedAt });
}

describe("DAAD page parsing", () => {
  it("rejects a search or entry page without the DAAD title suffix", () => {
    const html = daadPage({
      title: "Scholarship search",
      objective: "Refine your selection.",
      daadSuffix: false,
    });

    expect(readDaadPage(detailUrl, html)).toBeNull();
  });

  it("decodes Latin-1 entities for display only", () => {
    expect(decodeDaadEntities("Universit&auml;t M&uuml;nchen &amp; Co")).toBe(
      "Universität München & Co",
    );
  });
});

describe("DAAD levels, amounts and language", () => {
  it("takes the level from the sentence naming the most levels", () => {
    const page = readDaadPage(
      detailUrl,
      daadPage({
        title: "Example Fellowship",
        objective:
          "The fellowship supports Master&acute;s students and doctoral candidates. " +
          "Only applicants with a Master's degree may apply.",
      }),
    );

    expect(page).not.toBeNull();
    const claim = extractLevels(page!.titleRaw, page!.sections);
    expect(claim?.levels).toEqual(["pg", "phd"]);
  });

  it("refuses a first-degree exclusion and leaves an unstated level null", () => {
    const sections = [
      {
        heading: "Who can apply?",
        body: "Applicants must have completed a first degree (Bachelor) in engineering.",
        rawHtml: "",
      },
    ];

    expect(extractLevels("Example Fellowship", sections)).toBeNull();
  });

  it("reads a monthly stipend in euros and refuses ambiguous monthly cues", () => {
    const claim = extractAmount([
      { heading: "Value", body: "Scholarship payments of 2.100 euros a month.", rawHtml: "" },
    ]);

    expect(claim).toMatchObject({ amount: 2100, currency: "EUR" });
    expect(
      extractAmount([
        {
          heading: "Value",
          body: "Monthly payments are 992 euros. Monthly payments are 500 euros.",
          rawHtml: "",
        },
      ]),
    ).toBeNull();
  });

  it("reads standard German and English instruction, and a German-only anchor", () => {
    const standard = extractLanguage([
      {
        heading: "Language requirements",
        body:
          "The language of instruction for study programmes in Germany is German. " +
          "In international programmes, the language of instruction is English, or German and English.",
        rawHtml: "",
      },
    ]);
    const germanOnly = extractLanguage([
      {
        heading: "Language",
        body: "For study courses in German (scholarship includes a preparatory language course).",
        rawHtml: "",
      },
    ]);

    expect(standard?.codes).toEqual(["de", "en"]);
    expect(germanOnly?.codes).toEqual(["de"]);
  });
});

describe("DAAD disciplines and institutions", () => {
  it("skips a universal phrase and quoted award names do not trigger it", () => {
    const universal = readDaadPage(
      detailUrl,
      daadPage({
        title: "Example Fellowship",
        objective: "Open to all academic disciplines and any field of study.",
      }),
    );
    const quoted = readDaadPage(
      detailUrl,
      daadPage({
        title: "Example Fellowship",
        objective: "The award called ‘all disciplines’ supports students in engineering studies.",
      }),
    );

    expect(extractDisciplines(universal!)).toBeNull();
    expect(extractDisciplines(quoted!)?.codes).toEqual(["07"]);
  });

  it("ignores a faculty name and maps explicit terms to broad fields", () => {
    const page = readDaadPage(
      detailUrl,
      daadPage({
        title: "Example Fellowship",
        objective:
          "The Faculty of Engineering provides training; students study mathematics and economics.",
      }),
    );
    const claim = extractDisciplines(page!);

    expect(claim?.codes).toEqual(["03", "05"]);
    expect(claim?.names).toEqual([
      "Social sciences, journalism and information",
      "Natural sciences, mathematics and statistics",
    ]);
  });

  it("reads the selected universities from an explicit sentence and decodes names", () => {
    const page = readDaadPage(
      detailUrl,
      daadPage({
        title: "Example Fellowship",
        objective:
          "The selected German universities for the cohort 2027 are Technische Universit&auml;t Chemnitz, Hochschule Offenburg and Hochschule Schmalkalden.",
      }),
    );
    const claim = extractInstitutions(page!);

    expect(claim?.names).toEqual([
      "Technische Universität Chemnitz",
      "Hochschule Offenburg",
      "Hochschule Schmalkalden",
    ]);
    expect(claim?.snippet).toContain("Technische Universit&auml;t Chemnitz");
  });

  it("reads strong host names and removes city and abbreviation suffixes", () => {
    const section: SectionInput = {
      heading: "What can be funded?",
      body:
        "The scholarships at the two selected Jordanian universities are available in the following fields: " +
        "Jordan University of Science and Technology, Irbid (JUST) M.Sc. Computer Science " +
        "German Jordanian University, Amman (GJU) M.A. Social Work.",
      raw:
        "<p>The scholarships at the two selected Jordanian universities are available in the following fields: " +
        "<strong>Jordan University of Science and Technology, Irbid (JUST)</strong> M.Sc. Computer Science " +
        "<strong>German Jordanian University, Amman (GJU)</strong> M.A. Social Work." +
        "<strong>Please note the language requirements</strong></p>",
    };
    const page = readDaadPage(
      detailUrl,
      daadPage({
        title: "Example Fellowship",
        objective: "The programme supports Master's studies in engineering.",
        sections: [section],
      }),
    );
    const claim = extractInstitutions(page!);

    expect(claim?.names).toEqual([
      "Jordan University of Science and Technology",
      "German Jordanian University",
    ]);
    expect(claim?.snippet).toContain("Jordan University of Science and Technology");
  });
});

describe("DAAD extractor", () => {
  it("extracts a complete verified candidate and decodes display fields", async () => {
    const body = daadPage({
      title: "Example Engineering Fellowship",
      objective:
        "The programme supports Master's studies in engineering and computer science. " +
        "The selected German universities are Technische Universit&auml;t Chemnitz and Hochschule Offenburg.",
      sections: [
        { heading: "Value", body: "Scholarship payments of 992 euros a month." },
        {
          heading: "Language requirements",
          body:
            "The language of instruction for study programmes in Germany is German. " +
            "In international programmes, the language of instruction is English, or German and English.",
        },
        {
          heading: "Application documents",
          body: "Please submit a comprehensive statement about your research plans.",
        },
      ],
    });
    const candidates = await extract(body);

    expect(candidates).toHaveLength(1);
    const candidate = candidates[0]!;
    expect(candidate).toMatchObject({
      title: "Example Engineering Fellowship",
      provider_name: "German Academic Exchange Service (DAAD)",
      provider_country: "DE",
      provider_url: "https://www.daad.de",
      award_type: "fellowship",
      amount_min: 992,
      amount_max: 992,
      currency: "EUR",
      effort: "essay",
      status: "active",
      next_deadline: null,
      confidence: 0.75,
    });
    expect(candidate.eligibility.levels).toEqual(["pg"]);
    expect(candidate.eligibility.language).toEqual(["de", "en"]);
    expect(candidate.eligibility.disciplines).toEqual([
      "Information and communication technologies",
      "Engineering, manufacturing and construction",
    ]);
    expect(candidate.eligibility.institutions).toEqual([
      "Technische Universität Chemnitz",
      "Hochschule Offenburg",
    ]);
    const scored = verifyAndScore({
      extraction: candidate,
      pageText: htmlToText(body),
      sourceSlug: "daad-scholarship-database",
      checkedAt: "2026-12-16T12:00:00.000Z",
      httpStatus: 200,
      contentHash: "0".repeat(64),
    });
    expect(scored.outcome).toBe("verified");
    expect(scored.removed).toEqual([]);
  });

  it("accepts a silent effort and stated benefit text, and skips a page with no level or value", async () => {
    const silentEffort = daadPage({
      title: "Example Tuition Fellowship",
      objective: "The programme supports Master's studies in engineering.",
      sections: [
        { heading: "Value", body: "The scholarship covers full tuition fees." },
        {
          heading: "Application documents",
          body: "Please submit a comprehensive statement about your research plans.",
        },
      ],
    });
    const noLevel = daadPage({
      title: "Example Fellowship",
      objective: "The programme supports studies in engineering.",
      sections: [{ heading: "Value", body: "The scholarship covers full tuition fees." }],
    });
    const noValue = daadPage({
      title: "Example Fellowship",
      objective: "The programme supports Master's studies in engineering.",
      sections: [{ heading: "Application documents", body: "Please submit an essay." }],
    });

    const enriched = await extract(silentEffort);
    expect(enriched).toHaveLength(1);
    expect(enriched[0]).toMatchObject({
      amount_min: null,
      amount_max: null,
      currency: null,
      value_text: "full tuition fees",
      effort: "essay",
    });
    expect(enriched[0]?.evidence.value_text).toBeTruthy();
    const scored = verifyAndScore({
      extraction: enriched[0]!,
      pageText: htmlToText(silentEffort),
      sourceSlug: "daad-scholarship-database",
      checkedAt: "2026-12-16T12:00:00.000Z",
      httpStatus: 200,
      contentHash: "1".repeat(64),
    });
    expect(scored.outcome).toBe("verified");
    expect(scored.removed).toEqual([]);

    expect(await extract(noLevel)).toEqual([]);
    expect(await extract(noValue)).toEqual([]);
  });

  it("reads stated benefit text only from value sections", () => {
    expect(
      extractValueText([
        { heading: "Value", body: "The award includes a monthly stipend.", rawHtml: "" },
      ]),
    ).toMatchObject({ text: "monthly stipend" });
    expect(
      extractValueText([
        { heading: "Objective", body: "The scholarship covers full tuition fees.", rawHtml: "" },
      ]),
    ).toBeNull();
  });
});
