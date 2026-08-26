/**
 * ==============================================================================
 * SHARED TYPES
 * ==============================================================================
 * 
 * These types are shared between frontend and backend.
 * In the future, this file can be extracted into a shared npm package
 * for use in React Native as well.
 * 
 * ==============================================================================
 */

// ============================================
// LAB RESULTS (from blood report PDF)
// ============================================

export interface LabResults {
  /** Vitamin D level (ng/mL). Normal: 30-100 */
  vitaminD: number | null;
  
  /** Vitamin B12 level (pg/mL). Normal: 300-900 */
  vitaminB12: number | null;

  /** Blood Glucose (mg/dL). Normal: 70-100 */
  glucose: number | null;

  /** Total Cholesterol (mg/dL). Normal: <200 */
  cholesterol: number | null;

  /** Albumin/Protein (g/dL). Normal: 3.5-5.5 */
  protein: number | null;
  
  /** 
   * FUTURE: Add more markers here
   * - hemoglobin: number | null;
   * - iron: number | null;
   */
}

export type BloodReportValidationCode =
  | 'REPORT_REQUIRED'
  | 'REPORT_TEXT_NOT_READABLE'
  | 'NOT_BLOOD_REPORT'
  | 'NO_SUPPORTED_BLOOD_MARKERS';

export interface BloodReportValidation {
  isBloodReport: boolean;
  code?: BloodReportValidationCode;
  detectedBloodSignals: string[];
  detectedSupportedMarkers: string[];
  detectedExcludedReportTypes: string[];
  extractionMethod?: 'digital_pdf' | 'google_document_ai';
  message?: string;
}

export interface ParsedBloodReport {
  labResults: LabResults;
  validation: BloodReportValidation;
}

// ============================================
// MEAL PLAN
// ============================================

export interface MealInfo {
  name: string;
  protein: number;
  carbs: number;
  fat: number;
}

export interface DayMeal {
  day: string;
  breakfast: MealInfo;
  lunch: MealInfo;
  dinner: MealInfo;
}

export interface MealPlan {
  summary: string[];
  plan: DayMeal[];
}

// ============================================
// USER PREFERENCES
// ============================================

export type Goal = 'Lose weight' | 'Gain weight' | 'Maintain weight';
export type FoodPreference = 'Mostly vegetarian' | 'Includes eggs / meat';
export type DayPreference = 'veg' | 'nonveg';

export interface DayPreferences {
  monday?: DayPreference;
  tuesday?: DayPreference;
  wednesday?: DayPreference;
  thursday?: DayPreference;
  friday?: DayPreference;
  saturday?: DayPreference;
  sunday?: DayPreference;
}

export interface AnalyzeRequest {
  goal: Goal;
  foodPref: FoodPreference;
  dayPreferences: DayPreferences;
}

// ============================================
// AI SERVICE TYPES (Future)
// ============================================

/**
 * FUTURE: These types will be used when AI is integrated
 */
export interface AIAnalysisResult {
  /** AI-generated health insights */
  insights: string[];
  
  /** Confidence score (0-1) */
  confidence: number;
  
  /** Recommended focus areas */
  recommendations: string[];
}

export interface AIGeneratedMeal {
  name: string;
  calories: number;
  macros: {
    protein: number;
    carbs: number;
    fat: number;
  };
  ingredients: string[];
  instructions: string[];
}

// ============================================
// MENTAL WELLNESS CHECK-IN TYPES
// ============================================

/**
 * Rating scale for questionnaire questions (1-5)
 */
export type WellnessRating = 1 | 2 | 3 | 4 | 5;

/**
 * Core Mental State responses (Questions 1-3)
 */
export interface CoreMentalState {
  /** Q1: Overall vibe - How did you feel mentally most of the week? */
  overallVibe: WellnessRating | null;
  /** Q2: Stress load - How intense did stress feel this week? */
  stressLoad: WellnessRating | null;
  /** Q3: Recovery speed - After stress/effort, how fast did you bounce back? */
  recoverySpeed: WellnessRating | null;
}

/**
 * Body & Energy responses (Questions 4-5)
 */
export interface BodyAndEnergy {
  /** Q4: Energy & motivation - How energized did you feel during the day? */
  energyMotivation: WellnessRating | null;
  /** Q5: Sleep quality - How refreshing was your sleep overall? */
  sleepQuality: WellnessRating | null;
}

/**
 * Cognitive Performance responses (Question 6)
 */
export interface CognitivePerformance {
  /** Q6: Focus & clarity - How clear and focused did your mind feel? */
  focusClarity: WellnessRating | null;
}

/**
 * Optional open-ended questions (Questions 7-9)
 */
export interface OpenEndedResponses {
  /** Q7: What helped you feel calm or okay this week? */
  calmHelpers: string;
  /** Q8: One line to describe your week */
  weekDescription: string;
  /** Q9: Books or genres you enjoy (optional) */
  booksGenres: string;
  /** Q10: Pour your heart out - anything else you want to share? */
  mentalUnloading: string;
}

/**
 * Optional health inputs (lab values)
 */
export interface WellnessHealthInputs {
  /** Vitamin B12 level (pg/mL) */
  vitaminB12: number | null;
  /** Vitamin D level (ng/mL) */
  vitaminD: number | null;
  /** Ferritin level (ng/mL) */
  ferritin: number | null;
  /** TSH - Thyroid Stimulating Hormone (mIU/L) */
  tsh: number | null;
  /** CRP - C-Reactive Protein (mg/L) */
  crp: number | null;
}

/**
 * Complete wellness check-in submission
 */
export interface WellnessCheckIn {
  id?: string;
  /** Date of the check-in */
  date: string;
  /** Week number (for tracking) */
  weekNumber?: number;
  /** Core mental state responses */
  coreMentalState: CoreMentalState;
  /** Body & energy responses */
  bodyAndEnergy: BodyAndEnergy;
  /** Cognitive performance responses */
  cognitivePerformance: CognitivePerformance;
  /** Optional open-ended responses */
  openEnded: OpenEndedResponses;
  /** Optional health inputs */
  healthInputs: WellnessHealthInputs;
}

/**
 * Wellness insights generated from check-in data
 */
export interface WellnessInsights {
  overallScore: number; // 1-100
  summary: string;
  strengths: string[];
  areasForAttention: string[];
  recommendations: string[];
}

// ============================================
// SPORTS / GOALS
// ============================================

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

// ============================================
// SPORTS PERFORMANCE INTELLIGENCE
// ============================================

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

export interface SportsRecommendations {
  alerts: string[];
  recommendations: string[];
}

export interface SportsScoringResult {
  score: WeeklySportsScore;
  recommendations: SportsRecommendations;
}
