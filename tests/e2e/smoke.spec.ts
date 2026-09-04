import { expect, test } from "@playwright/test";

test("landing exposes the three product contexts", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Wellness plans");
  await expect(page.getByRole("link", { name: /personal/i }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: /professional/i }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: /client/i }).first()).toBeVisible();
});

test("demo portals render without integrations", async ({ page }) => {
  for (const path of ["/personal", "/pro/nourish-studio", "/client/demo-relationship"]) {
    await page.goto(path);
    await expect(page.getByText("Demo mode")).toBeVisible();
  }
});
