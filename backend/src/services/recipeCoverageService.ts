import type {
  CanonicalMealType,
  KetoMealPlanInput,
  KetoRecipe,
} from '../types/ketoPlanning';
import { isRecipeAllowedForDiet } from './mealPlanGenerator';

const DAYS = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
] as const;
const MEAL_TYPES: CanonicalMealType[] = ['breakfast', 'lunch', 'snack', 'dinner'];

export function analyzeRecipeCoverage(input: {
  recipes: KetoRecipe[];
  request: KetoMealPlanInput;
}): { warnings: string[]; missingMealTypes: CanonicalMealType[] } {
  const warnings: string[] = [];
  const missingMealTypes: CanonicalMealType[] = [];

  for (const mealType of MEAL_TYPES) {
    const eligible = input.recipes.filter(
      (recipe) =>
        recipe.mealType === mealType &&
        DAYS.some((day) =>
          isRecipeAllowedForDiet(
            recipe,
            input.request.dietType,
            day,
            input.request.nonVegDays,
          ),
        ),
    );
    const hasCoverageForEveryDay = DAYS.every((day) =>
      eligible.some((recipe) =>
        isRecipeAllowedForDiet(
          recipe,
          input.request.dietType,
          day,
          input.request.nonVegDays,
        ),
      ),
    );
    if (!hasCoverageForEveryDay) missingMealTypes.push(mealType);
    if (eligible.length < 4) {
      warnings.push(
        `${mealType} has ${eligible.length} eligible recipe${eligible.length === 1 ? '' : 's'}; four are recommended for weekly variety.`,
      );
    }
  }

  return { warnings, missingMealTypes };
}
