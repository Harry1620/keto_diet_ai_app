import { describe, expect, it } from 'vitest';
import type { KetoRecipe } from '../types/ketoPlanning';
import {
  generateDeterministicKetoPlan,
  isRecipeAllowedForDiet,
} from './mealPlanGenerator';
import { listValidatedVaultRecipes } from './recipeRepository';

describe('meal plan generation', () => {
  it('enforces vegan, vegetarian and non-veg day restrictions', () => {
    const eggRecipe = {
      ketoSafe: true,
      vegan: false,
      vegetarian: false,
      nonVeg: true,
      containsDairy: false,
      containsEggs: true,
      containsMeat: false,
      containsSeafood: false,
    } as KetoRecipe;

    expect(
      isRecipeAllowedForDiet(eggRecipe, 'keto_vegan', 'monday', []),
    ).toBe(false);
    expect(
      isRecipeAllowedForDiet(eggRecipe, 'keto_vegetarian', 'monday', []),
    ).toBe(false);
    expect(
      isRecipeAllowedForDiet(
        eggRecipe,
        'keto_non_vegetarian',
        'monday',
        ['friday'],
      ),
    ).toBe(false);
    expect(
      isRecipeAllowedForDiet(
        eggRecipe,
        'keto_non_vegetarian',
        'friday',
        ['friday'],
      ),
    ).toBe(true);
  });

  it('generates a compliant seven-day plan from 1,000 indexed recipes under five seconds', async () => {
    const baseRecipes = await listValidatedVaultRecipes();
    const recipes = Array.from({ length: 1000 }, (_value, index) => {
      const source = baseRecipes[index % baseRecipes.length];
      return {
        ...source,
        id: `${source.id}-${index}`,
        title: `${source.title} ${index}`,
      };
    });
    const startedAt = performance.now();
    const result = await generateDeterministicKetoPlan(
      {
        profile: {
          age: 35,
          gender: 'female',
          heightCm: 165,
          weightKg: 70,
        },
        goal: 'weight_loss',
        dietType: 'keto_vegetarian',
        nonVegDays: [],
        markers: {
          vitamin_d: 18,
          vitamin_b12: 220,
          hba1c: 5.9,
          fasting_glucose: 108,
          hdl: 52,
          ldl: 110,
          triglycerides: 120,
          hemoglobin: 13,
          ferritin: 45,
          crp: 1.2,
        },
      },
      recipes,
    );
    const elapsedMs = performance.now() - startedAt;

    expect(result.plan).toHaveLength(7);
    expect(Object.keys(result.plan[0].meals)).toHaveLength(4);
    expect(result.validation.keto_compliant).toBe(true);
    expect(elapsedMs).toBeLessThan(5000);
  });

  it.each([
    ['keto_vegetarian', []],
    ['keto_vegan', []],
    ['keto_non_vegetarian', ['tuesday', 'thursday', 'saturday']],
  ] as const)('generates a bundled %s plan', async (dietType, nonVegDays) => {
    const result = await generateDeterministicKetoPlan({
      profile: {
        age: 35,
        gender: 'female',
        heightCm: 165,
        weightKg: 70,
      },
      goal: 'maintenance',
      dietType,
      nonVegDays: [...nonVegDays],
      markers: {
        vitamin_d: 30,
        vitamin_b12: 400,
        hba1c: 5.4,
        fasting_glucose: 90,
        hdl: 55,
        ldl: 100,
        triglycerides: 100,
        hemoglobin: 13,
        ferritin: 50,
        crp: 1,
      },
    });

    expect(result.plan).toHaveLength(7);
    expect(result.validation.keto_compliant).toBe(true);
  });
});
