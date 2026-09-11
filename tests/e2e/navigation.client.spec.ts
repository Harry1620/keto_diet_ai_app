import { expect, test } from "@playwright/test";

test("client navigation omits Messages", async ({ page }) => {
  await page.goto("/client/demo-relationship");

  const navigation = page.getByRole("navigation", { name: "Dr. Ananya navigation" });
  await expect(navigation.getByRole("link", { name: "Messages" })).toHaveCount(0);

  for (const destination of ["Today", "My plan", "Check-in", "Progress", "Safe help"]) {
    await expect(navigation.getByRole("link", { name: destination })).toBeVisible();
  }
});
