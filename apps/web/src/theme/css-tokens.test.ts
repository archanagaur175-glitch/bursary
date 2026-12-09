import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { extractBlock, readThemes, token } from "./css-tokens";

const css = [
  "/* a comment with :root { braces } inside */",
  ":root {",
  "  --paper: #faf6ee;",
  "  --elevation-card: 0 1px 2px rgb(27 23 18 / 6%), 0 8px 24px -12px rgb(27 23 18 / 18%);",
  "  color-scheme: light;",
  "}",
  '[data-theme="dark"] {',
  "  --paper: #12100d;",
  "}",
].join("\n");

describe("block extraction", () => {
  it("reads custom properties and ignores ordinary declarations", () => {
    expect(extractBlock(css, ":root")).toEqual({
      "--paper": "#faf6ee",
      "--elevation-card": "0 1px 2px rgb(27 23 18 / 6%), 0 8px 24px -12px rgb(27 23 18 / 18%)",
    });
  });

  it("reads the dark block independently", () => {
    expect(extractBlock(css, '[data-theme="dark"]')).toEqual({ "--paper": "#12100d" });
  });

  it("does not mistake a selector inside a comment for a block", () => {
    const commented = "/* :root { --fake: #000; } */\n:root {\n  --real: #fff;\n}";
    expect(extractBlock(commented, ":root")).toEqual({ "--real": "#fff" });
  });

  it("fails loudly when a block is missing or unclosed", () => {
    expect(() => extractBlock(css, ".absent")).toThrow(/Missing the \.absent block/);
    expect(() => extractBlock(":root {\n  --a: #fff;", ":root")).toThrow(/Unclosed :root block/);
  });

  it("requires a value", () => {
    expect(extractBlock(":root {\n  --empty: ;\n}", ":root")).toEqual({});
    expect(() => token({}, "--missing")).toThrow(/Missing token --missing/);
  });
});

describe("the shipped stylesheet", () => {
  const shipped = readFileSync(new URL("../../app/tokens.css", import.meta.url), "utf8");
  const themes = readThemes(shipped);
  const isHex = (value: string | undefined): boolean => /^#[0-9a-fA-F]{3,6}$/.test(value ?? "");
  const coloursOf = (tokens: Record<string, string | undefined>): string[] =>
    Object.keys(tokens)
      .filter((name) => isHex(tokens[name]))
      .sort();

  it("declares the same colour tokens in both themes", () => {
    expect(coloursOf(themes.dark)).toEqual(coloursOf(themes.light));
    expect(coloursOf(themes.light)).toContain("--focus");
  });

  it("keeps the dark theme free of the light values", () => {
    expect(themes.dark["--paper"]).not.toBe(themes.light["--paper"]);
    expect(themes.dark["--accent"]).not.toBe(themes.light["--accent"]);
  });

  it("overrides elevation so shadows do not glow on a dark page", () => {
    expect(themes.dark["--elevation-card"]).not.toBe(themes.light["--elevation-card"]);
  });
});
