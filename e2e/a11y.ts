import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

/**
 * The WCAG 2.2 A/AA rules plus axe's best-practice set. Best practices are
 * included on purpose: heading order and landmarks are part of the phase's
 * definition of done, not a later polish pass.
 */
export const AXE_TAGS = [
  "wcag2a",
  "wcag2aa",
  "wcag21a",
  "wcag21aa",
  "wcag22aa",
  "best-practice",
] as const;

/** Fails with every violation, its impact and the offending selectors. */
export async function expectNoA11yViolations(page: Page, label: string) {
  const { violations } = await new AxeBuilder({ page }).withTags([...AXE_TAGS]).analyze();

  const report = violations
    .map((violation) => {
      const nodes = violation.nodes.map((node) => node.target.join(" ")).join(" | ");
      return `${violation.id} (${violation.impact}): ${violation.help} -> ${nodes}`;
    })
    .join("\n");

  expect(report, `${label} has accessibility violations`).toBe("");
}
