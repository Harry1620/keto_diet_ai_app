import { describe, expect, it } from 'vitest';
import type {
  CanonicalDietType,
  CanonicalMealType,
  KetoMealPlanInput,
  KetoRecipe,
  Weekday,
} from '../types/ketoPlanning';
import { analyzeRecipeCoverage } from './recipeCoverageService';

const mealTypes: CanonicalMealType[] = ['breakfast', 'lunch', 'snack', 'dinner'];

function recipe(input: {
  id: string;
  mealType: CanonicalMealType;
  vegan?: boolean;
  nonVeg?: boolean;
}): KetoRecipe {
  const nonVeg = input.nonVeg ?? false;
  const vegan = input.vegan ?? !nonVeg;
  return {
    id: input.id,
    sourcePath: `Recipes/${input.mealType}/${input.id}.md`,
    title: input.id,
    mealType: input.mealType,
    diet: [],
    supports: [],
    conditions: [],
    protein: 20,
    fat: 30,
    netCarbs: 6,
    calories: 380,
    fiber: 5,
    vegetarian: !nonVeg,
    vegan,
    nonVeg,
    containsDairy: !vegan && !nonVeg,
    containsEggs: false,
    containsMeat: nonVeg,
    containsSeafood: false,
    ketoSafe: true,
  };
}

function request(
  dietType: CanonicalDietType,
  nonVegDays: Weekday[] = [],
): KetoMealPlanInput {
  return {
    profile: { age: 35, gender: 'female', heightCm: 165, weightKg: 70 },
    goal: 'maintenance',
    dietType,
    nonVegDays,
    markers: {
      vitamin_d: null,
      vitamin_b12: null,
      hba1c: null,
      fasting_glucose: null,
      hdl: null,
      ldl: null,
      triglycerides: null,
      hemoglobin: null,
      ferritin: null,
      crp: null,
    },
  };
}

describe('standalone recipe coverage', () => {
  it('accepts complete bundled vegetarian coverage', () => {
    const recipes = mealTypes.flatMap((mealType) =>
      Array.from({ length: 4 }, (_, index) =>
        recipe({ id: `${mealType}-${index}`, mealType, vegan: false }),
      ),
    );

    expect(
      analyzeRecipeCoverage({ recipes, request: request('keto_vegetarian') }),
    ).toEqual({ warnings: [], missingMealTypes: [] });
  });

  it('reports missing meal types for the requested diet', () => {
    const recipes = mealTypes
      .filter((mealType) => mealType !== 'snack')
      .map((mealType) => recipe({ id: mealType, mealType, vegan: true }));

    const coverage = analyzeRecipeCoverage({
      recipes,
      request: request('keto_vegan'),
    });

    expect(coverage.missingMealTypes).toEqual(['snack']);
    expect(coverage.warnings).toContain(
      'snack has 0 eligible recipes; four are recommended for weekly variety.',
    );
  });

  it('allows non-vegetarian recipes only on selected days', () => {
    const nonVegRecipes = mealTypes.map((mealType) =>
      recipe({ id: `${mealType}-non-veg`, mealType, nonVeg: true }),
    );
    const mixedRecipes = [
      ...nonVegRecipes,
      ...mealTypes.map((mealType) =>
        recipe({ id: `${mealType}-vegetarian`, mealType, vegan: false }),
      ),
    ];

    expect(
      analyzeRecipeCoverage({
        recipes: mixedRecipes,
        request: request('keto_non_vegetarian', ['friday']),
      }).missingMealTypes,
    ).toEqual([]);
    expect(
      analyzeRecipeCoverage({
        recipes: nonVegRecipes,
        request: request('keto_non_vegetarian', ['friday']),
      }).missingMealTypes,
    ).toEqual(mealTypes);
  });
});
