import { readFileSync, statSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { readThemes } from "../theme/css-tokens";

const read = (path: string): string => readFileSync(new URL(path, import.meta.url), "utf8");

describe("self-hosted faces", () => {
  const faces = [
    { font: "./inter/Inter.var.ttf", licence: "./inter/OFL.txt" },
    { font: "./fraunces/Fraunces.var.ttf", licence: "./fraunces/OFL.txt" },
  ];

  it("commits both variable fonts with their licences", () => {
    for (const face of faces) {
      expect(statSync(new URL(face.font, import.meta.url)).size).toBeGreaterThan(100_000);
      expect(read(face.licence)).toContain("SIL Open Font License");
    }
  });

  it("loads them through next/font/local with variable names for the tokens", () => {
    const config = read("./fonts.ts");
    expect(config).toContain('from "next/font/local"');
    expect(config).toContain('"--font-body-face"');
    expect(config).toContain('"--font-heading-face"');
  });

  it("binds the font classes to the document element", () => {
    const layout = readFileSync(new URL("../../app/layout.tsx", import.meta.url), "utf8");
    expect(layout).toContain("bodyFont.variable");
    expect(layout).toContain("displayFont.variable");
  });
});

describe("the type tokens", () => {
  const themes = readThemes(readFileSync(new URL("../../app/tokens.css", import.meta.url), "utf8"));

  it("start each stack with the self-hosted family and keep a local fallback", () => {
    expect(themes.light["--font-body"]).toMatch(/^var\(--font-body-face\), .*sans-serif$/);
    expect(themes.light["--font-heading"]).toMatch(/^var\(--font-heading-face\), Georgia, /);
  });

  it("never name a remote family", () => {
    for (const name of ["--font-body", "--font-heading", "--font-code"]) {
      expect(themes.light[name]).not.toMatch(/https?:/);
    }
  });
});

describe("the paper grain", () => {
  const themes = readThemes(readFileSync(new URL("../../app/tokens.css", import.meta.url), "utf8"));

  it("is an inline SVG tile in both themes, not a network request", () => {
    for (const theme of [themes.light, themes.dark]) {
      const grain = theme["--texture-grain"] ?? "";
      expect(grain.startsWith('url("data:image/svg+xml,')).toBe(true);
      expect(grain).toContain("feTurbulence");
      expect(grain).not.toMatch(/https?:\/\/(?!www\.w3\.org)/);
    }
  });

  it("is stronger on the dark page so the texture stays visible", () => {
    expect(themes.dark["--texture-grain"]).not.toBe(themes.light["--texture-grain"]);
  });
});
