import { expect, test } from "@playwright/test";

test("the shell renders the product name, the skip link and the catalogue", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("link", { name: "Bursary" })).toBeVisible();
  await expect(page.getByRole("link", { name: /skip to content/i })).toHaveCount(1);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/find a scholarship/i);
  await expect(page.locator(".result-row").first()).toBeVisible();
});
