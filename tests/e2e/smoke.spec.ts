import { expect, test } from "@playwright/test";

test("landing exposes the three product contexts", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Wellness plans");
  await expect(page.getByRole("link", { name: /personal/i }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: /professional/i }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: /client/i }).first()).toBeVisible();
});

test("demo portals render without signing in", async ({ page }) => {
  for (const path of ["/personal", "/pro/demo", "/client/demo"]) {
    await page.goto(path);
    await expect(page.getByRole("img", { name: "Demo user" })).toBeVisible();
  }
});

test("meals plans a week from a blood report instead of a separate page", async ({ page }) => {
  await page.goto("/personal/meals");

  await expect(page.getByRole("link", { name: /blood reports/i })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Metabolic signals" })).toBeVisible();
  await expect(page.getByText("Report not stored")).toBeVisible();
  await expect(page.getByRole("tab", { name: "Week" })).toBeVisible();
  await expect(page.getByRole("tab", { name: "Groceries" })).toBeVisible();
  await expect(page.getByRole("tab", { name: /meal ideas/i })).toHaveCount(0);
  await expect(page.getByText("Designed for substitution")).toHaveCount(0);
});
