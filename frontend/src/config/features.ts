/**
 * ============================================================================
 * FEATURE FLAGS CONFIGURATION
 * ============================================================================
 *
 * This file controls which features are visible and accessible in the app.
 * Feature flags are for internal developer use.
 *
 * Rules:
 * - Disabled features should not render navigation or dashboard actions.
 * - Routes for disabled features should redirect to home.
 * - Beta features may be visible, but must communicate MVP limitations.
 * ============================================================================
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

  /** URL path for this feature */
  path: string;

  /** Whether this is a paid/premium feature */
  isPremium: boolean;

  /** Development status */
  status: 'active' | 'placeholder' | 'coming-soon';

  /** Short visual label shown in feature cards */
  icon: string;

  /** Whether to show on dashboard even if disabled */
  showOnDashboard: boolean;

  /** Product maturity shown when a module is still stabilizing */
  maturity?: 'stable' | 'beta';

  /** Optional user-facing notice for MVP limitations */
  notice?: string;
}

export const FEATURES: Record<string, FeatureConfig> = {
  mealPlanner: {
    id: 'mealPlanner',
    name: 'Meal Planner',
    description:
      'Generate personalized 7-day meal plans based on your health goals',
    isEnabled: true,
    path: '/planner',
    isPremium: false,
    status: 'active',
    icon: 'MP',
    showOnDashboard: true,
    maturity: 'stable',
  },

  mentalHealth: {
    id: 'mentalHealth',
    name: 'Mental Wellness',
    description:
      'Guided actions for mental wellbeing based on how you feel',
    isEnabled: true,
    path: '/mental',
    isPremium: false,
    status: 'active',
    icon: 'MW',
    showOnDashboard: true,
    maturity: 'stable',
  },

  athleteModule: {
    id: 'athleteModule',
    name: 'Sports',
    description: 'Plan workouts, track weekly volume, and view sports stats',
    isEnabled: true,
    path: '/athlete',
    isPremium: false,
    status: 'active',
    icon: 'SP',
    showOnDashboard: true,
    maturity: 'beta',
    notice: 'Beta: goals and readiness data are demo-backed in this MVP.',
  },
};

export function getEnabledFeatures(): FeatureConfig[] {
  return Object.values(FEATURES).filter((feature) => feature.isEnabled);
}

export function getDashboardFeatures(): FeatureConfig[] {
  return Object.values(FEATURES).filter((feature) => feature.showOnDashboard);
}

export function isFeatureEnabled(featureId: string): boolean {
  return FEATURES[featureId]?.isEnabled ?? false;
}

export function getFeatureByPath(path: string): FeatureConfig | undefined {
  return Object.values(FEATURES).find((feature) => feature.path === path);
}
