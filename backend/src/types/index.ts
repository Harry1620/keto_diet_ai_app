/**
 * ==============================================================================
 * SHARED TYPES
 * ==============================================================================
 * 
 * These types are shared between frontend and backend.
 * In the future, this file can be extracted into a shared npm package
 * for use in React Native as well.
 * 
 * ==============================================================================
 */

// ============================================
// LAB RESULTS (from blood report PDF)
// ============================================

export interface LabResults {
  /** Vitamin D level (ng/mL). Normal: 30-100 */
  vitaminD: number | null;
  
  /** Vitamin B12 level (pg/mL). Normal: 300-900 */
  vitaminB12: number | null;

  /** Blood Glucose (mg/dL). Normal: 70-100 */
  glucose: number | null;

  /** Total Cholesterol (mg/dL). Normal: <200 */
  cholesterol: number | null;

  /** Albumin/Protein (g/dL). Normal: 3.5-5.5 */
  protein: number | null;
  
  /** 
   * FUTURE: Add more markers here
   * - hemoglobin: number | null;
   * - iron: number | null;
   */
}

// ============================================
// MEAL PLAN
// ============================================

export interface MealInfo {
  name: string;
  protein: number;
  carbs: number;
  fat: number;
}

export interface DayMeal {
  day: string;
  breakfast: MealInfo;
  lunch: MealInfo;
  dinner: MealInfo;
}

export interface MealPlan {
  summary: string[];
  plan: DayMeal[];
}

// ============================================
// USER PREFERENCES
// ============================================

export type Goal = 'Lose weight' | 'Gain weight' | 'Maintain weight';
export type FoodPreference = 'Mostly vegetarian' | 'Includes eggs / meat';
export type DayPreference = 'veg' | 'nonveg';

export interface DayPreferences {
  monday?: DayPreference;
  tuesday?: DayPreference;
  wednesday?: DayPreference;
  thursday?: DayPreference;
  friday?: DayPreference;
  saturday?: DayPreference;
  sunday?: DayPreference;
}

export interface AnalyzeRequest {
  goal: Goal;
  foodPref: FoodPreference;
  dayPreferences: DayPreferences;
}

// ============================================
// AI SERVICE TYPES (Future)
// ============================================

/**
 * FUTURE: These types will be used when AI is integrated
 */
export interface AIAnalysisResult {
  /** AI-generated health insights */
  insights: string[];
  
  /** Confidence score (0-1) */
  confidence: number;
  
  /** Recommended focus areas */
  recommendations: string[];
}

export interface AIGeneratedMeal {
  name: string;
  calories: number;
  macros: {
    protein: number;
    carbs: number;
    fat: number;
  };
  ingredients: string[];
  instructions: string[];
}
