/// <reference lib="dom" />
// The in-page evaluation below reads the browser's own `window` and `document`;
// the suite's Node configuration otherwise has no DOM globals.
import { expect, test, type Locator } from "@playwright/test";

async function animationOf(
  locator: Locator,
): Promise<{ name: string; duration: string; transition: string }> {
  return locator.evaluate((element) => {
    const style = window.getComputedStyle(element);
    return {
      name: style.animationName,
      duration: style.animationDuration,
      transition: style.transitionDuration,
    };
  });
}

/** Chromium reports `0.01ms` as `1e-05s`, so compare in milliseconds. */
function milliseconds(duration: string): number {
  const value = Number.parseFloat(duration);
  if (duration.endsWith("ms")) return value;
  if (duration.endsWith("s")) return value * 1000;
  return Number.NaN;
}

test.describe("prefers-reduced-motion: no-preference", () => {
  test.use({ reducedMotion: "no-preference" });

  test("the command palette scales in", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Control+k");
    await expect(page.locator("#palette-input")).toBeVisible();

    const palette = page.locator('dialog[data-motion="palette"]');
    await expect(palette).toBeVisible();
    expect((await animationOf(palette)).name).toBe("palette-in");
  });

  test("the detail drawer slides in from the desktop edge", async ({ page }) => {
    await page.goto("/");
    await page.locator(".result-row a[href^='/s/']").first().click();

    const drawer = page.locator('dialog[data-motion="drawer"]');
    await expect(drawer).toBeVisible();
    expect((await animationOf(drawer)).name).toBe("drawer-in");
  });
});

test.describe("prefers-reduced-motion: reduce", () => {
  test.use({ reducedMotion: "reduce" });

  test("the palette and drawer open with no entry animation", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Control+k");
    await expect(page.locator("#palette-input")).toBeVisible();

    const palette = page.locator('dialog[data-motion="palette"]');
    const paletteStyle = await animationOf(palette);
    expect(paletteStyle.name).toBe("none");
    expect(milliseconds(paletteStyle.duration)).toBeLessThanOrEqual(0.01);
    expect(milliseconds(paletteStyle.transition)).toBeLessThanOrEqual(0.01);

    await page.keyboard.press("Escape");
    await expect(palette).toBeHidden();

    await page.locator(".result-row a[href^='/s/']").first().click();
    const drawer = page.locator('dialog[data-motion="drawer"]');
    await expect(drawer).toBeVisible();
    expect((await animationOf(drawer)).name).toBe("none");
  });
});
