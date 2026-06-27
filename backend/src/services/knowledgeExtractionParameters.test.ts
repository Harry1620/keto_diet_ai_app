import { describe, expect, it } from 'vitest';
import {
  buildMealPlanningKnowledgeSchema,
  MEAL_PLANNING_EXTRACTION_PROFILE,
} from './knowledgeExtractionParameters';

describe('meal-planning extraction profile', () => {
  it('uses every configured recipe field in the generated JSON schema', () => {
    const schema = buildMealPlanningKnowledgeSchema() as {
      properties: {
        recipes: {
          items: {
            required: string[];
            properties: Record<string, unknown>;
          };
        };
      };
    };
    const recipeSchema = schema.properties.recipes.items;

    expect(recipeSchema.required).toEqual(
      MEAL_PLANNING_EXTRACTION_PROFILE.recipeFields,
    );
    for (const field of MEAL_PLANNING_EXTRACTION_PROFILE.recipeFields) {
      expect(recipeSchema.properties[field]).toBeDefined();
    }
  });
});
