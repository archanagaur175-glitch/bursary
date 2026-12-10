import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

/**
 * The reduced-motion audit reads the shipped stylesheet and components rather
 * than a copy: the guarantee is that no animation reaches a reader who asked
 * for less motion, and that the CSS reset caps any transition that slips in.
 */
const read = (relative: string): string =>
  readFileSync(fileURLToPath(new URL(relative, import.meta.url)), "utf8");

/** The content of the block that follows a selector or at-rule marker. */
function block(css: string, marker: string): string {
  const start = css.indexOf(marker);
  expect(start, `${marker} is missing`).toBeGreaterThan(-1);
  const open = css.indexOf("{", start);
  let depth = 0;
  for (let index = open; index < css.length; index += 1) {
    if (css[index] === "{") depth += 1;
    else if (css[index] === "}") {
      depth -= 1;
      if (depth === 0) return css.slice(open + 1, index);
    }
  }
  throw new Error(`unclosed block after ${marker}`);
}

function componentFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return componentFiles(path);
    return entry.name.endsWith(".tsx") ? [path] : [];
  });
}

const css = read("../../app/globals.css");

describe("the reduced-motion reset", () => {
  it("caps animation, transition and smooth scrolling for reduced motion", () => {
    const reset = block(css, "@media (prefers-reduced-motion: reduce)");
    expect(reset).toContain("animation-duration: 0.01ms !important");
    expect(reset).toContain("animation-iteration-count: 1 !important");
    expect(reset).toContain("transition-duration: 0.01ms !important");
    expect(reset).toContain("scroll-behavior: auto !important");
  });
});

describe("the dialog entry motion", () => {
  it("is declared only inside a no-preference query", () => {
    const everyAnimation = css.match(/\banimation:/g) ?? [];
    const motionSafe = block(css, "@media (prefers-reduced-motion: no-preference)");
    const allowed = motionSafe.match(/\banimation:/g) ?? [];
    expect(everyAnimation.length).toBeGreaterThan(0);
    expect(allowed.length).toBe(everyAnimation.length);
    expect(motionSafe).toContain("dialog[open]");
    expect(motionSafe).toContain("animation: dialog-in var(--motion-base)");
    expect(motionSafe).toContain("animation: backdrop-in var(--motion-fast)");
  });

  it("names both keyframes it uses", () => {
    expect(css).toContain("@keyframes dialog-in");
    expect(css).toContain("@keyframes backdrop-in");
  });
});

describe("component motion", () => {
  it("lets the count ticker skip easing when motion is reduced", () => {
    const ticker = read("../scholarship/count-ticker.tsx");
    expect(ticker).toContain("useReducedMotion");
    expect(ticker).toContain("if (reduced");
  });

  it("uses no unguarded animate utility in any component", () => {
    const offenders = componentFiles(fileURLToPath(new URL("../", import.meta.url))).filter(
      (path) => /\banimate-[a-z]/.test(readFileSync(path, "utf8")),
    );
    expect(offenders).toEqual([]);
  });
});
