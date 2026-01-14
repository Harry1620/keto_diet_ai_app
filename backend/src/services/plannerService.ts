/**
 * ==============================================================================
 * MEAL PLANNER SERVICE - CORE BUSINESS LOGIC
 * ==============================================================================
 * 
 * This service orchestrates meal plan generation.
 * It coordinates between:
 * - Recipe Service (static recipes)
 * - AI Service (future AI-powered generation)
 * - PDF Service (report parsing)
 * 
 * ==============================================================================
 */

import { DayMeal, DayPreferences, FoodPreference, LabResults } from '../types';
import { getRandomMeal, DietType } from './recipeService';
import { analyzeBloodReport } from './aiService';

// ============================================
// MEAL PLAN GENERATION
// ============================================

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'] as const;

/**
 * Generate a 7-day meal plan based on user preferences.
 * 
 * @param foodPref - Overall food preference (veg/non-veg)
 * @param dayPreferences - Per-day overrides
 * @param _labResults - Lab results for personalization (FUTURE)
 * @returns Array of daily meals
 */
export function generateMealPlan(
  foodPref: FoodPreference,
  dayPreferences: DayPreferences,
  _labResults?: LabResults // Underscore = unused for now, will be used by AI
): DayMeal[] {
  const plan: DayMeal[] = [];

  DAYS.forEach((day, index) => {
    // Determine diet type for this day
    const dayPref = dayPreferences[day];
    let dietType: DietType;

    if (foodPref === 'Mostly vegetarian') {
      dietType = 'VEG';
    } else if (dayPref === 'nonveg') {
      dietType = 'NON_VEG';
    } else {
      dietType = 'VEG';
    }

    // ─────────────────────────────────────────────────────────
    // FUTURE AI INTEGRATION POINT:
    // ─────────────────────────────────────────────────────────
    // 
    // When AI is enabled, replace getRandomMeal() calls with:
    //
    // const breakfast = await generateAIMeal('breakfast', dietType, labResults);
    // const lunch = await generateAIMeal('lunch', dietType, labResults);
    // const dinner = await generateAIMeal('dinner', dietType, labResults);
    //
    // The AI will consider:
    // - Vitamin deficiencies (add foods rich in missing vitamins)
    // - User's goal (weight loss = lower calories)
    // - Variety (no repetition from previous days)
    // ─────────────────────────────────────────────────────────

    plan.push({
      day: `Day ${index + 1}`,
      breakfast: getRandomMeal(dietType, 'BREAKFAST'),
      lunch: getRandomMeal(dietType, 'LUNCH'),
      dinner: getRandomMeal(dietType, 'DINNER'),
    });
  });

  return plan;
}

/**
 * Analyze blood report and generate health summary.
 * 
 * Currently uses rule-based analysis.
 * FUTURE: Will use AI for personalized insights.
 */
export async function analyzeAndSummarize(labResults: LabResults): Promise<string[]> {
  return analyzeBloodReport(labResults);
}
