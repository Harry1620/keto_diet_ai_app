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

test("the header switcher picks one client and offers an invite", async ({ page }) => {
  await page.goto("/pro/nourish-studio");

  const switcher = page.getByRole("button", { name: "Switch client" });
  await expect(switcher).toContainText("Aarav Mehta");

  await switcher.click();
  await expect(page.getByRole("menuitem", { name: "All clients" })).toHaveCount(0);
  await expect(page.getByRole("menuitem", { name: "Invite client" })).toBeVisible();

  await page.getByRole("menuitem", { name: "Maya Rao" }).click();
  await expect(page.getByRole("heading", { name: "Maya Rao" })).toBeVisible();
  await expect(switcher).toContainText("Maya Rao");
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
