import { expect, test } from "@playwright/test";

import { expectNoA11yViolations } from "./a11y";

test.describe("not-found, loading and sign-in states", () => {
  test("answers an unknown address with the product's own 404", async ({ page }) => {
    const response = await page.goto("/no-such-page");

    expect(response?.status()).toBe(404);
    await expect(
      page.getByRole("heading", { level: 1, name: /could not be found/i }),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "Browse the catalogue" })).toBeVisible();
    await expectNoA11yViolations(page, "the not-found page");
  });

  test("uses the same 404 for a scholarship slug that does not exist", async ({ page }) => {
    const response = await page.goto("/s/no-such-scholarship");

    expect(response?.status()).toBe(404);
    await expect(
      page.getByRole("heading", { level: 1, name: /could not be found/i }),
    ).toBeVisible();
  });

  test("streams a labelled loading skeleton before the catalogue content", async ({
    request,
  }) => {
    const response = await request.get("/");

    expect(response.status()).toBe(200);
    const body = await response.text();
    expect(body).toContain('role="status"');
    expect(body).toContain("Loading scholarships");
  });

  test("tells a reader when sign-in cannot reach the server and lets them retry", async ({
    page,
  }) => {
    await page.route("**/api/auth/**", (route) => route.abort());
    await page.goto("/sign-in");

    // A controlled input keeps its React state, not the DOM value, so a fill
    // that lands before hydration is wiped by the first re-render, and WebKit
    // hydrates this page noticeably later than Chromium. Retry the whole
    // interaction until the form answers with its message (the same class of
    // race the palette helper covers, D047).
    const alert = page.locator('form [role="alert"]');
    await expect(async () => {
      await page.locator("#name").fill("Playwright Offline");
      await page.locator("#email").fill(`playwright-offline-${Date.now()}@example.org`);
      await page.locator("#password").fill("correct horse battery staple");
      await page.locator("form").getByRole("button", { name: "Create account" }).click();
      await expect(alert).toBeVisible({ timeout: 2_000 });
    }).toPass({ timeout: 20_000 });

    await expect(alert).toContainText(/could not|try again|failed/i);
    await expect(page.locator('form button[type="submit"]')).toBeEnabled();
  });
});
