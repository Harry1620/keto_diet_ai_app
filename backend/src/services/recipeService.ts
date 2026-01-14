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

export const RECIPES = {
  VEG: {
    BREAKFAST: [
      'Vegetable poha',
      'Oats upma',
      'Idli with sambar',
      'Paneer bhurji with roti',
      'Masala dosa',
      'Besan chilla',
      'Fruit smoothie bowl',
      'Vegetable sandwich'
    ],
    LUNCH: [
      'Rajma chawal',
      'Paneer sabzi with roti',
      'Curd rice with vegetables',
      'Dal tadka with rice',
      'Mixed vegetable pulao',
      'Chole with bhature',
      'Palak paneer with naan'
    ],
    DINNER: [
      'Vegetable khichdi',
      'Mixed veg sabzi with roti',
      'Lentil soup with toast',
      'Vegetable curry with rice',
      'Moong dal cheela',
      'Light vegetable stew',
      'Stuffed paratha with curd'
    ]
  },
  NON_VEG: {
    BREAKFAST: [
      'Egg bhurji with toast',
      'Boiled eggs & fruit',
      'Omelette with vegetables',
      'Egg sandwich',
      'Scrambled eggs with avocado'
    ],
    LUNCH: [
      'Chicken curry with rice',
      'Egg curry with roti',
      'Grilled chicken salad',
      'Fish curry with rice',
      'Chicken biryani (light portion)'
    ],
    DINNER: [
      'Grilled chicken with veggies',
      'Light fish curry',
      'Tandoori chicken with salad',
      'Egg fried rice',
      'Chicken soup with bread'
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
export function getRandomMeal(dietType: DietType, mealType: MealType): string {
  const meals = RECIPES[dietType][mealType];
  return meals[Math.floor(Math.random() * meals.length)];
}

/**
 * Get all meals for a specific diet and meal type.
 */
export function getMeals(dietType: DietType, mealType: MealType): readonly string[] {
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
