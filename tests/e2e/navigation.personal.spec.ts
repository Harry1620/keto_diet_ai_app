import { expect, test } from "@playwright/test";

test("personal navigation omits Blood reports", async ({ page }) => {
  await page.goto("/personal");

  const navigation = page.getByRole("navigation", { name: "Personal navigation" });
  await expect(navigation.getByRole("link", { name: "Blood reports" })).toHaveCount(0);

  for (const destination of ["Overview", "Meals", "Mental", "Sports"]) {
    await expect(navigation.getByRole("link", { name: destination })).toBeVisible();
  }
});
