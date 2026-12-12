import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { auditCss, CONTRAST_PAIRS, describeFailure, failures } from "./contrast";

const shipped = readFileSync(new URL("../../app/tokens.css", import.meta.url), "utf8");

describe("the shipped tokens", () => {
  it("meet WCAG 2.2 AA in both themes", () => {
    expect(failures(auditCss(shipped))).toEqual([]);
  });

  it("checks every declared pair in both themes", () => {
    expect(auditCss(shipped)).toHaveLength(CONTRAST_PAIRS.length * 2);
  });
});

describe("the audit", () => {
  it("names the pair, the colours and the ratio when a pair is too close", () => {
    const poor = `
:root {
  --paper: #ffffff;
  --surface: #ffffff;
  --surface-sunken: #ffffff;
  --ink: #bbbbbb;
  --ink-muted: #dddddd;
  --accent: #eeeeee;
  --on-accent: #ffffff;
  --warn: #eeeeee;
  --danger: #eeeeee;
  --success: #eeeeee;
  --line-strong: #eeeeee;
  --focus: #eeeeee;
}
[data-theme="dark"] {
  --paper: #000000;
  --surface: #000000;
  --surface-sunken: #000000;
  --ink: #111111;
  --ink-muted: #111111;
  --accent: #111111;
  --on-accent: #000000;
  --warn: #111111;
  --danger: #111111;
  --success: #111111;
  --line-strong: #111111;
  --focus: #111111;
}
`;
    const report = auditCss(poor);
    expect(report).toHaveLength(CONTRAST_PAIRS.length * 2);
    expect(report.every((result) => !result.ok)).toBe(true);
    expect(failures(report)[0]).toMatch(
      /^light: body text on paper \(#[0-9a-f]{6} on #[0-9a-f]{6}\) is \d+\.\d\d:1, needs 4\.5:1$/,
    );
  });

  it("formats a failure with the honest ratio", () => {
    const [first] = auditCss(shipped.replace("--accent: #0b5f52;", "--accent: #b9b3a8;")).filter(
      (result) => result.theme === "light" && result.pair.label === "link on a card",
    );

    expect(first?.ok).toBe(false);
    expect(first ? describeFailure(first) : "").toContain("link on a card");
  });
});
