import { expect, test } from "@playwright/test";

test("nutrition edits, substitutions, groceries and notes survive a demo reload", async ({
  page,
}) => {
  await page.goto("/personal/nutrition");
  await expect(page.getByRole("heading", { name: "Your nutrition notebook." })).toBeVisible();
  await page.getByRole("button", { name: "Edit Monday breakfast", exact: true }).click();
  await page.getByRole("searchbox", { name: "Search meal ideas" }).fill("zzzz");
  await expect(page.getByText("No matching ideas.", { exact: false })).toBeVisible();
  await page.getByRole("searchbox", { name: "Search meal ideas" }).fill("tofu");
  await page.getByRole("button", { name: "Tofu with sautéed greens", exact: true }).click();
  await expect(page.getByLabel("Meal name", { exact: true })).toHaveValue(
    "Tofu with sautéed greens",
  );
  await page.getByLabel("Meal name", { exact: true }).fill("Monday tofu with herbs");
  await page.getByLabel("Ingredients, one per line").fill("Tofu\nFresh basil\nTofu");
  await page.getByRole("button", { name: "Apply meal", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Edit Monday breakfast", exact: true }),
  ).toContainText("Monday tofu with herbs");
  await page.getByRole("button", { name: "Grocery list", exact: true }).click();
  await page.getByRole("checkbox", { name: "Fresh basil 1 meal", exact: true }).check();
  await page.getByRole("button", { name: "My notes", exact: true }).click();
  await page.getByLabel("Your weekly note").fill("Tuesday needs a quick dinner.");
  await page.getByRole("button", { name: "Save changes", exact: true }).click();
  await expect(page.getByText("Week saved in this browser tab.", { exact: true })).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Edit Monday breakfast", exact: true }),
  ).toContainText("Monday tofu with herbs");
  await page.getByRole("button", { name: "Grocery list", exact: true }).click();
  await expect(
    page.getByRole("checkbox", { name: "Fresh basil 1 meal", exact: true }),
  ).toBeChecked();
  await page.getByRole("button", { name: "My notes", exact: true }).click();
  await expect(page.getByLabel("Your weekly note")).toHaveValue("Tuesday needs a quick dinner.");
});

test("week navigation protects unsaved edits and starts another week empty", async ({ page }) => {
  await page.goto("/personal/nutrition");
  await page.getByRole("button", { name: "My notes", exact: true }).click();
  await page.getByLabel("Your weekly note").fill("Unsaved note");
  await page.getByRole("button", { name: "Next week", exact: true }).click();
  await expect(page.getByText("Keep your changes before leaving?", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Stay here", exact: true }).click();
  await expect(page.getByLabel("Your weekly note")).toHaveValue("Unsaved note");
  await page.getByRole("button", { name: "Next week", exact: true }).click();
  await page.getByRole("button", { name: "Save and continue", exact: true }).click();
  await expect(page.getByText("0 of 21 meals planned", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "This week", exact: true }).click();
  await page.getByRole("button", { name: "My notes", exact: true }).click();
  await expect(page.getByLabel("Your weekly note")).toHaveValue("Unsaved note");
});

test("storage failure keeps edits available and reports a failed save", async ({ page }) => {
  await page.goto("/personal/nutrition");
  await page.getByRole("button", { name: "My notes", exact: true }).click();
  await page.getByLabel("Your weekly note").fill("Keep this edit");
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new Error("Storage blocked");
    };
  });
  await page.getByRole("button", { name: "Save changes", exact: true }).click();
  await expect(page.locator("[data-nutrition]").getByRole("alert")).toContainText(
    "Your week could not be saved",
  );
  await expect(page.getByLabel("Your weekly note")).toHaveValue("Keep this edit");
  await expect(page.getByRole("button", { name: "Save changes", exact: true })).toBeEnabled();
});
