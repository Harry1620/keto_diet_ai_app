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
      { name: 'Paneer Bhurji with Keto Almond Roti', protein: 22, carbs: 6, fat: 28 },
      { name: 'Almond Flour Methi Thepla', protein: 12, carbs: 6, fat: 18 },
      { name: 'Cauliflower (Gobi) Upma with Peanuts', protein: 10, carbs: 8, fat: 16 },
      { name: 'Keto Moong Dal Chilla (Low Carb)', protein: 15, carbs: 9, fat: 10 },
      { name: 'Vegetable Poha (made with Sunflower Seeds)', protein: 9, carbs: 8, fat: 20 },
      { name: 'Paneer Paratha (Coconut Flour base)', protein: 16, carbs: 7, fat: 24 },
      { name: 'Tofu Scramble with Indian Spices', protein: 18, carbs: 5, fat: 14 }
    ],
    LUNCH: [
      { name: 'Palak Paneer (Spinach & Cottage Cheese)', protein: 20, carbs: 6, fat: 30 },
      { name: 'Baingan Bharta (Smoked Eggplant Curry)', protein: 5, carbs: 9, fat: 18 },
      { name: 'Lauki (Bottle Gourd) Sabzi with Ghee', protein: 3, carbs: 7, fat: 15 },
      { name: 'Sarson Ka Saag with extra Butter', protein: 8, carbs: 9, fat: 26 },
      { name: 'Cabbage & Coconut Poriyal', protein: 4, carbs: 7, fat: 18 },
      { name: 'Paneer Makhani (No Sugar/Creamy)', protein: 18, carbs: 8, fat: 32 },
      { name: 'Mushroom Masala with Thick Gravy', protein: 12, carbs: 7, fat: 20 }
    ],
    DINNER: [
      { name: 'Paneer Tikka with Green Mint Chutney', protein: 24, carbs: 7, fat: 22 },
      { name: 'Mushroom Mastani (Keto Coconut Curry)', protein: 10, carbs: 6, fat: 20 },
      { name: 'Zucchini Noodles in Yellow Indian Gravy', protein: 6, carbs: 8, fat: 22 },
      { name: 'Mixed Veg Stir-fry with Indian Herbs', protein: 8, carbs: 9, fat: 16 },
      { name: 'Kadai Paneer (Capsicum & Paneer)', protein: 19, carbs: 8, fat: 25 },
      { name: 'Paneer Kofta (Keto Spinach Gravy)', protein: 17, carbs: 9, fat: 28 }
    ]
  },
  NON_VEG: {
    BREAKFAST: [
      { name: 'Egg Bhurji (Masala Scrambled Eggs)', protein: 18, carbs: 3, fat: 22 },
      { name: 'Chicken Keema Omelette with Cheese', protein: 26, carbs: 2, fat: 20 },
      { name: 'Bulletproof Coffee with Boiled Eggs', protein: 12, carbs: 1, fat: 35 },
      { name: 'Masala Fried Eggs with Curry Leaves', protein: 14, carbs: 2, fat: 18 },
      { name: 'Chicken Keema Pav (Keto Bun)', protein: 28, carbs: 8, fat: 24 }
    ],
    LUNCH: [
      { name: 'Butter Chicken (Keto Friendly Gravy)', protein: 30, carbs: 6, fat: 35 },
      { name: 'Chicken Moilee (Coconut Milk Chicken Curry)', protein: 25, carbs: 5, fat: 28 },
      { name: 'Mutton Rogan Josh (Meat Lovers Keto)', protein: 32, carbs: 4, fat: 26 },
      { name: 'Fish Fry (Spiced Coconut Crust)', protein: 22, carbs: 3, fat: 18 },
      { name: 'Lemon Garlic Prawns (Indian Style)', protein: 26, carbs: 4, fat: 12 },
      { name: 'Chicken Tikka over Green Salad', protein: 32, carbs: 5, fat: 15 }
    ],
    DINNER: [
      { name: 'Murgh Saagwala (Chicken with Spinach)', protein: 28, carbs: 6, fat: 22 },
      { name: 'Egg Curry with Thick Masala Gravy', protein: 16, carbs: 5, fat: 24 },
      { name: 'Lamb Chops (Indian Style Spices)', protein: 30, carbs: 2, fat: 28 },
      { name: 'Malabar Fish Curry (No Rice)', protein: 22, carbs: 6, fat: 20 },
      { name: 'Chicken Tangdi Kabab (Drumsticks)', protein: 25, carbs: 3, fat: 16 },
      { name: 'Mutton Keema Matar (Low Carb Matar)', protein: 30, carbs: 8, fat: 22 }
    ]
  }
} as const;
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
