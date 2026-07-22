import { describe, expect, it } from 'vitest';
import type { AiDraftRecipe } from './dualPlanAiService';
import {
  analyzeRecipeCoverage,
  isValidAiDraftRecipe,
} from './dualPlanAiService';
import type { KetoMealPlanInput, KetoRecipe } from '../types/ketoPlanning';

function draft(overrides: Partial<AiDraftRecipe> = {}): AiDraftRecipe {
  return {
    id: 'draft-1',
    organizationId: 'org-1',
    sourcePath: 'Draft Recipes/draft-1.md',
    title: 'Herbed tofu bowl',
    mealType: 'lunch',
    diet: ['keto_vegan'],
    supports: ['glucose_support'],
    conditions: [],
    protein: 22,
    fat: 28,
    netCarbs: 7,
    calories: 390,
    fiber: 6,
    vegetarian: true,
    vegan: true,
    nonVeg: false,
    containsDairy: false,
    containsEggs: false,
    containsMeat: false,
    containsSeafood: false,
    ketoSafe: true,
    origin: 'ai_generated',
    publicationStatus: 'draft',
    foods: ['tofu'],
    ingredients: [{ item: 'tofu', quantity: '150 g' }],
    instructions: ['Cook and serve.'],
    portionText: '1 serving',
    confidence: 0.9,
    rationale: 'Adds a vegan lunch option.',
    ...overrides,
  };
}

describe('dual plan AI guardrails', () => {
  it('rejects unsafe or incomplete Claude recipe drafts', () => {
    expect(isValidAiDraftRecipe(draft())).toBe(true);
    expect(isValidAiDraftRecipe(draft({ netCarbs: 18 }))).toBe(false);
    expect(isValidAiDraftRecipe(draft({ calories: -10 }))).toBe(false);
    expect(isValidAiDraftRecipe(draft({ instructions: [] }))).toBe(false);
  });

  it('reports a hard coverage gap when a required meal type is absent', () => {
    const request = {
      organizationId: 'org-1',
      profile: { age: 40, gender: 'female', heightCm: 165, weightKg: 70 },
      goal: 'weight_loss',
      dietType: 'keto_vegan',
      nonVegDays: [],
      markers: {},
    } as KetoMealPlanInput;
    const recipe = draft({ publicationStatus: 'published', origin: 'vault' });
    const result = analyzeRecipeCoverage({
      recipes: [recipe as KetoRecipe],
      request,
    });
    expect(result.missingMealTypes).toEqual(
      expect.arrayContaining(['breakfast', 'snack', 'dinner']),
    );
    expect(result.missingMealTypes).not.toContain('lunch');
  });
});
