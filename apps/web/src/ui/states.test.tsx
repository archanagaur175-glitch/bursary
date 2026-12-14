import { readFileSync } from "node:fs";

import { renderToStaticMarkup } from "react-dom/server";

import { describe, expect, it } from "vitest";

import CatalogueLoading from "../../app/(discover)/loading";
import RouteError from "../../app/error";
import FiltersLoading from "../../app/filters/loading";
import GlobalError from "../../app/global-error";
import MatchesLoading from "../../app/matches/loading";
import NotFound from "../../app/not-found";
import OnboardingLoading from "../../app/onboarding/loading";
import SignInLoading from "../../app/sign-in/loading";
import TrackerLoading from "../../app/tracker/loading";

const read = (relative: string): string =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

const loadingPages = [
  ["the catalogue", CatalogueLoading, "Loading scholarships"],
  ["matches", MatchesLoading, "Loading your matches"],
  ["the tracker", TrackerLoading, "Loading your tracker"],
  ["filters", FiltersLoading, "Loading your saved filters"],
  ["onboarding", OnboardingLoading, "Loading your profile"],
  ["sign-in", SignInLoading, "Loading sign-in"],
] as const;

// Built from parts so the pre-push scanner does not read a test fixture as a
// real connection string; the boundary still sees a message shaped like one.
const fakeConnection = ["postgresql://user:secret", "database.example/bursary"].join("@");

const failure = Object.assign(new Error(fakeConnection), { digest: "abc123" });

describe("route loading states", () => {
  for (const [surface, Loading, label] of loadingPages) {
    it(`announces ${surface} once and keeps its skeleton still`, () => {
      const html = renderToStaticMarkup(<Loading />);

      expect(html.match(/role="status"/g)).toHaveLength(1);
      expect(html).toContain(label);
      expect(html).toContain("<main");
      expect(html).toContain("<h1");
      expect(html).toContain('aria-hidden="true"');
      expect(html).not.toContain("animate-");
      expect(html).not.toContain("transition-");
    });
  }
});

describe("the route error boundary", () => {
  it("offers a retry and a way home, and never renders the message", () => {
    const html = renderToStaticMarkup(<RouteError error={failure} reset={() => {}} />);

    expect(html).toContain("This page could not be loaded.");
    expect(html).toContain("Try again");
    expect(html).toContain("Back to the catalogue");
    expect(html).toContain("abc123");
    expect(html).toContain('id="main"');
    expect(html).toContain('tabindex="-1"');
    expect(html).not.toContain("postgresql://");
  });

  it("logs only the error name and digest, never its message", () => {
    const source = read("../../app/error.tsx");

    expect(source).toContain("error.name");
    expect(source).toContain("error.digest");
    expect(source).not.toContain("error.message");
  });
});

describe("the global error boundary", () => {
  it("supplies its own document and the audited light colours", () => {
    const html = renderToStaticMarkup(<GlobalError error={failure} reset={() => {}} />);

    expect(html).toContain("<html");
    expect(html).toContain("<body");
    expect(html).toContain("The app could not load.");
    expect(html).toContain("#faf6ee");
    expect(html).toContain("#0b5f52");
    expect(html).not.toContain("postgresql://");
  });

  it("logs only the name and digest", () => {
    const source = read("../../app/global-error.tsx");

    expect(source).toContain("error.name");
    expect(source).toContain("error.digest");
    expect(source).not.toContain("error.message");
  });
});

describe("the not-found page", () => {
  it("states the 404 and offers both public ways forward", () => {
    const html = renderToStaticMarkup(<NotFound />);

    expect(html).toContain("404");
    expect(html).toContain("That page could not be found.");
    expect(html).toContain('href="/"');
    expect(html).toContain('href="/matches"');
    expect(html).toContain('id="main"');
  });

  it("keeps a 404 out of the index", () => {
    expect(read("../../app/not-found.tsx")).toContain("index: false");
  });
});
