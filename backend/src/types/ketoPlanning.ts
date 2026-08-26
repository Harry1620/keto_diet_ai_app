export type CanonicalGoal = 'weight_loss' | 'weight_gain' | 'maintenance';

export type CanonicalDietType =
  | 'keto_vegetarian'
  | 'keto_vegan'
  | 'keto_non_vegetarian';

export type Weekday =
  | 'monday'
  | 'tuesday'
  | 'wednesday'
  | 'thursday'
  | 'friday'
  | 'saturday'
  | 'sunday';

export type CanonicalGender = 'male' | 'female' | 'other';

export interface KetoUserProfile {
  age: number;
  gender: CanonicalGender;
  heightCm: number;
  weightKg: number;
}

export interface CanonicalBloodMarkers {
  vitamin_d: number | null;
  vitamin_b12: number | null;
  hba1c: number | null;
  fasting_glucose: number | null;
  hdl: number | null;
  ldl: number | null;
  triglycerides: number | null;
  hemoglobin: number | null;
  ferritin: number | null;
  crp: number | null;
}

export type KetoCondition =
  | 'vitamin_d_low'
  | 'vitamin_b12_low'
  | 'prediabetes'
  | 'diabetes_range'
  | 'hdl_low'
  | 'ldl_high'
  | 'triglycerides_high'
  | 'hemoglobin_low'
  | 'ferritin_low'
  | 'crp_high';

export type CanonicalMealType = 'breakfast' | 'lunch' | 'snack' | 'dinner';
export type PlanVariant = 'vault' | 'ai';
export type RecipeOrigin = 'vault' | 'ai_generated';
export type RecipePublicationStatus =
  | 'draft'
  | 'published'
  | 'quarantined'
  | 'archived';

export interface KetoRecipe {
  id: string;
  sourcePath: string;
  title: string;
  mealType: CanonicalMealType;
  diet: string[];
  supports: string[];
  conditions: string[];
  protein: number;
  fat: number;
  netCarbs: number;
  calories: number;
  fiber: number | null;
  vegetarian: boolean;
  vegan: boolean;
  nonVeg: boolean;
  containsDairy: boolean;
  containsEggs: boolean;
  containsMeat: boolean;
  containsSeafood: boolean;
  ketoSafe: boolean;
  foods?: string[];
  ingredients?: Array<{ item: string; quantity: string }>;
  instructions?: string[];
  portionText?: string | null;
}

export interface KetoMealPlanInput {
  profile: KetoUserProfile;
  goal: CanonicalGoal;
  dietType: CanonicalDietType;
  nonVegDays: Weekday[];
  markers: CanonicalBloodMarkers;
}

export interface NutritionTargets {
  calories: number;
  proteinGrams: number;
  netCarbsRange: [number, number];
  fatGrams: number;
}

export interface PlannedKetoMeal {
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
  recipeOrigin?: RecipeOrigin;
  publicationStatus?: RecipePublicationStatus;
  supports: string[];
  conditions: string[];
  foods?: string[];
  ingredients?: Array<{ item: string; quantity: string }>;
  instructions?: string[];
  portionText?: string | null;
}

export interface PlannedKetoDay {
  day: Weekday;
  meals: Record<CanonicalMealType, PlannedKetoMeal>;
  totals: {
    protein: number;
    fat: number;
    netCarbs: number;
    calories: number;
  };
}

export interface KetoPlanValidation {
  keto_compliant: boolean;
  daily_net_carbs_range_g: [number, number];
  errors: string[];
  warnings: string[];
}

export interface GeneratedKetoPlan {
  conditions: KetoCondition[];
  targets: NutritionTargets;
  plan: PlannedKetoDay[];
  validation: KetoPlanValidation;
}
