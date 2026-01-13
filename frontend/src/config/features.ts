/**
 * ==============================================================================
 * FEATURE FLAGS CONFIGURATION
 * ==============================================================================
 * 
 * PURPOSE:
 * This file controls which features are visible and accessible in the app.
 * Feature flags are for INTERNAL DEVELOPER USE ONLY.
 * 
 * IMPORTANT:
 * - Users should NEVER see disabled features
 * - Disabled features should not render any UI
 * - Routes for disabled features should redirect to home
 * 
 * HOW TO USE:
 * 1. Import this config where needed
 * 2. Check `isEnabled` before rendering feature UI
 * 3. Check `isEnabled` before registering routes
 * 
 * FUTURE:
 * - These flags may later connect to a remote config (Firebase Remote Config)
 * - May be tied to user subscription tier (free vs paid)
 * - For now, they're simple boolean toggles
 * 
 * ==============================================================================
 */

/**
 * Feature definition interface
 * Each feature has metadata for documentation and routing
 */
export interface FeatureConfig {
  /** Unique identifier for the feature */
  id: string;
  
  /** Human-readable name */
  name: string;
  
  /** Short description of what this feature does */
  description: string;
  
  /** Whether this feature is currently enabled */
  isEnabled: boolean;
  
  /** URL path for this feature (used in routing) */
  path: string;
  
  /** Whether this is a paid/premium feature */
  isPremium: boolean;
  
  /** Development status */
  status: 'active' | 'placeholder' | 'coming-soon';
  
  /** Icon emoji for display */
  icon: string;
  
  /** Whether to show on dashboard even if disabled (as "coming soon") */
  showOnDashboard: boolean;
}

/**
 * All features in the application
 * 
 * DEVELOPER NOTE:
 * - 'mealPlanner' is fully implemented (CORE feature)
 * - 'mentalHealth' has basic interactive UI (situation -> action)
 * - Other features are placeholders for future development
 * - Set isEnabled: false to hide features from navigation
 * - Set showOnDashboard: true to show "coming soon" cards
 */
export const FEATURES: Record<string, FeatureConfig> = {
  /**
   * MEAL PLANNER (CORE - FREE)
   * The main feature of the app. Fully functional.
   * - Upload blood reports
   * - Generate meal plans
   * - Download as PDF (FREE)
   */
  mealPlanner: {
    id: 'mealPlanner',
    name: 'Meal Planner',
    description: 'Generate personalized 7-day meal plans based on your health goals',
    isEnabled: true,
    path: '/planner',
    isPremium: false,
    status: 'active',
    icon: '🥗',
    showOnDashboard: true,
  },

  /**
   * MENTAL HEALTH MODULE (ACTIVE - FREE)
   * Situation → Action guidance (NOT surveys/feedback).
   * 
   * IMPORTANT: This is NOT a diagnostic tool.
   * It provides actionable suggestions based on situations.
   * 
   * FLOW:
   * 1. User selects how they feel (stress, anxiety, etc.)
   * 2. App shows guided actions (breathing, journaling, etc.)
   * 3. No AI yet - static logic with room for future AI integration
   */
  mentalHealth: {
    id: 'mentalHealth',
    name: 'Mental Wellness',
    description: 'Guided actions for mental wellbeing based on how you feel',
    isEnabled: true, // ENABLED - has interactive UI
    path: '/mental',
    isPremium: false,
    status: 'active',
    icon: '🧘',
    showOnDashboard: true,
  },

  /**
   * ATHLETE / SPORTS MODULE (PLACEHOLDER)
   * Progress tracking and improvement guidance.
   * NOT IMPLEMENTED - structure only.
   * 
   * IMPORTANT: No medical claims or diagnosis.
   * Focus on: diet, recovery, consistency guidance.
   * 
   * FUTURE METRICS:
   * - Recovery tracking
   * - Nutrition gap analysis
   * - Performance consistency
   * - Workout suggestions
   */
  athleteModule: {
    id: 'athleteModule',
    name: 'Athlete Mode',
    description: 'Track progress and get improvement guidance for fitness',
    isEnabled: false, // Disabled - not implemented yet
    path: '/athlete',
    isPremium: false,
    status: 'coming-soon',
    icon: '🏃',
    showOnDashboard: true, // Show as "coming soon" on dashboard
  },

  /**
   * RECIPE BOOK (PAID - PLACEHOLDER)
   * Dietician-approved recipes organized by goal.
   * NOT IMPLEMENTED - structure only.
   * 
   * BUSINESS MODEL: This is a PAID feature.
   * Free users can see the card but cannot access.
   * 
   * TODO: Implement recipe categories (weight loss, gain, maintain)
   * TODO: Connect recipes to meal planner suggestions
   * TODO: Add search and filtering
   * TODO: Implement payment integration
   */
  recipeBook: {
    id: 'recipeBook',
    name: 'Recipe Book',
    description: 'Dietician-approved recipes for your health goals',
    isEnabled: false, // Disabled - not implemented yet
    path: '/recipes',
    isPremium: true, // PAID FEATURE
    status: 'coming-soon',
    icon: '📖',
    showOnDashboard: true, // Show as "coming soon" with premium badge
  },
};

/**
 * Helper function to get only enabled features
 * Use this when building navigation or routes
 */
export function getEnabledFeatures(): FeatureConfig[] {
  return Object.values(FEATURES).filter(f => f.isEnabled);
}

/**
 * Helper function to get features to show on dashboard
 * Includes both enabled features and "coming soon" placeholders
 */
export function getDashboardFeatures(): FeatureConfig[] {
  return Object.values(FEATURES).filter(f => f.showOnDashboard);
}

/**
 * Helper function to check if a specific feature is enabled
 * @param featureId - The feature ID to check
 */
export function isFeatureEnabled(featureId: string): boolean {
  return FEATURES[featureId]?.isEnabled ?? false;
}

/**
 * Helper function to get feature by path
 * Useful for route guards
 */
export function getFeatureByPath(path: string): FeatureConfig | undefined {
  return Object.values(FEATURES).find(f => f.path === path);
}
