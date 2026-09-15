import { expect, type Locator, type Page, test } from "@playwright/test";

/**
 * Mobile emulation mis-resolves pointer targets on this long page, so
 * interactions go through the keyboard. That also covers keyboard operability.
 */
async function activate(page: Page, target: Locator) {
  await target.focus();
  await page.keyboard.press("Enter");
}

test("meal tabs preserve edits and swap recipes into the week", async ({ page }, testInfo) => {
  await page.goto("/personal/meals");
  // The profile provider remounts its children when Clerk finishes loading.
  await page.waitForFunction(() => {
    const clerk = (window as Window & { Clerk?: { loaded: boolean } }).Clerk;
    return !document.querySelector("script[data-clerk-publishable-key]") || clerk?.loaded;
  });
  // The macro ring resizes after mount, which shifts everything below it.
  await expect(page.locator(".recharts-sector").first()).toBeVisible();

  const week = page.getByRole("tab", { name: "Week", exact: true });
  const groceries = page.getByRole("tab", { name: "Groceries", exact: true });
  await expect(week).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tabpanel")).toHaveCount(1);

  await activate(page, page.getByRole("button", { name: /Swap breakfast on Mon/ }));
  await activate(page, page.getByRole("button", { name: /Paneer salad/ }));
  await expect(page.getByRole("article").first()).toContainText("Paneer salad");
  await page.screenshot({ path: testInfo.outputPath("week.png"), fullPage: true });

  await week.focus();
  await page.keyboard.press("ArrowRight");
  await expect(groceries).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(groceries).toHaveAttribute("aria-selected", "true");

  const spinach = page.getByRole("checkbox", { name: /Fresh baby spinach/ });
  await spinach.check();
  await page.screenshot({ path: testInfo.outputPath("groceries.png"), fullPage: true });

  await activate(page, week);
  await expect(page.getByRole("article").first()).toContainText("Paneer salad");
  await activate(page, groceries);
  await expect(spinach).toBeChecked();
  await expect(page.getByRole("tabpanel")).toHaveCount(1);
});
