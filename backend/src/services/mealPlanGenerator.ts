import {
  CanonicalDietType,
  CanonicalGoal,
  CanonicalMealType,
  GeneratedKetoPlan,
  KetoCondition,
  KetoMealPlanInput,
  KetoRecipe,
  NutritionTargets,
  PlannedKetoDay,
  PlannedKetoMeal,
  Weekday,
} from '../types/ketoPlanning';
import { detectKetoConditions } from './deficiencyService';
import { validateGeneratedKetoPlan } from './ketoValidationService';
import { listValidatedRecipes } from './recipeRepository';

const DAYS: Weekday[] = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
];

const MEAL_TYPES: CanonicalMealType[] = [
  'breakfast',
  'lunch',
  'snack',
  'dinner',
];

const CONDITION_SUPPORT_MAP: Record<KetoCondition, string[]> = {
  vitamin_d_low: ['vitamin_d'],
  vitamin_b12_low: ['vitamin_b12'],
  prediabetes: ['prediabetes'],
  diabetes_range: ['prediabetes'],
  hdl_low: ['maintenance'],
  ldl_high: ['weight_loss'],
  triglycerides_high: ['weight_loss', 'prediabetes'],
  hemoglobin_low: ['ferritin'],
  ferritin_low: ['ferritin'],
  crp_high: ['maintenance'],
};

const GOAL_SUPPORT_MAP: Record<CanonicalGoal, string> = {
  weight_loss: 'weight_loss',
  weight_gain: 'weight_gain',
  maintenance: 'maintenance',
};

function calculateTargets(input: KetoMealPlanInput): NutritionTargets {
  const genderOffset = input.profile.gender === 'male' ? 5 : -161;
  const bmr =
    10 * input.profile.weightKg +
    6.25 * input.profile.heightCm -
    5 * input.profile.age +
    genderOffset;
  const maintenanceCalories = Math.round(bmr * 1.2);
  const adjustedCalories =
    input.goal === 'weight_loss'
      ? maintenanceCalories - 500
      : input.goal === 'weight_gain'
        ? maintenanceCalories + 300
        : maintenanceCalories;
  const calories = Math.min(4000, Math.max(1200, adjustedCalories));
  const hasGlucoseConcern =
    input.markers.hba1c !== null && input.markers.hba1c >= 5.7 ||
    input.markers.fasting_glucose !== null &&
      input.markers.fasting_glucose >= 100;
  const netCarbsRange: [number, number] = hasGlucoseConcern ? [20, 30] : [20, 50];
  const proteinPerKg =
    input.goal === 'weight_gain' ? 1.6 : input.goal === 'weight_loss' ? 1.3 : 1.4;
  const proteinGrams = Math.round(input.profile.weightKg * proteinPerKg);
  const carbCalories = netCarbsRange[1] * 4;
  const proteinCalories = proteinGrams * 4;
  const fatGrams = Math.max(
    60,
    Math.round((calories - carbCalories - proteinCalories) / 9),
  );

  return {
    calories,
    proteinGrams,
    netCarbsRange,
    fatGrams,
  };
}

export function isRecipeAllowedForDiet(
  recipe: KetoRecipe,
  dietType: CanonicalDietType,
  day: Weekday,
  nonVegDays: Weekday[],
): boolean {
  if (!recipe.ketoSafe) return false;

  if (dietType === 'keto_vegan') {
    return (
      recipe.vegan &&
      !recipe.containsDairy &&
      !recipe.containsEggs &&
      !recipe.containsMeat &&
      !recipe.containsSeafood
    );
  }

  if (dietType === 'keto_vegetarian') {
    return (
      recipe.vegetarian &&
      !recipe.nonVeg &&
      !recipe.containsEggs &&
      !recipe.containsMeat &&
      !recipe.containsSeafood
    );
  }

  if (nonVegDays.includes(day)) {
    return true;
  }

  return (
    recipe.vegetarian &&
    !recipe.nonVeg &&
    !recipe.containsEggs &&
    !recipe.containsMeat &&
    !recipe.containsSeafood
  );
}

function scoreRecipe(
  recipe: KetoRecipe,
  conditions: KetoCondition[],
  goal: CanonicalGoal,
  recipeUseCount: number,
): number {
  let score = 0;
  const desiredSupports = new Set([
    GOAL_SUPPORT_MAP[goal],
    ...conditions.flatMap((condition) => CONDITION_SUPPORT_MAP[condition]),
  ]);

  for (const support of recipe.supports) {
    if (desiredSupports.has(support)) score += 5;
  }

  for (const condition of recipe.conditions) {
    if (conditions.includes(condition as KetoCondition)) score += 6;
  }

  score += Math.max(0, 12 - recipe.netCarbs);
  score += Math.min(recipe.protein / 5, 8);
  score -= recipeUseCount * 10;
  return score;
}

function toPlannedMeal(recipe: KetoRecipe): PlannedKetoMeal {
  return {
    recipeId: recipe.id,
    sourcePath: recipe.sourcePath,
    title: recipe.title,
    vegetarian: recipe.vegetarian,
    vegan: recipe.vegan,
    nonVeg: recipe.nonVeg,
    containsDairy: recipe.containsDairy,
    containsEggs: recipe.containsEggs,
    containsMeat: recipe.containsMeat,
    containsSeafood: recipe.containsSeafood,
    protein: recipe.protein,
    fat: recipe.fat,
    netCarbs: recipe.netCarbs,
    calories: recipe.calories,
    portionMultiplier: 1,
    recipeOrigin: 'vault',
    publicationStatus: 'published',
    supports: recipe.supports,
    conditions: recipe.conditions,
    foods: recipe.foods ?? [],
    ingredients: recipe.ingredients ?? [],
    instructions: recipe.instructions ?? [],
    portionText: recipe.portionText ?? null,
  };
}

function chooseRecipe(input: {
  recipes: KetoRecipe[];
  mealType: CanonicalMealType;
  day: Weekday;
  dietType: CanonicalDietType;
  nonVegDays: Weekday[];
  conditions: KetoCondition[];
  goal: CanonicalGoal;
  useCounts: Map<string, number>;
  currentDayNetCarbs: number;
  dailyNetCarbLimit: number;
  maxRecipeRepeats: number;
}): KetoRecipe {
  const candidates = input.recipes
    .filter((recipe) => recipe.mealType === input.mealType)
    .filter((recipe) =>
      isRecipeAllowedForDiet(
        recipe,
        input.dietType,
        input.day,
        input.nonVegDays,
      ),
    );

  let usableCandidates = candidates;

  const repeatSafeCandidates = usableCandidates.filter(
    (recipe) => (input.useCounts.get(recipe.id) ?? 0) < input.maxRecipeRepeats,
  );
  if (repeatSafeCandidates.length > 0) {
    usableCandidates = repeatSafeCandidates;
  }

  const carbSafeCandidates = usableCandidates.filter(
    (recipe) =>
      input.currentDayNetCarbs + recipe.netCarbs <= input.dailyNetCarbLimit,
  );
  if (carbSafeCandidates.length > 0) {
    usableCandidates = carbSafeCandidates;
  }

  if (usableCandidates.length === 0) {
    throw new Error(`No validated recipes available for ${input.mealType}.`);
  }

  return [...usableCandidates].sort((a, b) => {
    const scoreDelta =
      scoreRecipe(
        b,
        input.conditions,
        input.goal,
        input.useCounts.get(b.id) ?? 0,
      ) -
      scoreRecipe(
        a,
        input.conditions,
        input.goal,
        input.useCounts.get(a.id) ?? 0,
      );

    if (scoreDelta !== 0) return scoreDelta;
    return a.title.localeCompare(b.title);
  })[0];
}

export async function generateDeterministicKetoPlan(
  input: KetoMealPlanInput,
  recipePool?: KetoRecipe[],
): Promise<GeneratedKetoPlan> {
  const recipes =
    recipePool ?? (await listValidatedRecipes());
  const conditions = detectKetoConditions(input.markers, input.profile);
  const targets = calculateTargets(input);
  const useCounts = new Map<string, number>();
  const plan: PlannedKetoDay[] = [];
  const maxRecipeRepeats = 2;

  for (const day of DAYS) {
    const plannedMeals = {} as Record<CanonicalMealType, PlannedKetoMeal>;
    let currentDayNetCarbs = 0;

    for (const mealType of MEAL_TYPES) {
      const recipe = chooseRecipe({
        recipes,
        mealType,
        day,
        dietType: input.dietType,
        nonVegDays: input.nonVegDays,
        conditions,
        goal: input.goal,
        useCounts,
        currentDayNetCarbs,
        dailyNetCarbLimit: targets.netCarbsRange[1],
        maxRecipeRepeats,
      });
      useCounts.set(recipe.id, (useCounts.get(recipe.id) ?? 0) + 1);
      currentDayNetCarbs += recipe.netCarbs;
      plannedMeals[mealType] = toPlannedMeal(recipe);
    }

    const meals = Object.values(plannedMeals);
    plan.push({
      day,
      meals: plannedMeals,
      totals: {
        protein: Math.round(meals.reduce((total, meal) => total + meal.protein, 0)),
        fat: Math.round(meals.reduce((total, meal) => total + meal.fat, 0)),
        netCarbs: Math.round(
          meals.reduce((total, meal) => total + meal.netCarbs, 0),
        ),
        calories: Math.round(
          meals.reduce((total, meal) => total + meal.calories, 0),
        ),
      },
    });
  }

  return {
    conditions,
    targets,
    plan,
    validation: validateGeneratedKetoPlan({
      plan,
      dietType: input.dietType,
      nonVegDays: input.nonVegDays,
      netCarbsRange: targets.netCarbsRange,
      maxRecipeRepeats,
    }),
  };
}
