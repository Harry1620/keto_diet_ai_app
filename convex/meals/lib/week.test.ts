import { describe, expect, it } from "vitest";
import { emptyMarkers } from "./markers";
import { planRecipes } from "./recipes";
import { calculateTargets, type PlanProfile } from "./targets";
import { buildWeek, type DietType, dailyNetCarbs } from "./week";

const profile: PlanProfile = { age: 35, gender: "female", heightCm: 165, weightKg: 70 };
const targets = calculateTargets(profile, "weightLoss", { ...emptyMarkers(), hba1c: 5.9 });
const diets: DietType[] = ["ketoVegetarian", "ketoVegan", "ketoNonVegetarian"];

describe("buildWeek", () => {
  it.each(diets)("builds seven days for %s", (diet) => {
    const { days } = buildWeek(diet, targets);

    expect(days).toHaveLength(7);
    expect(days.map((day) => day.id)).toEqual(["mon", "tue", "wed", "thu", "fri", "sat", "sun"]);
  });

  it.each(diets)("keeps every day inside the net carb ceiling for %s", (diet) => {
    const { days } = buildWeek(diet, targets);

    for (const day of days) {
      expect(dailyNetCarbs(day)).toBeLessThanOrEqual(targets.netCarbsRange[1]);
    }
  });

  it("excludes meat, fish, and eggs from a vegetarian week", () => {
    const { days } = buildWeek("ketoVegetarian", targets);
    const chosen = days.flatMap((day) => [day.breakfast.recipeId, day.dinner.recipeId]);

    for (const recipeId of chosen) {
      const recipe = planRecipes.find((option) => option.id === recipeId);
      expect(recipe?.containsMeatOrFish).toBe(false);
      expect(recipe?.containsEggs).toBe(false);
    }
  });

  it("excludes dairy and eggs from a vegan week", () => {
    const { days } = buildWeek("ketoVegan", targets);
    const chosen = days.flatMap((day) => [day.breakfast.recipeId, day.dinner.recipeId]);

    for (const recipeId of chosen) {
      const recipe = planRecipes.find((option) => option.id === recipeId);
      expect(recipe?.vegan).toBe(true);
    }
  });

  it("builds a grocery list covering the meals it chose", () => {
    const { days, groceries } = buildWeek("ketoNonVegetarian", targets);
    const firstBreakfast = planRecipes.find((recipe) => recipe.id === days[0].breakfast.recipeId);

    expect(groceries.length).toBeGreaterThan(0);
    for (const ingredient of firstBreakfast?.ingredients ?? []) {
      expect(groceries.some((item) => item.name === ingredient)).toBe(true);
    }
  });
});
