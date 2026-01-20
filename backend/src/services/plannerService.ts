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

import { DayMeal, DayPreferences, FoodPreference, LabResults, Goal, MealInfo } from '../types';
import { getRandomMeal, DietType, Recipe } from './recipeService';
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

    let brRecipe = getRandomMeal(dietType, 'BREAKFAST');
    let luRecipe = getRandomMeal(dietType, 'LUNCH');
    let diRecipe = getRandomMeal(dietType, 'DINNER');

    // Helper to create MealInfo from Recipe with Goal adjustments
    const applyGoal = (recipe: Recipe, mealType: string): MealInfo => {
      let name = recipe.name;
      let p = recipe.protein;
      let c = recipe.carbs;
      let f = recipe.fat;

      if (goal === 'Lose weight') {
        name += ' (Portion control)';
        p = Math.round(p * 0.9);
        f = Math.round(f * 0.9);
      } else if (goal === 'Gain weight') {
        name += ' (High protein)';
        p = Math.round(p * 1.2);
        f = Math.round(f * 1.1);
      }

      return { name, protein: p, carbs: c, fat: f };
    };

    let breakfast = applyGoal(brRecipe, 'breakfast');
    let lunch = applyGoal(luRecipe, 'lunch');
    let dinner = applyGoal(diRecipe, 'dinner');

    // ─────────────────────────────────────────────────────────
    // PERSONALIZATION BASED ON LAB RESULTS
    // ─────────────────────────────────────────────────────────
    
    if (labResults && labResults.vitaminD !== null && labResults.vitaminD < 30) {
      if (index % 2 === 0) { // Every other day
        if (dietType === 'NON_VEG') {
          breakfast = { name: 'Masala Omelette with Mushrooms (High Vit D focus)', protein: 15, carbs: 3, fat: 20 };
        } else {
          breakfast = { name: 'Stir-fry Mushrooms & Paneer (D-rich plant source)', protein: 18, carbs: 5, fat: 22 };
        }
      }
    }

    if (labResults && labResults.vitaminB12 !== null && labResults.vitaminB12 < 400) {
      if (index % 3 === 0) { // Every 3rd day
        if (dietType === 'NON_VEG') {
          lunch = { name: 'Chicken Curry with Curd (B12 focus)', protein: 25, carbs: 6, fat: 30 };
        } else {
          lunch = { name: 'Paneer Makhani with Curd (B12 focus)', protein: 20, carbs: 7, fat: 32 };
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
