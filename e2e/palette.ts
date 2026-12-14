import { expect, type Page } from "@playwright/test";

/**
 * Opens the command palette and waits for its input.
 *
 * The palette binds its shortcut after hydration, so a key pressed in the
 * first frame of a cold load can land before the listener exists. Retrying the
 * shortcut is the same race a reader hits on a slow load, not a hidden wait:
 * the dialog still has to become visible for the assertion to pass.
 */
export async function openPalette(page: Page): Promise<void> {
  await expect(async () => {
    await page.keyboard.press("Control+k");
    await expect(page.locator("#palette-input")).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: 10_000 });
}
