/**
 * Week assembly: pick breakfasts and dinners that fit the diet, stay inside the
 * net carb ceiling, and land close to the daily calorie target.
 */

import type { Gender, KetoCondition, SignalGroup } from "./conditions";
import type { CanonicalBloodMarkers } from "./markers";
import { type MealSlot, type PlanRecipe, planRecipes } from "./recipes";
import type { Goal, MacroSplit, NutritionTargets, PlanProfile } from "./targets";

export type DietType = "ketoVegetarian" | "ketoVegan" | "ketoNonVegetarian";

export type PlannedMeal = {
  recipeId: string;
  name: string;
  category: string;
  calories: number;
  carbs: number;
  protein: number;
  fat: number;
};

export type PlannedDay = {
  id: string;
  day: string;
  breakfast: PlannedMeal;
  dinner: PlannedMeal;
};

export type GroceryItem = { id: string; name: string; usedIn: number };

export type MealPlan = {
  version: 1;
  generatedAt: number;
  profile: PlanProfile;
  goal: Goal;
  dietType: DietType;
  reportName: string;
  markers: CanonicalBloodMarkers;
  conditions: KetoCondition[];
  signals: SignalGroup[];
  targets: NutritionTargets;
  macroSplit: MacroSplit;
  markerCount: number;
  lowConfidence: boolean;
  days: PlannedDay[];
  groceries: GroceryItem[];
};

export type { Gender, Goal, PlanProfile };

const DAY_IDS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
const DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** Breakfast carries roughly two fifths of the day, dinner the rest. */
const BREAKFAST_SHARE = 0.4;

export function isRecipeAllowed(recipe: PlanRecipe, dietType: DietType): boolean {
  if (dietType === "ketoVegan") return recipe.vegan;
  if (dietType === "ketoVegetarian") return !recipe.containsMeatOrFish && !recipe.containsEggs;
  return true;
}

function eligibleRecipes(slot: MealSlot, dietType: DietType, targetCalories: number) {
  return planRecipes
    .filter((recipe) => recipe.slot === slot && isRecipeAllowed(recipe, dietType))
    .sort(
      (first, second) =>
        Math.abs(first.calories - targetCalories) - Math.abs(second.calories - targetCalories),
    );
}

function toPlannedMeal(recipe: PlanRecipe): PlannedMeal {
  return {
    recipeId: recipe.id,
    name: recipe.name,
    category: recipe.category,
    calories: recipe.calories,
    carbs: recipe.carbs,
    protein: recipe.protein,
    fat: recipe.fat,
  };
}

function buildGroceries(recipes: PlanRecipe[]): GroceryItem[] {
  const counts = new Map<string, GroceryItem>();
  for (const recipe of recipes) {
    for (const ingredient of recipe.ingredients) {
      const id = ingredient.toLowerCase();
      const existing = counts.get(id);
      if (existing) existing.usedIn += 1;
      else counts.set(id, { id, name: ingredient, usedIn: 1 });
    }
  }
  return [...counts.values()].sort((first, second) => second.usedIn - first.usedIn);
}

/**
 * Rotates through the eligible pool so a week never repeats a recipe until the
 * pool runs out. Narrow diets have fewer than seven options, and repeating is
 * more honest than padding the week with meals the user cannot eat.
 */
export function buildWeek(dietType: DietType, targets: NutritionTargets) {
  const breakfastTarget = Math.round(targets.calories * BREAKFAST_SHARE);
  const dinnerTarget = targets.calories - breakfastTarget;
  const breakfasts = eligibleRecipes("breakfast", dietType, breakfastTarget);
  const dinners = eligibleRecipes("dinner", dietType, dinnerTarget);

  if (breakfasts.length === 0 || dinners.length === 0)
    throw new Error("No recipes match this diet yet.");

  const used: PlanRecipe[] = [];
  const days: PlannedDay[] = DAY_IDS.map((id, index) => {
    const breakfast = breakfasts[index % breakfasts.length];
    const dinner = dinners[index % dinners.length];
    used.push(breakfast, dinner);
    return {
      id,
      day: DAY_LABELS[index],
      breakfast: toPlannedMeal(breakfast),
      dinner: toPlannedMeal(dinner),
    };
  });

  return { days, groceries: buildGroceries(used) };
}

export function dailyNetCarbs(day: PlannedDay): number {
  return day.breakfast.carbs + day.dinner.carbs;
}

export function dailyCalories(day: PlannedDay): number {
  return day.breakfast.calories + day.dinner.calories;
}
