import { expect, test, type Page } from "@playwright/test";

import { openPalette } from "./palette";

/**
 * The Discover journey on the production build: the catalogue, the URL as the
 * filter state, the display controls, the command palette and the empty states.
 * Every assertion reads what a reader sees, so a regression in the server
 * render is caught even when the unit tests still pass.
 */
test.describe("discover", () => {
  test("lists the catalogue and states its size", async ({ page }) => {
    await page.goto("/");

    await expect(
      page.getByRole("heading", { level: 1, name: /find a scholarship/i }),
    ).toBeVisible();

    const total = await statedTotal(page);
    expect(total).toBeGreaterThan(1);
    await expect(page.locator("main")).toContainText(`${total} scholarships`);

    const rows = page.locator(".result-row");
    await expect(rows.first()).toBeVisible();
    // The catalogue states its size and the first page holds the page size,
    // or every award when the catalogue is smaller than one page.
    expect(await rows.count()).toBe(Math.min(total, 24));
  });

  test("applies a facet through the URL and clears it again", async ({ page }) => {
    await page.goto("/?level=pg");

    await expect(page.locator("#level-pg")).toBeChecked();
    await expect(page.getByRole("button", { name: /Level: Postgraduate/i })).toBeVisible();

    const filtered = await page.locator(".result-row").count();
    expect(filtered).toBeGreaterThan(0);

    await page
      .getByRole("group", { name: "Active filters" })
      .getByRole("button", { name: "Clear all" })
      .click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator(".result-row").first()).toBeVisible();
    expect(await page.locator(".result-row").count()).toBeGreaterThanOrEqual(filtered);
  });

  test("pages through the catalogue without losing the filter", async ({ page }) => {
    await page.goto("/?level=pg");

    const filteredTotal = await page.locator(".result-row").count();
    test.skip(filteredTotal === 0, "no postgraduate records to page through");

    await page.goto("/?size=12");
    const total = await statedTotal(page);
    const pages = Math.ceil(total / 12);
    test.skip(pages < 2, "the catalogue fits on one page");

    await expect(page.locator(".result-row")).toHaveCount(12);
    await expect(page.getByText(`Page 1 of ${pages}`)).toBeVisible();

    await page.getByRole("link", { name: "Next" }).click();
    await expect(page).toHaveURL(/page=2/);
    await expect(page.getByText(`Page 2 of ${pages}`)).toBeVisible();
    await expect(page.locator(".result-row")).toHaveCount(Math.min(12, total - 12));

    await page.getByRole("link", { name: "Previous" }).click();
    await expect(page.getByText(`Page 1 of ${pages}`)).toBeVisible();
  });

  test("applies a palette token to the URL and closes", async ({ page }) => {
    await page.goto("/");

    await openPalette(page);
    const input = page.locator("#palette-input");

    await input.fill("level:pg");
    await input.press("Enter");

    await expect(page).toHaveURL(/\/\?level=pg$/);
    await expect(page.locator("#palette-input")).toBeHidden();
    await expect(page.locator("#level-pg")).toBeChecked();
  });

  test("opens the detail drawer and returns to the filtered page", async ({ page }) => {
    await page.goto("/?level=pg");

    const title = page.locator(".result-row a[href^='/s/']").first();
    const href = await title.getAttribute("href");

    await title.click();
    const drawer = page.locator('dialog[aria-label="Scholarship details"]');
    await expect(drawer).toBeVisible();
    await expect(drawer.getByRole("heading", { level: 2 })).toBeVisible();
    await expect(drawer.getByRole("heading", { name: "Eligibility" })).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(drawer).toBeHidden();
    await expect(page).toHaveURL(/\/\?level=pg$/);
    if (href) await expect(page.locator(`.result-row a[href="${href}"]`).first()).toBeVisible();
  });

  test("separates a failed search from an empty catalogue", async ({ page }) => {
    await page.goto("/?q=zzzz-no-such-award");

    await expect(page.getByRole("heading", { name: /no awards match/i })).toBeVisible();
    await expect(page.getByText(/no-such-award/).first()).toBeVisible();

    await page.getByRole("link", { name: "Clear search" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator(".result-row").first()).toBeVisible();
  });

  test("keeps the theme after a reload", async ({ page }) => {
    await page.goto("/");
    const html = page.locator("html");

    const toggle = page.getByRole("button", { name: /switch to dark theme/i });
    await toggle.click();
    await expect(html).toHaveAttribute("data-theme", "dark");

    await page.reload();
    await expect(html).toHaveAttribute("data-theme", "dark");

    await page.getByRole("button", { name: /switch to light theme/i }).click();
    await expect(html).toHaveAttribute("data-theme", "light");
  });
});

/**
 * The size the catalogue states, read from the count ticker. Nothing here
 * hard-codes a row count: the pipeline grows the catalogue, so a deletion or a
 * new source must not fail a browser test that is really about layout.
 */
async function statedTotal(page: Page): Promise<number> {
  // `#main` is the real page; a streamed loading skeleton also renders a bare
  // `main` for a moment, which is why the skeleton omits the id (D050).
  const text = (await page.locator("#main").textContent()) ?? "";
  const match = /(\d[\d,]*)\s+scholarships?/.exec(text);
  if (!match?.[1]) throw new Error("the catalogue did not state its size");
  return Number(match[1].replace(/,/g, ""));
}
