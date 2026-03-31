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

export type AthleteType = 'general' | 'strength' | 'endurance';

export type ScoreVersion = 'sports-v1.0';

export type TrainingIntensity = 1 | 2 | 3 | 4 | 5;

export type RecoveryRating = 1 | 2 | 3 | 4 | 5;

export type BurnoutStatus = 'green' | 'yellow' | 'red';

export type MomentumStatus = 'up' | 'stable' | 'down';

export interface StrengthInputs {
  bench1RM?: number;
  squat1RM?: number;
  deadlift1RM?: number;
  overheadPress1RM?: number;
}

export interface EnduranceInputs {
  runningDurationMinutes?: number;
  perceivedExertion?: RecoveryRating;
  nextDayRecovery?: RecoveryRating;
  restingHr?: number;
  longRunMinutes?: number;
}

export interface PerformanceCheckIn {
  id?: string;
  userId?: string;
  weekStart: string;
  date: string;
  athleteType: AthleteType;
  trainingIntensity: TrainingIntensity;
  weeklyTrainingHours: number;
  trainingSessions?: number;
  steps?: number;
  sleepHours: number;
  sleepQuality: RecoveryRating;
  domsDays: number;
  fatigueLevel: RecoveryRating;
  stressLevel: RecoveryRating;
  cognitiveScore?: RecoveryRating;
  strengthInputs?: StrengthInputs;
  enduranceInputs?: EnduranceInputs;
}

export interface WeeklySportsScore {
  userId: string;
  weekStart: string;
  loadScore: number;
  recoveryScore: number;
  readinessScore: number;
  burnoutIndex: number;
  burnoutStatus: BurnoutStatus;
  elasticityScore: number;
  strengthIndex: number | null;
  cnsFatigue: number | null;
  vo2Proxy: number | null;
  enduranceMomentum: number | null;
  momentumStatus: MomentumStatus;
  version: ScoreVersion;
}

export interface AthleteProfile {
  userId: string;
  athleteType: AthleteType;
  weeklyTrainingGoalHours?: number;
}

export interface CheckInResult {
  success: boolean;
  score?: WeeklySportsScore;
  existing?: WeeklySportsScore;
  alerts?: string[];
  recommendations?: string[];
  errors?: string[];
  error?: string;
}

export interface LatestScoreResult {
  success: boolean;
  score?: WeeklySportsScore;
  error?: string;
}

export interface ScoreHistoryResult {
  success: boolean;
  history: WeeklySportsScore[];
  weeks: number;
}

export interface ProfileResult {
  success?: boolean;
  profile?: AthleteProfile;
  error?: string;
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
