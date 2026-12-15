import { expect, test, type Page } from "@playwright/test";

import { expectNoA11yViolations } from "./a11y";

/**
 * The account journey on the production build: sign up, complete onboarding,
 * read the answers back after a reload, save an award, move its stage on the
 * Kanban board with the keyboard, add a checklist step, a note and a reminder,
 * save a filter, turn its alerts on, record a digest, delete the filter, switch
 * the tracker to the list view, remove the award, then sign out.
 *
 * The address is unique per run so the sign-up is a genuinely new account. Run
 * leftovers — including any from an interrupted suite — are removed by
 * `global-teardown.ts`, which deletes every `playwright-*@example.org` user,
 * its profile, tracker rows, saved filters and digests.
 */
const PASSWORD = "playwright-only-password";
// The same spec runs once per browser project, so the address carries a random
// suffix as well as the clock: two workers can load this module in one tick.
const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

/**
 * Navigates after an action that made the app refresh itself.
 *
 * Saving to the tracker, changing a stage and removing the award all call
 * `router.refresh()`. A hard navigation started while that soft refresh is in
 * flight is cancelled by it, and WebKit reports the cancellation as
 * "interrupted by another navigation" — the CI runner hit exactly that three
 * times in a row while a laptop did not. Wait for the network to settle, then
 * navigate; retry if the refresh was still landing.
 */
async function gotoAfterRefresh(page: Page, url: string): Promise<void> {
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    await page.waitForLoadState("networkidle");
    try {
      await page.goto(url);
      return;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (attempt === 3 || !message.includes("interrupted by another navigation")) {
        throw error;
      }
    }
  }
}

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

  test("sends a signed-out visitor from the tracker to sign in", async ({ page }) => {
    await page.goto("/tracker");

    await expect(page).toHaveURL(/\/sign-in$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/keep track of what fits/i);

    const calendar = await page.request.get("/tracker/calendar.ics");
    expect(calendar.status()).toBe(401);
  });

  test("sends a signed-out visitor from saved filters to sign in", async ({ page }) => {
    await page.goto("/filters");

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

  // One journey over a remote database: sign-up, profile save, a catalogue
  // read, a save, five tracker writes and a reload. Each step is a round-trip
  // to Neon, so the default 30 s budget is too tight (D008).
  test("creates an account, saves a profile and reads it back", async ({ page }) => {
    test.setTimeout(120_000);
    const email = `playwright-${stamp}@example.org`;

    await gotoAfterRefresh(page, "/sign-in");
    await expectNoA11yViolations(page, "sign-in");

    await page.getByLabel("Name").fill("Playwright Applicant");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill(PASSWORD);
    await page.getByRole("button", { name: "Create account" }).last().click();

    // Sign-up is two Neon round-trips (the user and its account row); under a
    // parallel suite that can outlast the default 5 s matcher budget.
    await expect(page).toHaveURL(/\/onboarding$/, { timeout: 30_000 });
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
    await expect(page).toHaveURL(/\/matches$/, { timeout: 30_000 });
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
    // Success is the saved control appearing. The confirmation line is set in
    // the same batch, but the refresh that follows can remount the control, so
    // the durable state is what this waits for.
    await expect(drawer.getByLabel("Application stage")).toHaveValue("saved", { timeout: 20_000 });
    await expectNoA11yViolations(page, "detail with tracker");

    await drawer.getByLabel("Application stage").selectOption("preparing");
    await expect(drawer.getByLabel("Application stage")).toHaveValue("preparing", {
      timeout: 20_000,
    });

    await gotoAfterRefresh(page, href!);
    await expect(page.getByLabel("Application stage")).toHaveValue("preparing");
    await expectNoA11yViolations(page, "detail page");

    const listed = await page.request.get("/api/applications");
    expect(listed.status()).toBe(200);
    const body = (await listed.json()) as {
      applications: Array<{
        scholarshipSlug: string;
        scholarshipTitle: string;
        stage: string;
        deadline: string | null;
      }>;
    };
    expect(body.applications).toHaveLength(1);
    expect(body.applications[0]).toMatchObject({ stage: "preparing" });
    expect(body.applications[0]?.scholarshipSlug).toBe(href!.replace("/s/", ""));

    const title = body.applications[0]?.scholarshipTitle ?? "";
    expect(title).not.toBe("");

    await gotoAfterRefresh(page, "/tracker");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      /every application in one place/i,
    );
    await expectNoA11yViolations(page, "tracker board");

    const card = page.locator("article").filter({ hasText: title });
    await expect(card).toBeVisible();
    await card.getByText("Checklist, notes and reminders").click();

    await card.getByLabel("New checklist step").fill("Ask a referee");
    await card.getByRole("button", { name: "Add step" }).click();
    await expect(card.getByRole("status")).toContainText("Step added.", { timeout: 20_000 });

    // The tick is only adopted after the API write returns, so the click is
    // asserted through the retrying matcher rather than Playwright's
    // immediate post-click check.
    const step = card.getByRole("checkbox", { name: "Ask a referee" });
    await step.click();
    await expect(card.getByRole("status")).toContainText("Step done.", { timeout: 20_000 });
    await expect(step).toBeChecked();

    await card.getByLabel("New note").fill("Reference number 42.");
    await card.getByRole("button", { name: "Save note" }).click();
    await expect(card.getByRole("status")).toContainText("Note saved.", { timeout: 20_000 });
    await expect(card.getByText("Reference number 42.")).toBeVisible();

    // A reminder needs a future deadline: the catalogue states one for some
    // awards and is silent for others, and a passed date must be refused.
    if ((await card.getByText(/^Closes (in|\d)/).count()) > 0) {
      await card.getByLabel("Add a reminder").selectOption("3");
      await card.getByRole("button", { name: "Add reminder" }).click();
      await expect(card.getByRole("status")).toContainText("Reminder saved for", {
        timeout: 20_000,
      });
      await expect(card.getByRole("button", { name: /^Cancel the reminder/ })).toBeVisible();
    } else if ((await card.getByText("Deadline passed").count()) > 0) {
      await card.getByRole("button", { name: "Add reminder" }).click();
      await expect(card.getByRole("alert")).toContainText("already passed", { timeout: 20_000 });
    } else {
      await expect(card.getByText(/states no deadline/)).toBeVisible();
    }

    // Reminder delivery is on demand until the scheduled job lands. The answer
    // names the transport, so either branch is honest: nothing due yet, a
    // console-processed reminder, or a real send.
    const reminderTools = page.getByRole("region", { name: "Reminders and calendar" });
    await reminderTools.getByRole("button", { name: "Send due reminders" }).click();
    await expect(reminderTools.getByRole("status")).toContainText(
      /(No reminders are due yet|Processed \d+ reminder|Sent \d+ reminder)/,
      { timeout: 20_000 },
    );

    const calendar = await page.request.get("/tracker/calendar.ics");
    expect(calendar.status()).toBe(200);
    expect(calendar.headers()["content-type"]).toContain("text/calendar");
    const ics = await calendar.text();
    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("END:VCALENDAR");
    // Only a stated deadline becomes an event; a silent one is not invented.
    if (body.applications[0]?.deadline) {
      expect(ics).toContain("BEGIN:VEVENT");
      expect(ics).toContain("DTSTART;VALUE=DATE:");
    } else {
      expect(ics).not.toContain("BEGIN:VEVENT");
    }

    await expectNoA11yViolations(page, "tracker card open");

    await card.getByRole("button", { name: "Move", exact: true }).click();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("status").filter({ hasText: "moved to Submitted" })).toBeAttached({
      timeout: 20_000,
    });
    await expect(
      page.getByRole("region", { name: /^Submitted/ }).getByRole("link", { name: title }),
    ).toBeVisible({ timeout: 20_000 });
    await expectNoA11yViolations(page, "tracker after a keyboard move");

    await page.getByRole("link", { name: "List" }).click();
    await expect(page).toHaveURL(/view=list/);
    await expect(page.getByRole("row").filter({ hasText: title })).toContainText("Submitted");
    await expectNoA11yViolations(page, "tracker list");

    await gotoAfterRefresh(page, href!);
    await expect(page.getByLabel("Application stage")).toHaveValue("submitted");

    await page.getByRole("button", { name: "Remove from tracker" }).click();
    // The removed state is the proof: the confirmation line can be replaced by
    // the refresh that follows the write.
    await expect(page.getByRole("button", { name: "Save to tracker" })).toBeVisible({
      timeout: 20_000,
    });

    // A saved filter is the canonical filter object, not a copy of a page. The
    // account stores it, alerts can be turned on, and Send now records a digest
    // (the console transport when no Resend credentials are configured).
    await gotoAfterRefresh(page, "/?level=pg");
    const rail = page.locator('aside[aria-label="Filters"]:visible').first();
    await rail.getByRole("button", { name: "Save filter" }).click();

    const saveDialog = page.locator("dialog[open]");
    await expect(saveDialog.getByRole("heading", { name: "Keep this filter" })).toBeVisible();
    await saveDialog.getByLabel("Name").fill("Playwright filter");
    await saveDialog.getByRole("button", { name: "Save to account" }).click();
    await expect(saveDialog.getByText("Saved to your filters.")).toBeVisible({ timeout: 20_000 });
    await saveDialog.getByRole("link", { name: "Open your saved filters" }).click();

    await expect(page).toHaveURL(/\/filters$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/filters worth keeping/i);
    await expectNoA11yViolations(page, "saved filters");

    const savedRow = page.locator("li").filter({ hasText: "Playwright filter" });
    await expect(savedRow).toBeVisible();
    await savedRow.getByRole("button", { name: "Turn alerts on" }).click();
    await expect(savedRow.getByRole("status")).toContainText("Alerts turned on.", {
      timeout: 20_000,
    });

    await savedRow.getByRole("button", { name: "Send now" }).click();
    await expect(savedRow.getByRole("status")).toContainText(/(Recorded|Sent) a digest/, {
      timeout: 20_000,
    });
    await expect(savedRow.getByText(/Last digest covered up to/)).toBeVisible({ timeout: 20_000 });

    page.once("dialog", (confirm) => void confirm.accept());
    await savedRow.getByRole("button", { name: "Delete", exact: true }).click();
    await expect(page.getByText("No saved filters yet")).toBeVisible({ timeout: 20_000 });

    await gotoAfterRefresh(page, "/onboarding");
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
