/**
 * Sports module types shared across the athlete UI and API client.
 */
export interface SportsGoal {
  id: string;
  title: string;
  target: number;
  unit: string;
  current: number;
}

export interface SportsStats {
  weeklyMinutes: number;
  calories: number;
  sessions: number;
  pr: string;
}

// Legacy athlete placeholders kept for compatibility and future expansion
export type MetricType =
  | 'weight'
  | 'body-fat'
  | 'muscle-mass'
  | 'endurance'
  | 'strength'
  | 'flexibility';

export interface ProgressEntry {
  id: string;
  metricType: MetricType;
  value: number;
  unit: string;
  recordedAt: Date;
  notes?: string;
}

export interface FitnessGoal {
  id: string;
  description: string;
  metricType: MetricType;
  targetValue: number;
  targetDate: Date;
  progress: number;
}

export type GuidanceCategory = 'diet' | 'recovery' | 'consistency' | 'motivation';

export interface GuidanceTip {
  id: string;
  category: GuidanceCategory;
  title: string;
  content: string;
  triggerCondition?: string;
}
