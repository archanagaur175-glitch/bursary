import { readFileSync } from "node:fs";

import { renderToStaticMarkup } from "react-dom/server";

import { describe, expect, it } from "vitest";

import type { MatchResult } from "../match/evaluate";
import type { ScholarshipRow } from "../search/query";
import { statusTone } from "./badges";
import { CountTicker } from "./count-ticker";
import { ScholarshipCard } from "./scholarship-card";

const read = (path: string): string => readFileSync(new URL(path, import.meta.url), "utf8");

const row: ScholarshipRow = {
  slug: "example-award",
  title: "Example Global Award",
  summary: "A fully funded award for postgraduate study.",
  providerName: "Example Foundation",
  providerCountry: "DE",
  awardType: "full_ride",
  amountMin: 5000,
  amountMax: 9000,
  currency: null,
  valueText: null,
  effort: "essay_refs",
  status: "active",
  nextDeadline: "2026-12-17",
  confidence: 0.8,
  lastVerifiedAt: "2026-12-03",
  levels: ["pg", "phd"],
  studyCountries: ["DE"],
};

const render = (overrides: Partial<ScholarshipRow> = {}) =>
  renderToStaticMarkup(<ScholarshipCard row={{ ...row, ...overrides }} today="2026-12-10" />);

const match: MatchResult = {
  score: 82,
  earned: 70,
  possible: 85,
  excluded: false,
  reasons: [
    {
      id: "level",
      label: "Study level",
      detail: "Open at Postgraduate level, where you are applying.",
      state: "match",
      weight: 20,
      hard: true,
    },
    {
      id: "studyCountry",
      label: "Study destination",
      detail: "The award is in France; you chose Germany.",
      state: "mismatch",
      weight: 15,
      hard: false,
    },
  ],
};

describe("the scholarship card", () => {
  it("names itself by its title for assistive technology", () => {
    const html = render();
    expect(html).toContain('id="scholarship-example-award-title"');
    expect(html).toContain('aria-labelledby="scholarship-example-award-title"');
    expect(html).toContain("Example Global Award");
  });

  it("shows the provider, study levels, summary and award type", () => {
    const html = render();
    expect(html).toContain("Example Foundation · Germany · Postgraduate, Doctorate");
    expect(html).toContain("A fully funded award for postgraduate study.");
    expect(html).toContain("Full ride");
  });

  it("states the amount beside its meter", () => {
    const html = render();
    expect(html).toContain("Award");
    expect(html).toContain("5,000–9,000");
    expect(html).toContain("margin-left");
    expect(html).toContain("bg-accent");
  });

  it("says the amount is unknown instead of drawing a guess", () => {
    const html = render({ amountMin: null, amountMax: null, currency: null });
    expect(html).toContain("Amount unknown");
    expect(html).not.toContain("margin-left");
  });

  it("shows a stated text value and an unknown effort honestly", () => {
    const html = render({
      amountMin: null,
      amountMax: null,
      currency: null,
      valueText: "Full tuition and fees",
      effort: null,
    });
    expect(html).toContain("Full tuition and fees");
    expect(html).toContain("Unknown");
    expect(html).not.toContain("Amount unknown");
    expect(html).not.toContain("margin-left");
  });

  it("fills the effort pips and names the level", () => {
    const html = render();
    expect(html).toContain("Essay + references");
    expect(html.match(/h-2 flex-1 rounded-full/g)).toHaveLength(5);
  });

  it("shows the status, verification and urgency", () => {
    const html = render();
    expect(html).toContain("Open now");
    expect(html).toContain("Verified");
    expect(html).toContain("Closes in 7 days");
    expect(html).toContain("Source checked 3 Dec 2026");
  });

  it("marks a passed deadline and an unknown one honestly", () => {
    expect(render({ nextDeadline: "2026-12-01" })).toContain("Deadline passed");
    const unknown = render({ nextDeadline: null, lastVerifiedAt: null });
    expect(unknown).toContain("Deadline unknown");
    expect(unknown).toContain("Unverified");
    expect(unknown).toContain("Source not yet verified");
  });

  it("shows the fit panel only when a match is supplied", () => {
    const withMatch = renderToStaticMarkup(
      <ScholarshipCard row={row} today="2026-12-10" match={match} />,
    );
    expect(withMatch).toContain("Fit 82/100");
    expect(withMatch).toContain("Why this matches");
    expect(render()).not.toContain("Why this matches");
  });
});

describe("status tones", () => {
  it("maps meaning, not decoration", () => {
    expect(statusTone("active")).toBe("success");
    expect(statusTone("upcoming")).toBe("accent");
    expect(statusTone("rolling")).toBe("accent");
    expect(statusTone("expected")).toBe("warn");
    expect(statusTone("unverified")).toBe("warn");
    expect(statusTone("closed")).toBe("danger");
    expect(statusTone("something-new")).toBe("neutral");
  });
});

describe("the count ticker", () => {
  it("renders the count with its noun and a single live announcement", () => {
    const html = renderToStaticMarkup(<CountTicker value={22} />);
    expect(html).toContain("22");
    expect(html).toContain("scholarships");
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('aria-atomic="true"');
    expect(html).toContain('aria-hidden="true"');
  });

  it("uses the singular for one result", () => {
    const html = renderToStaticMarkup(<CountTicker value={1} />);
    expect(html).toContain("1 scholarship");
    expect(html).not.toContain("scholarships");
  });
});

describe("the discover page", () => {
  it("renders each row through the card and the results header", () => {
    const page = read("../../app/(discover)/page.tsx");
    expect(page).toContain("<ScholarshipCard row={row} today={today} />");
    expect(page).toContain("<ResultsHeader filter={filter} total={result.total} />");
  });
});
