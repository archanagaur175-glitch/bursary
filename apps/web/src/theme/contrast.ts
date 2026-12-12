/**
 * WCAG 2.2 AA audit over the shipped tokens.
 *
 * Every pair the interface actually renders is listed here with its minimum.
 * Text is 4.5:1 (SC 1.4.3); focus rings and control borders are 3:1
 * (SC 1.4.11 / 2.4.11). Decorative lines are deliberately absent: a hairline
 * that is not the only boundary of a control does not carry a ratio.
 */
import { contrastRatio } from "./color";
import { readThemes, token, type TokenMap } from "./css-tokens";

export const TEXT_MINIMUM = 4.5;
export const CONTROL_MINIMUM = 3;

export interface ContrastPair {
  readonly label: string;
  readonly foreground: string;
  readonly background: string;
  readonly minimum: number;
}

export const CONTRAST_PAIRS: readonly ContrastPair[] = [
  {
    label: "body text on paper",
    foreground: "--ink",
    background: "--paper",
    minimum: TEXT_MINIMUM,
  },
  {
    label: "body text on a card",
    foreground: "--ink",
    background: "--surface",
    minimum: TEXT_MINIMUM,
  },
  {
    label: "body text on a sunken panel",
    foreground: "--ink",
    background: "--surface-sunken",
    minimum: TEXT_MINIMUM,
  },
  {
    label: "secondary text on paper",
    foreground: "--ink-muted",
    background: "--paper",
    minimum: TEXT_MINIMUM,
  },
  {
    label: "secondary text on a card",
    foreground: "--ink-muted",
    background: "--surface",
    minimum: TEXT_MINIMUM,
  },
  {
    label: "link on paper",
    foreground: "--accent",
    background: "--paper",
    minimum: TEXT_MINIMUM,
  },
  {
    label: "link on a card",
    foreground: "--accent",
    background: "--surface",
    minimum: TEXT_MINIMUM,
  },
  {
    label: "label on an accent fill",
    foreground: "--on-accent",
    background: "--accent",
    minimum: TEXT_MINIMUM,
  },
  {
    label: "warning text",
    foreground: "--warn",
    background: "--surface",
    minimum: TEXT_MINIMUM,
  },
  {
    label: "danger text",
    foreground: "--danger",
    background: "--surface",
    minimum: TEXT_MINIMUM,
  },
  {
    label: "success text",
    foreground: "--success",
    background: "--surface",
    minimum: TEXT_MINIMUM,
  },
  {
    label: "control border on a card",
    foreground: "--line-strong",
    background: "--surface",
    minimum: CONTROL_MINIMUM,
  },
  {
    label: "control border on paper",
    foreground: "--line-strong",
    background: "--paper",
    minimum: CONTROL_MINIMUM,
  },
  {
    label: "focus ring on paper",
    foreground: "--focus",
    background: "--paper",
    minimum: CONTROL_MINIMUM,
  },
  {
    label: "focus ring on a card",
    foreground: "--focus",
    background: "--surface",
    minimum: CONTROL_MINIMUM,
  },
];

export type ThemeName = "light" | "dark";

export interface PairResult {
  readonly theme: ThemeName;
  readonly pair: ContrastPair;
  readonly foreground: string;
  readonly background: string;
  readonly ratio: number;
  readonly ok: boolean;
}

export function auditTheme(theme: ThemeName, tokens: TokenMap): PairResult[] {
  return CONTRAST_PAIRS.map((pair) => {
    const foreground = token(tokens, pair.foreground);
    const background = token(tokens, pair.background);
    const ratio = contrastRatio(foreground, background);
    return { theme, pair, foreground, background, ratio, ok: ratio >= pair.minimum };
  });
}

export function auditCss(css: string): PairResult[] {
  const themes = readThemes(css);
  return [...auditTheme("light", themes.light), ...auditTheme("dark", themes.dark)];
}

export function describeFailure(result: PairResult): string {
  const ratio = result.ratio.toFixed(2);
  return `${result.theme}: ${result.pair.label} (${result.foreground} on ${result.background}) is ${ratio}:1, needs ${result.pair.minimum}:1`;
}

export function failures(results: readonly PairResult[]): string[] {
  return results.filter((result) => !result.ok).map(describeFailure);
}
