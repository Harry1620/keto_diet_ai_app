export type DietType =
  | 'keto_vegetarian'
  | 'keto_vegan'
  | 'keto_non_vegetarian';
export type Goal = 'weight_loss' | 'weight_gain' | 'maintenance';
export type Weekday =
  | 'monday'
  | 'tuesday'
  | 'wednesday'
  | 'thursday'
  | 'friday'
  | 'saturday'
  | 'sunday';
export type MealType = 'breakfast' | 'lunch' | 'snack' | 'dinner';

export interface PlanMeal {
  recipeId: string;
  sourcePath: string;
  title: string;
  vegetarian: boolean;
  vegan: boolean;
  nonVeg: boolean;
  containsDairy: boolean;
  containsEggs: boolean;
  containsMeat: boolean;
  containsSeafood: boolean;
  protein: number;
  fat: number;
  netCarbs: number;
  calories: number;
  portionMultiplier?: number;
  recipeOrigin?: 'vault' | 'ai_generated';
  publicationStatus?: 'draft' | 'published' | 'quarantined' | 'archived';
  supports: string[];
  conditions: string[];
  foods?: string[];
  ingredients?: Array<{ item: string; quantity: string }>;
  instructions?: string[];
  portionText?: string | null;
}

export interface PlanDay {
  day: Weekday;
  meals: Record<MealType, PlanMeal>;
  totals: {
    protein: number;
    fat: number;
    netCarbs: number;
    calories: number;
  };
}

export interface StoredPlan {
  id?: string;
  generated_plan_id?: string;
  marker_result_id: string | null;
  profile: { age: number; gender: string; heightCm: number; weightKg: number };
  goal: Goal;
  diet_type: DietType;
  non_veg_days: Weekday[];
  targets: {
    calories: number;
    proteinGrams: number;
    netCarbsRange: [number, number];
    fatGrams: number;
  };
  conditions: string[];
  plan: PlanDay[];
  validation: {
    keto_compliant: boolean;
    daily_net_carbs_range_g: [number, number];
    errors: string[];
    warnings: string[];
  };
  status: 'generating' | 'draft' | 'released' | 'superseded';
  version: number;
  recommendations: string;
  recommended_foods: string[];
  foods_to_avoid: string[];
  override_reason: string | null;
  released_at: string | null;
  created_at: string;
  generation_group_id: string;
  plan_variant: 'vault' | 'ai';
  generation_status: 'generating' | 'ready' | 'failed';
  generation_metadata: {
    coverage_warnings?: string[];
    rationale?: string[];
    draft_recipe_ids?: string[];
    fallbackReason?: string;
  };
  selected_for_release: boolean;
}

export interface AnalyzePlanResponse {
  generationGroupId: string;
  generated_plan_id: string;
  markers: Record<string, number | null>;
  conditions: string[];
  vaultPlan: {
    status: 'ready' | 'failed';
    planId: string | null;
    coverageWarnings: string[];
  };
  aiPlan: {
    status: 'ready' | 'failed';
    planId: string | null;
    draftRecipeIds: string[];
    error?: string;
  };
}

export interface ReplacementRecipe {
  id: string;
  sourcePath: string;
  title: string;
  mealType: MealType;
  supports: string[];
  conditions: string[];
  protein: number;
  fat: number;
  netCarbs: number;
  calories: number;
  vegetarian: boolean;
  vegan: boolean;
  nonVeg: boolean;
  containsDairy: boolean;
  containsEggs: boolean;
  containsMeat: boolean;
  containsSeafood: boolean;
  foods?: string[];
  ingredients?: Array<{ item: string; quantity: string }>;
  instructions?: string[];
  portionText?: string | null;
  origin?: 'vault' | 'ai_generated';
  publicationStatus?: 'draft' | 'published' | 'quarantined' | 'archived';
}

export interface ReplacementRecipePage {
  items: ReplacementRecipe[];
  nextCursor: string | null;
}
