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
      'Paneer bhurji (scrambled paneer)',
      'Avocado and spinach smoothie',
      'Chia seed pudding with almonds',
      'Keto almond flour pancakes',
      'Mushroom and cheese omelette (Veg)',
      'Besan chilla (low carb version)',
      'Walnut and greek yogurt bowl',
      'Cauliflower upma'
    ],
    LUNCH: [
      'Palak paneer (no rice/naan)',
      'Cauliflower rice with mixed veggies',
      'Zucchini noodles with pesto',
      'Grilled paneer salad',
      'Broccoli and almond soup',
      'Paneer butter masala (low carb)',
      'Keto stir-fry vegetables'
    ],
    DINNER: [
      'Vegetable khichdi (Cauilflower rice base)',
      'Stuffed bell peppers with paneer',
      'Mushroom and spinach bake',
      'Cottage cheese steaks with greens',
      'Avocado and walnut salad',
      'Keto vegetable clear soup',
      'Cabbage and paneer stir-fry'
    ]
  },
  NON_VEG: {
    BREAKFAST: [
      'Egg bhurji with avocado',
      'Spinach and feta omelette',
      'Bacon and eggs (low carb)',
      'Egg muffins with mushrooms',
      'Scrambled eggs with smoked salmon'
    ],
    LUNCH: [
      'Grilled chicken salad with olive oil',
      'Butter chicken (no rice/roti)',
      'Fish curry (coconut based, no rice)',
      'Chicken and broccoli stir-fry',
      'Egg salad with ketogenic mayo'
    ],
    DINNER: [
      'Grilled salmon with asparagus',
      'Baked chicken thighs with greens',
      'Tandoori chicken (no naan)',
      'Egg and cheese bake',
      'Prawn malai curry (no rice)'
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
