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
  title: string;
  protein: number;
  fat: number;
  netCarbs: number;
  calories: number;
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

export interface GeneratedPlan {
  conditions: string[];
  targets: {
    calories: number;
    proteinGrams: number;
    netCarbsRange: [number, number];
    fatGrams: number;
  };
  plan: PlanDay[];
  validation: {
    keto_compliant: boolean;
    daily_net_carbs_range_g: [number, number];
    errors: string[];
    warnings: string[];
  };
}

export interface AnalyzePlanResponse {
  markers: Record<string, number | null>;
  report_hash: string;
  coverage_warnings: string[];
  blood_report_validation: BloodReportValidation;
  plan: GeneratedPlan;
}

export interface BloodReportValidation {
  readable: boolean;
  detectedMarkers: string[];
  confidence: number;
  unresolvedMarkers: string[];
  conflicts: Array<{ marker: string; values: number[] }>;
  requiresConfirmation: boolean;
  extractionMethod?: 'digital_pdf';
}

export interface MarkerConfirmationResponse {
  requires_confirmation: true;
  markers: Record<string, number | null>;
  blood_report_validation: BloodReportValidation;
}
