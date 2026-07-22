import { describe, expect, it } from 'vitest';
import type { CanonicalMealType, KetoRecipe } from '../types/ketoPlanning';
import { calculateRecipeCoverage } from './recipeCoverageService';

const mealTypes: CanonicalMealType[] = ['breakfast', 'lunch', 'snack', 'dinner'];

function recipe(input: {
  id: string;
  mealType: CanonicalMealType;
  status?: 'published' | 'draft';
  nonVeg?: boolean;
}): KetoRecipe {
  const nonVeg = input.nonVeg ?? false;
  return {
    id: input.id,
    organizationId: 'org-1',
    sourcePath: `Recipes/${input.mealType}/${input.id}.md`,
    title: input.id,
    mealType: input.mealType,
    diet: nonVeg ? ['keto_non_vegetarian'] : ['keto_vegetarian', 'keto_vegan'],
    supports: [],
    conditions: [],
    protein: 20,
    fat: 30,
    netCarbs: 6,
    calories: 380,
    fiber: 5,
    vegetarian: !nonVeg,
    vegan: !nonVeg,
    nonVeg,
    containsDairy: false,
    containsEggs: false,
    containsMeat: nonVeg,
    containsSeafood: false,
    ketoSafe: true,
    origin: input.status === 'draft' ? 'ai_generated' : 'vault',
    publicationStatus: input.status ?? 'published',
    foods: [],
    ingredients: [{ item: nonVeg ? 'chicken' : 'tofu', quantity: '100 g' }],
    instructions: ['Cook.'],
    portionText: '1 serving',
  };
}

describe('recipe coverage', () => {
  it('requires four published recipes for every vegetarian meal type', () => {
    const recipes = mealTypes.flatMap((mealType) =>
      Array.from({ length: 4 }, (_, index) => recipe({ id: `${mealType}-${index}`, mealType })),
    );
    const coverage = calculateRecipeCoverage({ recipes, dietType: 'keto_vegetarian' });
    expect(coverage.sufficient).toBe(true);
    expect(coverage.mealTypes.breakfast).toMatchObject({ published: 4, target: 4, missing: 0 });
  });

  it('counts drafts separately and prevents unnecessary generation', () => {
    const recipes = mealTypes.flatMap((mealType) => [
      ...Array.from({ length: 3 }, (_, index) => recipe({ id: `${mealType}-p-${index}`, mealType })),
      recipe({ id: `${mealType}-draft`, mealType, status: 'draft' }),
    ]);
    const coverage = calculateRecipeCoverage({ recipes, dietType: 'keto_vegan' });
    expect(coverage.sufficient).toBe(false);
    expect(coverage.draftsWouldSatisfy).toBe(true);
    expect(coverage.mealTypes.lunch).toMatchObject({ published: 3, eligibleDrafts: 1, missing: 0 });
  });

  it('requires restricted-day vegetarian and allowed-day non-veg coverage', () => {
    const recipes = mealTypes.flatMap((mealType) => [
      ...Array.from({ length: 4 }, (_, index) => recipe({ id: `${mealType}-v-${index}`, mealType })),
      ...Array.from({ length: 2 }, (_, index) => recipe({ id: `${mealType}-n-${index}`, mealType, nonVeg: true })),
    ]);
    const coverage = calculateRecipeCoverage({ recipes, dietType: 'keto_non_vegetarian' });
    expect(coverage.sufficient).toBe(true);
    expect(coverage.mealTypes.dinner).toMatchObject({ published: 6, target: 6, nonVegTarget: 2 });
  });
});
