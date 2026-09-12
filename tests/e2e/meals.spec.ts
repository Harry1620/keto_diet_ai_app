import { expect, test } from "@playwright/test";

test("meal tabs preserve edits and apply catalog recipes to the week", async ({
  page,
}, testInfo) => {
  await page.goto("/personal/meals");
  // The profile provider remounts its children when Clerk finishes loading.
  await page.waitForFunction(() => {
    const clerk = (window as Window & { Clerk?: { loaded: boolean } }).Clerk;
    return !document.querySelector("script[data-clerk-publishable-key]") || clerk?.loaded;
  });
  const week = page.getByRole("tab", { name: "Week", exact: true });
  const ideas = page.getByRole("tab", { name: "Meal ideas", exact: true });
  const groceries = page.getByRole("tab", { name: "Groceries", exact: true });
  await expect(week).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tabpanel")).toHaveCount(1);
  await page.screenshot({ path: testInfo.outputPath("week.png"), fullPage: true });

  await week.focus();
  await page.keyboard.press("ArrowRight");
  await expect(ideas).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(ideas).toHaveAttribute("aria-selected", "true");
  const search = page.getByPlaceholder("Search keto meals", { exact: false });
  await search.fill("Almond flour pancakes");
  await page.getByRole("button", { name: "Use in week", exact: true }).click();
  await week.click();
  await expect(page.getByRole("article").first()).toContainText("Almond flour pancakes");

  await groceries.click();
  const spinach = page.getByRole("checkbox", { name: /Fresh baby spinach/ });
  await spinach.check();
  await ideas.click();
  await expect(search).toHaveValue("Almond flour pancakes");
  await groceries.click();
  await expect(spinach).toBeChecked();
  await expect(page.getByRole("tabpanel")).toHaveCount(1);
  await page.screenshot({ path: testInfo.outputPath("groceries.png"), fullPage: true });
});
