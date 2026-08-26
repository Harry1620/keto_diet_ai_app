import {
  CanonicalDietType,
  KetoPlanValidation,
  PlannedKetoDay,
  Weekday,
} from '../types/ketoPlanning';

export function validateGeneratedKetoPlan(input: {
  plan: PlannedKetoDay[];
  dietType: CanonicalDietType;
  nonVegDays: Weekday[];
  netCarbsRange: [number, number];
  maxRecipeRepeats: number;
}): KetoPlanValidation {
  const errors: string[] = [];
  const warnings: string[] = [];
  const recipeCounts = new Map<string, number>();
  const nonVegDaySet = new Set(input.nonVegDays);

  if (input.plan.length !== 7) {
    errors.push('Plan must contain exactly 7 days.');
  }

  for (const day of input.plan) {
    if (day.totals.netCarbs > input.netCarbsRange[1]) {
      errors.push(
        `${day.day} exceeds net carb target: ${day.totals.netCarbs}g.`,
      );
    }

    if (day.totals.netCarbs < input.netCarbsRange[0]) {
      warnings.push(
        `${day.day} is below net carb range: ${day.totals.netCarbs}g.`,
      );
    }

    for (const meal of Object.values(day.meals)) {
      const portionMultiplier = meal.portionMultiplier ?? 1;
      if (portionMultiplier < 0.5 || portionMultiplier > 2) {
        errors.push(
          `${meal.title} has an invalid portion multiplier of ${portionMultiplier}.`,
        );
      }
      if (meal.publicationStatus && meal.publicationStatus !== 'published') {
        warnings.push(`${meal.title} is not yet a published vault recipe.`);
      }
      recipeCounts.set(meal.recipeId, (recipeCounts.get(meal.recipeId) ?? 0) + 1);

      const isNonVegRecipe =
        meal.nonVeg ||
        meal.containsEggs ||
        meal.containsMeat ||
        meal.containsSeafood;

      if (
        input.dietType === 'keto_non_vegetarian' &&
        isNonVegRecipe &&
        !nonVegDaySet.has(day.day)
      ) {
        errors.push(`${meal.title} appears on non-veg restricted day ${day.day}.`);
      }

      if (
        input.dietType === 'keto_vegetarian' &&
        isNonVegRecipe
      ) {
        errors.push(`${meal.title} is not allowed for ${input.dietType}.`);
      }

      if (
        input.dietType === 'keto_vegan' &&
        (isNonVegRecipe || meal.containsDairy || !meal.vegan)
      ) {
        errors.push(`${meal.title} is not allowed for ${input.dietType}.`);
      }
    }
  }

  for (const [recipeId, count] of recipeCounts) {
    if (count > input.maxRecipeRepeats) {
      warnings.push(
        `Recipe ${recipeId} repeats ${count} times; target maximum is ${input.maxRecipeRepeats}.`,
      );
    }
  }

  return {
    keto_compliant: errors.length === 0,
    daily_net_carbs_range_g: input.netCarbsRange,
    errors,
    warnings,
  };
}
