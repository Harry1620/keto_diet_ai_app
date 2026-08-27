export interface FeatureConfig {
  id: string;
  name: string;
  navLabel: string;
  description: string;
  isEnabled: boolean;
  path: string;
  status: 'active' | 'coming-soon';
  showOnDashboard: boolean;
  maturity?: 'stable' | 'beta';
  notice?: string;
}

export const FEATURES: Record<string, FeatureConfig> = {
  mealPlanner: {
    id: 'mealPlanner',
    name: 'Meal Planner',
    navLabel: 'Meals',
    description: 'Build a seven-day keto plan from your profile and blood report.',
    isEnabled: true,
    path: '/planner',
    status: 'active',
    showOnDashboard: true,
    maturity: 'stable',
  },
  mentalHealth: {
    id: 'mentalHealth',
    name: 'Mental Wellness',
    navLabel: 'Mental',
    description: 'Use guided check-ins and practical wellbeing exercises.',
    isEnabled: true,
    path: '/mental',
    status: 'active',
    showOnDashboard: true,
    maturity: 'stable',
  },
  athleteModule: {
    id: 'athleteModule',
    name: 'Sports',
    navLabel: 'Sports',
    description: 'Plan training and review readiness and weekly volume.',
    isEnabled: true,
    path: '/athlete',
    status: 'active',
    showOnDashboard: true,
    maturity: 'beta',
    notice: 'Goals and readiness data may reset in this beta.',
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
