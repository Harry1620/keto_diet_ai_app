export type KnowledgeSourceType =
  | 'website'
  | 'article'
  | 'youtube_video'
  | 'youtube_channel'
  | 'pdf'
  | 'docx'
  | 'recipe_book';

export interface KnowledgeSource {
  id: string;
  source_type: KnowledgeSourceType;
  name: string;
  source_url: string | null;
  original_filename: string | null;
  status: 'queued' | 'processing' | 'ready' | 'partial' | 'failed';
  error_message: string | null;
  extraction_metadata: {
    documents?: number;
    publishedRecipes?: number;
    quarantinedRecipes?: number;
  };
  updated_at: string;
}

export interface KnowledgeNoteSummary {
  id: string;
  source_id: string | null;
  note_type: string | null;
  title: string | null;
  publication_status: 'draft' | 'published' | 'quarantined' | 'archived';
  extraction_confidence: number | null;
  validation_errors: string[];
  updated_at: string;
}

export interface RecipeFailure {
  id: string;
  title: string | null;
  errors: string[];
  candidate: {
    confidence?: number;
    net_carbs?: number;
  };
  created_at: string;
}

export interface AiRecipeDraft {
  id: string;
  title: string;
  meal_type: 'breakfast' | 'lunch' | 'snack' | 'dinner';
  protein: number;
  fat: number;
  net_carbs: number;
  calories: number;
  diet: string[];
  supports: string[];
  conditions: string[];
  foods: string[];
  vegetarian: boolean;
  vegan: boolean;
  non_veg: boolean;
  contains_dairy: boolean;
  contains_eggs: boolean;
  contains_meat: boolean;
  contains_seafood: boolean;
  keto_safe: boolean;
  publication_status: 'draft';
  extraction_confidence: number | null;
  ingredients: Array<{ item: string; quantity: string }>;
  instructions: string[];
}

export interface CursorPage<T> {
  items: T[];
  nextCursor: string | null;
}

export type CoverageDietType =
  | 'keto_vegetarian'
  | 'keto_vegan'
  | 'keto_non_vegetarian';

export type CoverageMealType = 'breakfast' | 'lunch' | 'snack' | 'dinner';

export interface RecipeMealCoverage {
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
  dietType: CoverageDietType;
  sufficient: boolean;
  draftsWouldSatisfy: boolean;
  mealTypes: Record<CoverageMealType, RecipeMealCoverage>;
}

export interface AiRecipeGenerationJob {
  id: string;
  status: 'queued' | 'processing' | 'completed' | 'failed';
  coverage_snapshot: RecipeCoverageResponse;
  generated_recipe_ids: string[];
  error_message: string | null;
}
