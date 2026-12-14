import { readFileSync } from "node:fs";

import { renderToStaticMarkup } from "react-dom/server";

import { describe, expect, it } from "vitest";

import { SkipLink } from "./skip-link";
import { ThemeToggle } from "./theme-toggle";
import { TopBar } from "./top-bar";

const read = (path: string): string => readFileSync(new URL(path, import.meta.url), "utf8");

describe("the shell", () => {
  it("puts the skip link first", () => {
    const html = renderToStaticMarkup(<SkipLink />);
    expect(html).toContain('href="#main"');
    expect(html).toContain("Skip to content");
  });

  it("renders a branded header with a labelled navigation", () => {
    const html = renderToStaticMarkup(<TopBar />);
    expect(html).toContain('href="/"');
    expect(html).toContain('aria-label="Main"');
    expect(html).toContain("Bursary");
    // The header stays static: the account link is a plain route, and the page
    // behind it redirects a signed-in visitor to onboarding.
    expect(html).toContain('href="/sign-in"');
  });

  it("wraps rather than overflowing a phone-width header", () => {
    const html = renderToStaticMarkup(<TopBar />);
    // A header that cannot wrap widens the layout viewport at 390px and drags
    // the page sideways; both the bar and its list of links must wrap.
    expect(html).toContain("flex-wrap");
    expect(html).toContain('href="/tracker"');
  });

  it("renders the theme toggle with an honest initial label", () => {
    const html = renderToStaticMarkup(<ThemeToggle />);
    expect(html).toContain('aria-label="Switch to dark theme"');
    expect(html).toContain("<svg");
    expect(html).toContain('aria-hidden="true"');
  });

  it("mounts skip link, header and page in that order", () => {
    const layout = read("../../app/layout.tsx");
    expect(layout.indexOf("<SkipLink />")).toBeGreaterThan(-1);
    expect(layout.indexOf("<SkipLink />")).toBeLessThan(layout.indexOf("<TopBar />"));
    expect(layout.indexOf("<TopBar />")).toBeLessThan(layout.indexOf("{children}"));
  });

  it("gives the page the landmark the skip link targets", () => {
    expect(read("../../app/(discover)/page.tsx")).toContain('id="main"');
  });
});
