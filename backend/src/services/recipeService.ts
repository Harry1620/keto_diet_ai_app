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
      { name: 'Almond Flour Chilla with Chutney', protein: 12, carbs: 6, fat: 18 },
      { name: 'Cauliflower Upma (Keto)', protein: 8, carbs: 7, fat: 14 },
      { name: 'Spiced Avocado & Nut bowl', protein: 6, carbs: 5, fat: 28 },
      { name: 'Keto Vegetable Poha (using Seeds)', protein: 9, carbs: 8, fat: 20 }
    ],
    LUNCH: [
      { name: 'Palak Paneer (High Fat)', protein: 20, carbs: 6, fat: 32 },
      { name: 'Baingan Bharta with Curd', protein: 5, carbs: 9, fat: 15 },
      { name: 'Lauki (Gourd) Sabzi with Ghee', protein: 3, carbs: 6, fat: 12 },
      { name: 'Sarson Ka Saag (Butter Loaded)', protein: 7, carbs: 8, fat: 25 },
      { name: 'Cabbage & Coconut Poriyal', protein: 4, carbs: 7, fat: 18 }
    ],
    DINNER: [
      { name: 'Paneer Tikka with Green Salad', protein: 22, carbs: 7, fat: 24 },
      { name: 'Mushroom Mastani (Keto Curry)', protein: 10, carbs: 6, fat: 20 },
      { name: 'Zucchini Noodles in Coconut Curry', protein: 5, carbs: 8, fat: 22 },
      { name: 'Veg Clear Soup with Paneer Cubes', protein: 15, carbs: 4, fat: 18 }
    ]
  },
  NON_VEG: {
    BREAKFAST: [
      { name: 'Masala Omelette with Avocado', protein: 14, carbs: 4, fat: 26 },
      { name: 'Egg Bhurji with Butter', protein: 18, carbs: 3, fat: 22 },
      { name: 'Chicken Keema Omelette', protein: 25, carbs: 2, fat: 18 },
      { name: 'Boiled Eggs with Spiced Butter', protein: 13, carbs: 1, fat: 15 }
    ],
    LUNCH: [
      { name: 'Butter Chicken (Low Carb)', protein: 28, carbs: 7, fat: 35 },
      { name: 'Fish Moilee (Coconut Fish Curry)', protein: 24, carbs: 5, fat: 28 },
      { name: 'Mutton Sukka (Dry Fry)', protein: 32, carbs: 4, fat: 22 },
      { name: 'Goan Fish Curry (No Rice)', protein: 22, carbs: 6, fat: 18 }
    ],
    DINNER: [
      { name: 'Tandoori Chicken with Mint Chutney', protein: 35, carbs: 4, fat: 15 },
      { name: 'Egg Curry with Coconut Milk', protein: 18, carbs: 6, fat: 24 },
      { name: 'Grilled Fish with Asparagus', protein: 26, carbs: 3, fat: 12 },
      { name: 'Chicken Saagwala', protein: 30, carbs: 5, fat: 20 }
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
