import { expect, test } from "@playwright/test";

test("professional navigation omits Clients, Messages and Settings", async ({ page }) => {
  await page.goto("/pro/nourish-studio");

  const navigation = page.getByRole("navigation", { name: "Nourish Studio navigation" });
  for (const gone of ["Clients", "Messages", "Settings"]) {
    await expect(navigation.getByRole("link", { name: gone })).toHaveCount(0);
  }

  for (const destination of ["Overview", "Knowledge", "Plans"]) {
    await expect(navigation.getByRole("link", { name: destination })).toBeVisible();
  }
});

test("clients are picked from the header switcher", async ({ page }) => {
  await page.goto("/pro/nourish-studio");

  await page.getByRole("button", { name: "Switch client" }).click();
  await expect(page.getByRole("menuitem", { name: "All clients" })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: "Invite client" })).toBeVisible();
});

test("professional clients, messages and settings routes are gone", async ({ page }) => {
  for (const path of [
    "/pro/nourish-studio/clients",
    "/pro/nourish-studio/messages",
    "/pro/nourish-studio/settings",
  ]) {
    const response = await page.goto(path);
    expect(response?.status()).toBe(404);
    await expect(page.getByText("Page not found")).toBeVisible();
  }
});
