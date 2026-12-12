import { expect, test } from "@playwright/test";

import { expectNoA11yViolations } from "./a11y";

/**
 * The account journey on the production build: sign up, complete onboarding,
 * read the answers back after a reload, save an award, move its stage, remove
 * it, then sign out.
 *
 * The address is unique per run so the sign-up is a genuinely new account. Run
 * leftovers — including any from an interrupted suite — are removed by
 * `global-teardown.ts`, which deletes every `playwright-*@example.org` user,
 * its profile and its tracker rows.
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

  test("asks a signed-out visitor to sign in before saving", async ({ page }) => {
    await page.goto("/");

    const link = page.locator(".result-row a[href^='/s/']").first();
    const href = await link.getAttribute("href");
    expect(href).toBeTruthy();
    await page.goto(href!);

    await expect(page.getByRole("link", { name: "Sign in to save this award" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Save to tracker" })).toHaveCount(0);
    await expectNoA11yViolations(page, "detail signed out");

    const denied = await page.request.post("/api/applications", {
      data: { scholarshipSlug: href!.replace("/s/", "") },
    });
    expect(denied.status()).toBe(401);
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

    const firstAward = page.locator(".result-row a[href^='/s/']").first();
    const href = await firstAward.getAttribute("href");
    expect(href).toBeTruthy();
    await firstAward.click();

    const drawer = page.locator('dialog[aria-label="Scholarship details"]');
    await expect(drawer).toBeVisible();
    await drawer.getByRole("button", { name: "Save to tracker" }).click();
    await expect(drawer.getByRole("status")).toContainText("Saved to your tracker.");
    await expectNoA11yViolations(page, "detail with tracker");

    await drawer.getByLabel("Application stage").selectOption("preparing");
    await expect(drawer.getByRole("status")).toContainText("Stage set to Preparing.");

    await page.goto(href!);
    await expect(page.getByLabel("Application stage")).toHaveValue("preparing");
    await expectNoA11yViolations(page, "detail page");

    const listed = await page.request.get("/api/applications");
    expect(listed.status()).toBe(200);
    const body = (await listed.json()) as {
      applications: Array<{ scholarshipSlug: string; stage: string; deadline: string | null }>;
    };
    expect(body.applications).toHaveLength(1);
    expect(body.applications[0]).toMatchObject({ stage: "preparing" });
    expect(body.applications[0]?.scholarshipSlug).toBe(href!.replace("/s/", ""));

    await page.getByRole("button", { name: "Remove from tracker" }).click();
    await expect(page.getByRole("status")).toContainText("Removed from your tracker.");
    await expect(page.getByRole("button", { name: "Save to tracker" })).toBeVisible();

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
