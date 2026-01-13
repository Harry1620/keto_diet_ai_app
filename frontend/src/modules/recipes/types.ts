/**
 * ==============================================================================
 * RECIPE BOOK MODULE - TYPES
 * ==============================================================================
 * 
 * PLACEHOLDER - NOT IMPLEMENTED
 * 
 * This module will contain dietician-approved recipes organized by health goal.
 * 
 * PLANNED FEATURES:
 * - Recipe categories: Weight Loss, Weight Gain, Maintenance
 * - Detailed nutritional information
 * - Step-by-step cooking instructions
 * - Integration with Meal Planner (suggest recipes for meals)
 * 
 * BUSINESS MODEL:
 * This is a PAID feature. Recipes are premium content.
 * 
 * TODO: Define recipe schema with nutritionist input
 * TODO: Create recipe submission/approval workflow
 * TODO: Add search and filtering capabilities
 * TODO: Connect recipes to meal plan suggestions
 * 
 * ==============================================================================
 */

/**
 * Recipe category based on health goal
 */
export type RecipeCategory = 'weight-loss' | 'weight-gain' | 'maintenance';

/**
 * Difficulty level for recipes
 */
export type DifficultyLevel = 'easy' | 'medium' | 'hard';

/**
 * Nutritional information per serving
 * 
 * TODO: Verify required fields with nutritionist
 */
export interface NutritionalInfo {
  calories: number;
  protein: number;      // grams
  carbohydrates: number; // grams
  fat: number;          // grams
  fiber?: number;       // grams
  sodium?: number;      // mg
}

/**
 * Single recipe definition
 * 
 * TODO: Add more fields as needed:
 * - Video URL
 * - User ratings
 * - Comments
 * - Allergen information
 */
export interface Recipe {
  /** Unique identifier */
  id: string;
  
  /** Recipe title */
  title: string;
  
  /** Short description */
  description: string;
  
  /** Which health goal this recipe supports */
  category: RecipeCategory;
  
  /** Cooking difficulty */
  difficulty: DifficultyLevel;
  
  /** Preparation time in minutes */
  prepTime: number;
  
  /** Cooking time in minutes */
  cookTime: number;
  
  /** Number of servings */
  servings: number;
  
  /** List of ingredients */
  ingredients: string[];
  
  /** Step-by-step instructions */
  instructions: string[];
  
  /** Nutritional info per serving */
  nutrition: NutritionalInfo;
  
  /** Image URL */
  imageUrl?: string;
  
  /** Whether this is vegetarian */
  isVegetarian: boolean;
  
  /** Whether this is vegan */
  isVegan: boolean;
}

/**
 * Recipe collection (e.g., "Breakfast Recipes", "Quick Meals")
 */
export interface RecipeCollection {
  id: string;
  name: string;
  description: string;
  recipeIds: string[];
}
