import { readFileSync } from "node:fs";

import { renderToStaticMarkup } from "react-dom/server";

import { describe, expect, it, vi } from "vitest";

import { DrawerShell } from "./drawer-shell";
import { ScholarshipDetail, DetailUnavailable } from "./scholarship-detail";
import type { ScholarshipDetail as ScholarshipDetailData } from "./detail";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ back: vi.fn(), push: vi.fn() }),
}));

const read = (path: string): string => readFileSync(new URL(path, import.meta.url), "utf8");

const detail: ScholarshipDetailData = {
  slug: "example-award",
  title: "Example Global Award",
  summary: "A fully funded award for postgraduate study.",
  providerName: "Example Foundation",
  providerCountry: "DE",
  providerUrl: "https://example.org",
  sourceUrl: "https://example.org/scholarships/global",
  applyUrl: "https://example.org/apply",
  awardType: "full_ride",
  amountMin: 5000,
  amountMax: 9000,
  currency: "EUR",
  valueText: null,
  awardsCount: 12,
  effort: "essay_refs",
  effortHoursEst: 20,
  status: "active",
  recurrence: "annual",
  nextDeadline: "2026-12-17",
  confidence: 0.8,
  lastVerifiedAt: "2026-12-03",
  levels: ["pg", "phd"],
  citizenshipIn: ["IN"],
  citizenshipNotIn: ["CA"],
  residencyIn: [],
  studyCountries: ["DE"],
  institutions: [],
  disciplines: ["Engineering"],
  minGpa: 3.5,
  gpaScale: 4,
  ageMin: null,
  ageMax: null,
  needBased: true,
  meritBased: null,
  language: ["English"],
  notes: "Open to all nationalities.",
  evidence: [
    {
      fieldPath: "eligibility.levels",
      snippet: "three master's programmes",
      sourceUrl: "https://example.org/scholarships/global",
    },
    {
      fieldPath: "eligibility.study_countries",
      snippet: "studies in Germany",
      sourceUrl: "https://example.org/scholarships/global",
    },
  ],
};

const render = () =>
  renderToStaticMarkup(
    <ScholarshipDetail detail={detail} today="2026-12-10" application={{ status: "signed-out" }} />,
  );

describe("the scholarship detail", () => {
  it("names the record and its provider", () => {
    const html = render();
    expect(html).toContain('id="detail-title"');
    expect(html).toContain('aria-labelledby="detail-title"');
    expect(html).toContain("Example Global Award");
    expect(html).toContain("Example Foundation · Germany");
    expect(html).toContain("A fully funded award for postgraduate study.");
  });

  it("offers the tracker to a signed-out visitor without inventing a state", () => {
    const html = render();
    expect(html).toContain('aria-label="Your tracker"');
    expect(html).toContain("Sign in to save this award");
    expect(html).not.toContain("Save to tracker");
  });

  it("keeps the drawer one heading level below its host", () => {
    const html = render();
    expect(html).toContain('<h2 id="detail-title"');
    expect(html).toContain('<h3 id="eligibility-title"');
    expect(html).toContain('<h3 id="source-title"');
  });

  it("gives the full page the document h1 and h2 sections", () => {
    const html = renderToStaticMarkup(
      <ScholarshipDetail
        detail={detail}
        today="2026-12-10"
        application={{ status: "signed-out" }}
        headingLevel="page"
      />,
    );
    expect(html).toContain('<h1 id="detail-title"');
    expect(html).toContain('<h2 id="eligibility-title"');
    expect(html).toContain('<h2 id="source-title"');
  });

  it("states the facts with their units", () => {
    const html = render();
    expect(html).toContain("5,000");
    expect(html).toContain("9,000");
    expect(html).toContain("Full ride");
    expect(html).toContain("Essay + references · about 20 hours");
    expect(html).toContain("Closes in 7 days");
    expect(html).toContain("12");
    expect(html).toContain("Postgraduate, Doctorate");
  });

  it("falls back to a stated text value and names a silent effort", () => {
    const html = renderToStaticMarkup(
      <ScholarshipDetail
        detail={{
          ...detail,
          amountMin: null,
          amountMax: null,
          currency: null,
          valueText: "Full tuition and fees",
          effort: null,
          effortHoursEst: null,
        }}
        today="2026-12-10"
        application={{ status: "signed-out" }}
      />,
    );
    expect(html).toContain("Full tuition and fees");
    expect(html).toContain("Effort");
    expect(html).toContain("Unknown");
  });

  it("renders the checklist, the quotes and the source", () => {
    const html = render();
    expect(html).toContain("Eligibility");
    expect(html).toContain("not a personal match");
    expect(html).toContain("Citizenship excluded");
    expect(html).toContain("Canada");
    expect(html).toContain("Quoted evidence");
    expect(html).toContain("three master&#x27;s programmes");
    expect(html).toContain('href="https://example.org/scholarships/global"');
    expect(html).toContain("Apply on the provider site");
    expect(html).toContain("2 verbatim quotes");
    expect(html).toContain("80%");
    expect(html).toContain("Open to all nationalities.");
  });

  it("keeps an outage apart from a missing record", () => {
    const html = renderToStaticMarkup(<DetailUnavailable />);
    expect(html).toContain("Details are unavailable");
    expect(html).toContain("Nothing was guessed");
    expect(html).not.toContain("Not found");
  });
});

describe("the drawer shell", () => {
  it("is a native modal dialog with a named close action", () => {
    const html = renderToStaticMarkup(
      <DrawerShell>
        <p>Body</p>
      </DrawerShell>,
    );
    expect(html).toContain("<dialog");
    expect(html).toContain('aria-label="Scholarship details"');
    expect(html).toContain('aria-label="Close details"');
    expect(html).toContain("<p>Body</p>");
    expect(html).toContain("Scholarship details");
  });

  it("is a bottom sheet on a phone and a side sheet from the sm breakpoint", () => {
    const html = renderToStaticMarkup(
      <DrawerShell>
        <p>Body</p>
      </DrawerShell>,
    );
    expect(html).toContain("mt-auto");
    expect(html).toContain("h-[92dvh]");
    expect(html).toContain("rounded-t-xl");
    expect(html).toContain("sm:mt-0");
    expect(html).toContain("sm:ml-auto");
    expect(html).toContain("sm:h-dvh");
    expect(html).toContain("sm:max-w-xl");
    expect(html).toContain("sm:rounded-none");
  });
});

describe("the detail routes", () => {
  it("mounts the drawer slot in the root layout", () => {
    const layout = read("../../app/layout.tsx");
    expect(layout).toContain("drawer: ReactNode");
    expect(layout).toContain("{drawer}");
    expect(layout.indexOf("{children}")).toBeLessThan(layout.indexOf("{drawer}"));
  });

  it("renders the intercepted route inside the drawer", () => {
    const intercepted = read("../../app/@drawer/(.)s/[slug]/page.tsx");
    expect(intercepted).toContain("loadScholarshipDetail");
    expect(intercepted).toContain("<DrawerShell>");
    expect(intercepted).toContain("notFound()");
  });

  it("renders the full page on a direct visit", () => {
    const page = read("../../app/s/[slug]/page.tsx");
    expect(page).toContain("loadScholarshipDetail");
    expect(page).toContain("notFound()");
    expect(page).toContain("<ScholarshipDetail");
    expect(read("../../app/@drawer/default.tsx")).toContain("return null");
  });

  it("links each card title to its detail route", () => {
    const card = read("./scholarship-card.tsx");
    expect(card).toContain("href={`/s/${row.slug}`}");
  });
});
