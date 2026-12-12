import { expect, test } from "@playwright/test";

import { expectNoA11yViolations } from "./a11y";

/**
 * The account journey on the production build: sign up, complete onboarding,
 * read the answers back after a reload, then sign out.
 *
 * The address is unique per run so the sign-up is a genuinely new account. Run
 * leftovers — including any from an interrupted suite — are removed by
 * `global-teardown.ts`, which deletes every `playwright-*@example.org` user and
 * its profile.
 */
const PASSWORD = "playwright-only-password";
const stamp = Date.now();

test.describe("account onboarding", () => {
  test("sends a signed-out visitor from onboarding to sign in", async ({ page }) => {
    await page.goto("/onboarding");

    await expect(page).toHaveURL(/\/sign-in$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/keep track of what fits/i);
  });

  test("sends a signed-out visitor from matches to sign in", async ({ page }) => {
    await page.goto("/matches");

    await expect(page).toHaveURL(/\/sign-in$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/keep track of what fits/i);
  });

  test("creates an account, saves a profile and reads it back", async ({ page }) => {
    const email = `playwright-${stamp}@example.org`;

    await page.goto("/sign-in");
    await expectNoA11yViolations(page, "sign-in");

    await page.getByLabel("Name").fill("Playwright Applicant");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill(PASSWORD);
    await page.getByRole("button", { name: "Create account" }).last().click();

    await expect(page).toHaveURL(/\/onboarding$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      /what you are looking for/i,
    );
    await expectNoA11yViolations(page, "onboarding");

    await page.getByLabel("Education level").selectOption("pg");
    await page.getByLabel("Age").fill("24");
    await page.getByLabel("Citizenship").selectOption("DE");
    await page.getByLabel("Country of residence").selectOption("NL");
    await page.getByRole("checkbox", { name: "Education", exact: true }).check();
    await page.getByLabel("Study destinations").selectOption(["DE", "NL"]);
    await page.getByLabel("GPA", { exact: true }).fill("3.55");
    await page.getByLabel("GPA scale").fill("4");
    await page.getByRole("radio", { name: "No", exact: true }).check();

    await page.getByRole("button", { name: "Save and see matches" }).click();
    await expect(page).toHaveURL(/\/matches$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      /awards that fit your answers/i,
    );
    await expectNoA11yViolations(page, "matches");
    await expect(page.getByText("Why this matches").first()).toBeVisible();
    await expect(page.getByText(/Fit \d+\/100/).first()).toBeVisible();

    await page.goto("/onboarding");
    await expect(page.getByRole("link", { name: "See your matches" })).toBeVisible();
    await expect(page.getByLabel("Education level")).toHaveValue("pg");
    await expect(page.getByLabel("GPA", { exact: true })).toHaveValue("3.55");
    await expect(page.getByLabel("GPA scale")).toHaveValue("4");
    await expect(page.getByRole("checkbox", { name: "Education", exact: true })).toBeChecked();
    await expect(page.getByRole("radio", { name: "No", exact: true })).toBeChecked();
    await expect(page.getByLabel("Study destinations")).toHaveValues(["DE", "NL"]);

    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/$/);

    await page.goto("/onboarding");
    await expect(page).toHaveURL(/\/sign-in$/);
  });
});
