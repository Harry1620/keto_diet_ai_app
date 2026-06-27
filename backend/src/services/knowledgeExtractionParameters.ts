export const MEAL_PLANNING_EXTRACTION_PROFILE = {
  version: 'meal_planning_v1',
  requiredDocumentFields: [
    'type',
    'title',
    'summary',
    'topics',
    'supports',
    'confidence',
    'recipes',
  ],
  recipeFields: [
    'title',
    'meal_type',
    'diet',
    'supports',
    'conditions',
    'foods',
    'protein',
    'fat',
    'net_carbs',
    'calories',
    'vegetarian',
    'vegan',
    'non_veg',
    'contains_dairy',
    'contains_eggs',
    'contains_meat',
    'contains_seafood',
    'keto_safe',
    'servings',
    'ingredients',
    'instructions',
    'confidence',
  ],
  mealTypes: ['breakfast', 'lunch', 'snack', 'dinner'],
  documentTypes: [
    'recipe',
    'clinical_note',
    'research',
    'blog',
    'youtube_summary',
  ],
  confidenceThresholds: {
    autoPublishNote: 0.85,
    autoPublishRecipe: 0.85,
  },
  maxNetCarbsPerMeal: 12,
} as const;

export type MealPlanningExtractionProfile =
  typeof MEAL_PLANNING_EXTRACTION_PROFILE;

type JsonSchema = Record<string, unknown>;

const STRING_ARRAY_SCHEMA = {
  type: 'array',
  items: { type: 'string' },
} as const;

const RECIPE_FIELD_SCHEMAS: Record<
  (typeof MEAL_PLANNING_EXTRACTION_PROFILE.recipeFields)[number],
  JsonSchema
> = {
  title: { type: 'string' },
  meal_type: {
    type: 'string',
    enum: MEAL_PLANNING_EXTRACTION_PROFILE.mealTypes,
  },
  diet: STRING_ARRAY_SCHEMA,
  supports: STRING_ARRAY_SCHEMA,
  conditions: STRING_ARRAY_SCHEMA,
  foods: STRING_ARRAY_SCHEMA,
  protein: { type: 'number' },
  fat: { type: 'number' },
  net_carbs: { type: 'number' },
  calories: { type: 'number' },
  vegetarian: { type: 'boolean' },
  vegan: { type: 'boolean' },
  non_veg: { type: 'boolean' },
  contains_dairy: { type: 'boolean' },
  contains_eggs: { type: 'boolean' },
  contains_meat: { type: 'boolean' },
  contains_seafood: { type: 'boolean' },
  keto_safe: { type: 'boolean' },
  servings: { type: 'number' },
  ingredients: {
    type: 'array',
    items: {
      type: 'object',
      additionalProperties: false,
      required: ['item', 'quantity'],
      properties: {
        item: { type: 'string' },
        quantity: { type: 'string' },
      },
    },
  },
  instructions: STRING_ARRAY_SCHEMA,
  confidence: { type: 'number', minimum: 0, maximum: 1 },
};

export function buildMealPlanningKnowledgeSchema(): JsonSchema {
  return {
    type: 'object',
    additionalProperties: false,
    required: MEAL_PLANNING_EXTRACTION_PROFILE.requiredDocumentFields,
    properties: {
      type: {
        type: 'string',
        enum: MEAL_PLANNING_EXTRACTION_PROFILE.documentTypes,
      },
      title: { type: 'string' },
      summary: { type: 'string' },
      topics: STRING_ARRAY_SCHEMA,
      supports: STRING_ARRAY_SCHEMA,
      confidence: { type: 'number', minimum: 0, maximum: 1 },
      recipes: {
        type: 'array',
        items: {
          type: 'object',
          additionalProperties: false,
          required: MEAL_PLANNING_EXTRACTION_PROFILE.recipeFields,
          properties: Object.fromEntries(
            MEAL_PLANNING_EXTRACTION_PROFILE.recipeFields.map((field) => [
              field,
              RECIPE_FIELD_SCHEMAS[field],
            ]),
          ),
        },
      },
    },
  };
}

export function getMissingExtractionFields(
  source: Record<string, unknown>,
  requiredFields: readonly string[],
): string[] {
  return requiredFields.filter((field) => {
    const value = source[field];
    return value === undefined || value === null || value === '';
  });
}
