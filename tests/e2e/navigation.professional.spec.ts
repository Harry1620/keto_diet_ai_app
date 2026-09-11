import { expect, test } from "@playwright/test";

test("professional navigation omits Messages and Settings", async ({ page }) => {
  await page.goto("/pro/nourish-studio");

  const navigation = page.getByRole("navigation", { name: "Nourish Studio navigation" });
  await expect(navigation.getByRole("link", { name: "Messages" })).toHaveCount(0);
  await expect(navigation.getByRole("link", { name: "Settings" })).toHaveCount(0);

  for (const destination of ["Overview", "Clients", "Knowledge", "Plans"]) {
    await expect(navigation.getByRole("link", { name: destination })).toBeVisible();
  }
});
