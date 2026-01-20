/**
 * ==============================================================================
 * RECIPE SERVICE - MEAL DATABASE
 * ==============================================================================
 * 
 * Static recipe database for meal generation.
 * 
 * CURRENT: Hard-coded recipes
 * FUTURE: 
 *   - Database-backed recipes
 *   - User-submitted recipes
 *   - AI-generated recipes (via aiService)
 * 
 * ==============================================================================
 */

// ============================================
// RECIPE DATABASE
// ============================================

export interface Recipe {
  name: string;
  protein: number; // in grams
  carbs: number;   // in grams
  fat: number;     // in grams
}

export const RECIPES: {
  VEG: { BREAKFAST: Recipe[]; LUNCH: Recipe[]; DINNER: Recipe[] };
  NON_VEG: { BREAKFAST: Recipe[]; LUNCH: Recipe[]; DINNER: Recipe[] };
} = {
  VEG: {
    BREAKFAST: [
      { name: 'Paneer Bhurji (Scrambled Paneer)', protein: 18, carbs: 5, fat: 22 },
      { name: 'Almond Flour Methi Thepla', protein: 12, carbs: 6, fat: 18 },
      { name: 'Cauliflower Upma (Keto)', protein: 8, carbs: 7, fat: 14 },
      { name: 'Keto Besan Chilla (using Low Carb Flour)', protein: 14, carbs: 8, fat: 12 },
      { name: 'Keto Vegetable Poha (using Seeds)', protein: 9, carbs: 8, fat: 20 },
      { name: 'Paneer Paratha (Coconut Flour)', protein: 15, carbs: 7, fat: 25 }
    ],
    LUNCH: [
      { name: 'Palak Paneer (High Fat)', protein: 20, carbs: 6, fat: 32 },
      { name: 'Bhindi Masala with Ghee', protein: 4, carbs: 9, fat: 15 },
      { name: 'Gobi Manchurian (No Cornflour/Keto)', protein: 6, carbs: 8, fat: 12 },
      { name: 'Sarson Ka Saag (Butter Loaded)', protein: 7, carbs: 8, fat: 25 },
      { name: 'Paneer Jalfrezi', protein: 22, carbs: 9, fat: 20 },
      { name: 'Baingan Bharta with Curd', protein: 5, carbs: 9, fat: 18 }
    ],
    DINNER: [
      { name: 'Paneer Tikka with Green Salad', protein: 22, carbs: 7, fat: 24 },
      { name: 'Mushroom Mastani (Keto Curry)', protein: 10, carbs: 6, fat: 20 },
      { name: 'Shahi Paneer (Keto Style)', protein: 18, carbs: 8, fat: 30 },
      { name: 'Veg Clear Soup with Paneer Cubes', protein: 15, carbs: 4, fat: 18 },
      { name: 'Kadai Paneer (Masala)', protein: 19, carbs: 7, fat: 22 }
    ]
  },
  NON_VEG: {
    BREAKFAST: [
      { name: 'Masala Omelette with Avocado', protein: 14, carbs: 4, fat: 26 },
      { name: 'Egg Bhurji with Butter', protein: 18, carbs: 3, fat: 22 },
      { name: 'Chicken Keema Omelette', protein: 25, carbs: 2, fat: 18 },
      { name: 'Egg Paratha (Keto/Low Carb)', protein: 20, carbs: 5, fat: 22 },
      { name: 'Keema Pav (using Keto Bun)', protein: 28, carbs: 7, fat: 25 }
    ],
    LUNCH: [
      { name: 'Butter Chicken (Low Carb)', protein: 28, carbs: 7, fat: 35 },
      { name: 'Fish Moilee (Coconut Fish Curry)', protein: 24, carbs: 5, fat: 28 },
      { name: 'Mutton Rogan Josh (Keto)', protein: 30, carbs: 6, fat: 32 },
      { name: 'Prawn Thokku (Spicy)', protein: 26, carbs: 4, fat: 15 },
      { name: 'Chicken Vindaloo (No Potato)', protein: 25, carbs: 5, fat: 22 }
    ],
    DINNER: [
      { name: 'Tandoori Chicken with Mint Chutney', protein: 35, carbs: 4, fat: 15 },
      { name: 'Egg Curry with Coconut Milk', protein: 18, carbs: 6, fat: 24 },
      { name: 'Chicken Tikka Masala (Keto)', protein: 32, carbs: 8, fat: 28 },
      { name: 'Lamb Korma (Rich Gravy)', protein: 28, carbs: 7, fat: 35 },
      { name: 'Fish Fry (Masala Spiced)', protein: 25, carbs: 3, fat: 20 }
    ]
  }
} as const;

// ============================================
// RECIPE TYPES
// ============================================

export type DietType = keyof typeof RECIPES;
export type MealType = 'BREAKFAST' | 'LUNCH' | 'DINNER';

// ============================================
// RECIPE HELPERS
// ============================================

/**
 * Get a random meal from the recipe database.
 */
export function getRandomMeal(dietType: DietType, mealType: MealType): Recipe {
  const meals = RECIPES[dietType][mealType];
  return meals[Math.floor(Math.random() * meals.length)];
}

/**
 * Get all meals for a specific diet and meal type.
 */
export function getMeals(dietType: DietType, mealType: MealType): readonly Recipe[] {
  return RECIPES[dietType][mealType];
}

// ============================================
// GROCERY LIST GENERATOR
// ============================================

/**
 * Generate a generic grocery list.
 * 
 * FUTURE: AI can generate personalized grocery lists based on the meal plan
 */
export function getGroceryList(): string[] {
  return [
    'Paneer / Tofu',
    'Leafy vegetables',
    'Seasonal vegetables',
    'Cooking oil / Ghee',
    'Eggs / Lentils',
    'Curd / Yogurt',
    'Basic spices',
    'Fruits (2–3 types)'
  ];
}
