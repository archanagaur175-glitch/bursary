/// <reference lib="dom" />
// The in-page evaluation below reads the browser's own `window` and `document`;
// the suite's Node configuration otherwise has no DOM globals.
import { expect, test } from "@playwright/test";

import { expectNoA11yViolations } from "./a11y";
import { openPalette } from "./palette";

const detailSlug = "intermaths-erasmus-mundus-joint-master";

test.describe("the accessible shell", () => {
  test("puts the skip link first and jumps to the main region", async ({ page, browserName }) => {
    await page.goto("/");

    const skip = page.getByRole("link", { name: /skip to content/i });
    await page.keyboard.press("Tab");

    if (browserName === "webkit") {
      // WebKit keeps Safari's "press Tab to highlight each item" preference off,
      // so Tab never lands on an anchor. Prove the document order instead and
      // then use the link, which is the behaviour the skip link depends on.
      const first = await page.evaluate(() => {
        const focusable = document.querySelectorAll<HTMLElement>(
          'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])',
        );
        return focusable[0]?.textContent?.trim() ?? "";
      });
      expect(first).toBe("Skip to content");
    } else {
      await expect(skip).toBeFocused();
    }

    await expect(skip).toBeVisible();

    await skip.press("Enter");
    await expect(page).toHaveURL(/#main$/);
    await expect(page.locator("main#main")).toBeVisible();
  });

  test("has no violations on the catalogue", async ({ page }) => {
    await page.goto("/");
    await expectNoA11yViolations(page, "the catalogue");
  });

  test("has no violations with an active filter and its chips", async ({ page }) => {
    await page.goto("/?level=pg&country=DE");
    await expect(page.getByRole("button", { name: /Level: Postgraduate/i })).toBeVisible();
    await expectNoA11yViolations(page, "the filtered catalogue");
  });

  test("has no violations on a scholarship page", async ({ page }) => {
    await page.goto(`/s/${detailSlug}`);

    await expect(page.getByRole("heading", { level: 1, name: /intermaths/i })).toBeVisible();
    await expectNoA11yViolations(page, "a scholarship page");
  });

  test("has no violations with the detail drawer open", async ({ page }) => {
    await page.goto("/");
    await page.locator(".result-row a[href^='/s/']").first().click();
    await expect(page.locator('dialog[aria-label="Scholarship details"]')).toBeVisible();
    await expectNoA11yViolations(page, "the detail drawer");
  });

  test("has no violations with the command palette open", async ({ page }) => {
    await page.goto("/");
    await openPalette(page);
    await expectNoA11yViolations(page, "the command palette");
  });
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test("filters through the sheet without losing the results", async ({ page }) => {
    await page.goto("/");

    const trigger = page.locator('button[aria-controls="filter-sheet"]');
    await expect(trigger).toHaveAttribute("aria-label", "Filters");
    // The sheet holds the same rail, so this targets the desktop column.
    await expect(page.locator("div.hidden.lg\\:block aside")).toBeHidden();

    await trigger.click();
    const sheet = page.locator("#filter-sheet");
    await expect(sheet).toBeVisible();

    await page.locator("#sheet-level-pg").click();
    await expect(page).toHaveURL(/\?level=pg/);
    await expect(sheet).toBeVisible();
    await expect(trigger).toHaveAttribute("aria-label", "Filters, 1 active");

    // A header wider than the screen widens the layout viewport, which moves a
    // bottom sheet's footer outside the visual viewport.
    const widths = await page.evaluate(() => ({
      layout: window.innerWidth,
      document: document.documentElement.scrollWidth,
    }));
    expect(widths.document).toBeLessThanOrEqual(widths.layout);

    await page.getByRole("button", { name: /^Show \d+ scholarships$/ }).click();
    await expect(sheet).toBeHidden();
    await expect(page.locator(".result-row").first()).toBeVisible();
  });

  test("has no violations with the filter sheet open", async ({ page }) => {
    await page.goto("/");
    await page.locator('button[aria-controls="filter-sheet"]').click();
    await expect(page.locator("#filter-sheet")).toBeVisible();
    await expectNoA11yViolations(page, "the filter sheet");
  });
});
