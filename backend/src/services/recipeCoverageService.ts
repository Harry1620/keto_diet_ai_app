import type {
  CanonicalDietType,
  CanonicalMealType,
  KetoRecipe,
  Weekday,
} from '../types/ketoPlanning';
import { isRecipeAllowedForDiet } from './mealPlanGenerator';
import { listReplacementRecipes } from './recipeRepository';

export const REQUIRED_MEAL_TYPES: CanonicalMealType[] = [
  'breakfast',
  'lunch',
  'snack',
  'dinner',
];

const COVERAGE_DAY: Weekday = 'monday';

export interface MealTypeCoverage {
  published: number;
  eligibleDrafts: number;
  target: number;
  missing: number;
  publishedRestrictedDay: number;
  draftRestrictedDay: number;
  publishedNonVeg: number;
  draftNonVeg: number;
  restrictedDayTarget: number;
  nonVegTarget: number;
}

export interface RecipeCoverageResponse {
  dietType: CanonicalDietType;
  sufficient: boolean;
  draftsWouldSatisfy: boolean;
  mealTypes: Record<CanonicalMealType, MealTypeCoverage>;
}

function isPublished(recipe: KetoRecipe): boolean {
  return !recipe.publicationStatus || recipe.publicationStatus === 'published';
}

function isDraft(recipe: KetoRecipe): boolean {
  return recipe.publicationStatus === 'draft';
}

function isNonVegRecipe(recipe: KetoRecipe): boolean {
  return Boolean(
    recipe.nonVeg ||
      recipe.containsEggs ||
      recipe.containsMeat ||
      recipe.containsSeafood,
  );
}

function isRestrictedDayEligible(
  recipe: KetoRecipe,
  dietType: CanonicalDietType,
): boolean {
  return isRecipeAllowedForDiet(recipe, dietType, COVERAGE_DAY, []);
}

export function calculateRecipeCoverage(input: {
  recipes: KetoRecipe[];
  dietType: CanonicalDietType;
  minimumPerMealType?: number;
}): RecipeCoverageResponse {
  const minimum = Math.max(1, Math.min(input.minimumPerMealType ?? 4, 4));
  const nonVegTarget = input.dietType === 'keto_non_vegetarian' ? 2 : 0;
  const mealTypes = {} as Record<CanonicalMealType, MealTypeCoverage>;

  for (const mealType of REQUIRED_MEAL_TYPES) {
    const recipes = input.recipes.filter(
      (recipe) => recipe.mealType === mealType && recipe.ketoSafe,
    );
    const restrictedPublished = recipes.filter(
      (recipe) =>
        isPublished(recipe) &&
        isRestrictedDayEligible(recipe, input.dietType),
    ).length;
    const restrictedDrafts = recipes.filter(
      (recipe) =>
        isDraft(recipe) &&
        isRestrictedDayEligible(recipe, input.dietType),
    ).length;
    const nonVegPublished = nonVegTarget
      ? recipes.filter((recipe) => isPublished(recipe) && isNonVegRecipe(recipe)).length
      : 0;
    const nonVegDrafts = nonVegTarget
      ? recipes.filter((recipe) => isDraft(recipe) && isNonVegRecipe(recipe)).length
      : 0;
    const published =
      Math.min(restrictedPublished, minimum) +
      Math.min(nonVegPublished, nonVegTarget);
    const eligibleDrafts =
      Math.min(restrictedDrafts, Math.max(0, minimum - restrictedPublished)) +
      Math.min(nonVegDrafts, Math.max(0, nonVegTarget - nonVegPublished));
    const target = minimum + nonVegTarget;

    mealTypes[mealType] = {
      published,
      eligibleDrafts,
      target,
      missing: Math.max(0, target - published - eligibleDrafts),
      publishedRestrictedDay: restrictedPublished,
      draftRestrictedDay: restrictedDrafts,
      publishedNonVeg: nonVegPublished,
      draftNonVeg: nonVegDrafts,
      restrictedDayTarget: minimum,
      nonVegTarget,
    };
  }

  return {
    dietType: input.dietType,
    sufficient: REQUIRED_MEAL_TYPES.every(
      (mealType) => mealTypes[mealType].published >= mealTypes[mealType].target,
    ),
    draftsWouldSatisfy: REQUIRED_MEAL_TYPES.every(
      (mealType) => mealTypes[mealType].missing === 0,
    ),
    mealTypes,
  };
}

export async function getOrganizationRecipeCoverage(input: {
  organizationId: string;
  dietType: CanonicalDietType;
  minimumPerMealType?: number;
}): Promise<RecipeCoverageResponse> {
  const recipes = await listReplacementRecipes({
    organizationId: input.organizationId,
    includeDrafts: true,
  });
  return calculateRecipeCoverage({
    recipes,
    dietType: input.dietType,
    minimumPerMealType: input.minimumPerMealType,
  });
}

export function coverageGenerationDeficits(
  coverage: RecipeCoverageResponse,
): Array<{
  mealType: CanonicalMealType;
  vegetarianCompatible: number;
  nonVeg: number;
}> {
  return REQUIRED_MEAL_TYPES.map((mealType) => {
    const item = coverage.mealTypes[mealType];
    return {
      mealType,
      vegetarianCompatible: Math.max(
        0,
        item.restrictedDayTarget -
          item.publishedRestrictedDay -
          item.draftRestrictedDay,
      ),
      nonVeg: Math.max(
        0,
        item.nonVegTarget - item.publishedNonVeg - item.draftNonVeg,
      ),
    };
  }).filter((item) => item.vegetarianCompatible > 0 || item.nonVeg > 0);
}
