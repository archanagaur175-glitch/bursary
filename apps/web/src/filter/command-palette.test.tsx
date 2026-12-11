import { readFileSync } from "node:fs";

import { renderToStaticMarkup } from "react-dom/server";

import { describe, expect, it, vi } from "vitest";

import { DEFAULT_FILTER } from "@bursary/schema";

import { parseTokens } from "../search/tokens";
import { CommandPalette } from "./command-palette";
import { PaletteTrigger } from "./palette-trigger";
import { TokenPreview } from "./token-preview";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => "/",
}));

const read = (path: string): string => readFileSync(new URL(path, import.meta.url), "utf8");

describe("the command palette", () => {
  const html = renderToStaticMarkup(<CommandPalette />);

  it("renders a labelled dialog with its own input", () => {
    expect(html).toContain("<dialog");
    expect(html).toContain('aria-labelledby="palette-title"');
    expect(html).toContain('aria-describedby="palette-help"');
    expect(html).toContain('id="palette-title"');
    expect(html).toContain('for="palette-input"');
    expect(html).toContain('id="palette-input"');
  });

  it("teaches the grammar in the help text", () => {
    expect(html).toContain("level:pg");
    expect(html).toContain("cur:EUR amount:&gt;5000");
    expect(html).toContain("deadline:&lt;2027-06-30");
    expect(html).toContain("skipped");
  });

  it("starts empty with visible apply and cancel actions", () => {
    expect(html).toContain("Nothing to apply yet.");
    expect(html).toContain("Apply filter");
    expect(html).toContain("Cancel");
    expect(html).not.toContain("<dialog open");
  });

  it("mounts the palette once in the root layout, after the header", () => {
    const layout = read("../../app/layout.tsx");
    expect(layout.indexOf("<CommandPalette />")).toBeGreaterThan(layout.indexOf("<TopBar />"));
    expect(layout.indexOf("<CommandPalette />")).toBeLessThan(layout.indexOf("{children}"));
    expect(layout.match(/<CommandPalette \/>/g)).toHaveLength(1);
  });
});

describe("the palette preview", () => {
  it("shows each recognised token with the value it resolves to", () => {
    const parse = parseTokens(DEFAULT_FILTER, "level:master country:DE sort:amount");
    const html = renderToStaticMarkup(<TokenPreview parse={parse} />);
    expect(html).toContain("Filters that will apply");
    expect(html).toContain("Postgraduate");
    expect(html).toContain("Germany");
    expect(html).toContain("Amount");
    expect(html).not.toContain("Skipped");
  });

  it("names a skipped token and why, beside the ones that still apply", () => {
    const parse = parseTokens(DEFAULT_FILTER, "level:pg amount:>5000");
    const html = renderToStaticMarkup(<TokenPreview parse={parse} />);
    expect(html).toContain("Postgraduate");
    expect(html).toContain("Skipped");
    expect(html).toContain("amount:&gt;5000");
    expect(html).toContain("cur:EUR");
  });
});

describe("the palette trigger", () => {
  it("names the action and advertises the shortcut", () => {
    const html = renderToStaticMarkup(<PaletteTrigger />);
    expect(html).toContain('aria-label="Search filters"');
    expect(html).toContain('aria-keyshortcuts="Control+K Meta+K"');
    expect(html).toContain('aria-haspopup="dialog"');
    // The keycap is generated content, so WCAG 2.5.3 (label in name) holds:
    // the visible text the button shows is "Search", which the name contains.
    expect(html).toContain("before:content-[&#x27;Ctrl_K&#x27;]");
    expect(html).not.toContain(">Ctrl K<");
  });
});
