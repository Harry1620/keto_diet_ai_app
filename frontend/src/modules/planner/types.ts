/**
 * ==============================================================================
 * MEAL PLANNER TYPES
 * ==============================================================================
 * 
 * Type definitions for the Meal Planner module.
 * These types are SHARED between frontend logic and API calls.
 * 
 * IMPORTANT FOR REACT NATIVE MIGRATION:
 * These types should work in both React Web and React Native.
 * Do NOT add web-specific types here (like HTMLElement, File, etc.)
 * 
 * ==============================================================================
 */

/**
 * User's health/fitness goal
 * Used to customize meal plan generation
 */
export type HealthGoal = 'lose' | 'gain' | 'maintain';

/**
 * Display labels for health goals
 * Separated from values for i18n support later
 */
export const HEALTH_GOAL_LABELS: Record<HealthGoal, string> = {
  lose: 'Lose weight',
  gain: 'Gain weight',
  maintain: 'Maintain weight',
};

/**
 * Food preference for a specific day or overall
 */
export type FoodPreference = 'veg' | 'nonveg' | 'mixed';

/**
 * Display labels for food preferences
 */
export const FOOD_PREFERENCE_LABELS: Record<FoodPreference, string> = {
  veg: 'Vegetarian',
  nonveg: 'Non-vegetarian',
  mixed: 'Mixed',
};

/**
 * Days of the week (lowercase for API compatibility)
 */
export const DAYS_OF_WEEK = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
] as const;

export type DayOfWeek = typeof DAYS_OF_WEEK[number];

/**
 * Per-day food preference selection
 * Allows users to specify different preferences for different days
 */
export type DayPreferences = Record<DayOfWeek, FoodPreference>;

/**
 * Default day preferences (all vegetarian)
 * Use this when initializing state
 */
export function getDefaultDayPreferences(): DayPreferences {
  return DAYS_OF_WEEK.reduce((acc, day) => {
    acc[day] = 'veg';
    return acc;
  }, {} as DayPreferences);
}

/**
 * Detailed information for a single meal including macros
 */
export interface MealInfo {
  name: string;
  protein: number;
  carbs: number;
  fat: number;
}

export type MealEntry = MealInfo | string | null;

export function isMealInfo(meal: MealEntry): meal is MealInfo {
  return typeof meal === 'object' && meal !== null;
}

/**
 * A single day's meal plan
 */
export interface DayMealPlan {
  /** Display label (e.g., "Day 1", "Monday") */
  day: string;
  
  /** Breakfast meal suggestion */
  breakfast: MealEntry;
  
  /** Lunch meal suggestion */
  lunch: MealEntry;
  
  /** Dinner meal suggestion */
  dinner: MealEntry;
}

/**
 * Complete 7-day meal plan
 */
export type WeeklyMealPlan = DayMealPlan[];

export interface LabResults {
  vitaminD: number | null;
  vitaminB12: number | null;
  glucose: number | null;
  cholesterol: number | null;
  protein: number | null;
}

/**
 * Health summary from blood report analysis
 * Each item is a human-readable insight
 */
export type HealthSummary = string[];

/**
 * Response from the analyze endpoint
 */
export interface AnalyzeResponse {
  /** Health insights from blood report */
  summary: HealthSummary;
  
  /** Generated 7-day meal plan */
  plan: WeeklyMealPlan;

  /** Extracted raw lab results for graphics */
  labResults?: LabResults;
}

/**
 * Request parameters for meal plan generation
 * This is the data sent to the backend
 */
export interface MealPlanRequest {
  /** User's health goal */
  goal: string;
  
  /** Overall food preference */
  foodPref: string;
  
  /** Per-day food preferences */
  dayPreferences: DayPreferences;
}
