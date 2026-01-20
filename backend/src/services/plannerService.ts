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

import { DayMeal, DayPreferences, FoodPreference, LabResults, Goal } from '../types';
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
  labResults?: LabResults,
  goal?: Goal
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

    let breakfast = getRandomMeal(dietType, 'BREAKFAST');
    let lunch = getRandomMeal(dietType, 'LUNCH');
    let dinner = getRandomMeal(dietType, 'DINNER');

    // ─────────────────────────────────────────────────────────
    // PERSONALIZATION BASED ON GOAL
    // ─────────────────────────────────────────────────────────
    if (goal === 'Lose weight') {
      breakfast += ' (Portion control)';
      lunch += ' (Keto light)';
      dinner += ' (Lower carb focus)';
    } else if (goal === 'Gain weight') {
      breakfast += ' (High protein)';
      lunch += ' (Extra fats/avocado)';
      dinner += ' (Muscle-building)';
    }

    // ─────────────────────────────────────────────────────────
    // PERSONALIZATION BASED ON LAB RESULTS
    // ─────────────────────────────────────────────────────────
    
    // If Vitamin D is low, prioritize eggs (if non-veg) or fortified options
    if (labResults && labResults.vitaminD !== null && labResults.vitaminD < 30) {
      if (index % 2 === 0) { // Every other day
        if (dietType === 'NON_VEG') {
          breakfast = 'Boiled eggs with avocado (High Vit D focus)';
        } else {
          breakfast = 'Mushroom & sprout salad (D-rich plant source)';
        }
      }
    }

    // If Vitamin B12 is low, ensure dairy or meat inclusion
    if (labResults && labResults.vitaminB12 !== null && labResults.vitaminB12 < 400) {
      if (index % 3 === 0) { // Every 3rd day
        if (dietType === 'NON_VEG') {
          lunch = 'Grilled chicken with leafy greens (B12 focus)';
        } else {
          lunch = 'Paneer & curd rice (B12 focused meal)';
        }
      }
    }

    plan.push({
      day: `Day ${index + 1}`,
      breakfast,
      lunch,
      dinner,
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
