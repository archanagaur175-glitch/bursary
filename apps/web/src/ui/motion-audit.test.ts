import { readFileSync, readdirSync } from "node:fs";
import { basename, join } from "node:path";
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
    if (!entry.name.endsWith(".tsx")) return [];
    // Tests render static markup and are not shipped to the browser.
    return entry.name.endsWith(".test.tsx") ? [] : [path];
  });
}

const css = read("../../app/globals.css");
const srcDir = fileURLToPath(new URL("../", import.meta.url));
const appDir = fileURLToPath(new URL("../../app", import.meta.url));
const shippedTsx = [...componentFiles(srcDir), ...componentFiles(appDir)];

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
  const motionSafe = block(css, "@media (prefers-reduced-motion: no-preference)");

  it("is declared only inside a no-preference query", () => {
    const everyAnimation = css.match(/\banimation:/g) ?? [];
    const allowed = motionSafe.match(/\banimation:/g) ?? [];
    expect(everyAnimation.length).toBeGreaterThan(0);
    expect(allowed.length).toBe(everyAnimation.length);
    expect(motionSafe).toContain("dialog[open]");
    expect(motionSafe).toContain("animation: dialog-in var(--motion-base)");
    expect(motionSafe).toContain("animation: backdrop-in var(--motion-fast)");
  });

  it("gives each surface its own entrance inside the safe block", () => {
    expect(motionSafe).toContain('dialog[data-motion="palette"][open]');
    expect(motionSafe).toContain('animation: palette-in var(--motion-base)');
    expect(motionSafe).toContain('dialog[data-motion="sheet"][open]');
    expect(motionSafe).toContain('dialog[data-motion="drawer"][open]');
    expect(motionSafe).toContain("animation: sheet-in var(--motion-base)");
    expect(motionSafe).toContain("@media (min-width: 40rem)");
    expect(motionSafe).toContain("animation: drawer-in var(--motion-base)");
    expect(motionSafe).toContain('dialog[data-motion="modal"][open]');
  });

  it("defines exactly the keyframes it references, all motion-safe", () => {
    const defined = [...css.matchAll(/@keyframes\s+([a-z-]+)/g)].map((match) => match[1]);
    const used = [...motionSafe.matchAll(/\banimation:\s*([a-z-]+)/g)].map((match) => match[1]);
    expect(defined.length).toBeGreaterThan(0);
    expect([...new Set(used)].sort()).toEqual([...defined].sort());
  });

  it("makes every native dialog declare which surface it is", () => {
    const dialogs = shippedTsx.filter((path) => readFileSync(path, "utf8").includes("<dialog"));
    expect(dialogs.map((path) => basename(path)).sort()).toEqual([
      "command-palette.tsx",
      "drawer-shell.tsx",
      "filter-sheet.tsx",
      "save-filter-dialog.tsx",
    ]);
    for (const path of dialogs) {
      const source = readFileSync(path, "utf8");
      expect(source, `${path} has no data-motion`).toMatch(
        /data-motion="(palette|sheet|drawer|modal)"/,
      );
    }
  });
});

describe("component motion", () => {
  it("lets the count ticker skip easing when motion is reduced", () => {
    const ticker = read("../scholarship/count-ticker.tsx");
    expect(ticker).toContain("useReducedMotion");
    expect(ticker).toContain("if (reduced");
  });

  it("uses no unguarded motion utility in any shipped component", () => {
    const forbidden =
      /\b(animate-[a-z]|transition-all|transition-transform|hover:scale-|hover:-?translate-|scale-\[|translate-[xy]-)/;
    const offenders = shippedTsx.filter((path) => forbidden.test(readFileSync(path, "utf8")));
    expect(offenders).toEqual([]);
  });

  it("keeps transitions to audited colour changes only", () => {
    const offenders = shippedTsx.filter((path) => {
      const source = readFileSync(path, "utf8");
      const classes = source.match(/\btransition-[a-z]+/g) ?? [];
      return classes.some((token) => token !== "transition-colors");
    });
    expect(offenders).toEqual([]);
  });
});
