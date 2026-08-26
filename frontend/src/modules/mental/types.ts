/**
 * ==============================================================================
 * MENTAL HEALTH MODULE - TYPES
 * ==============================================================================
 * 
 * This module supports:
 * 1. GUIDED ACTIONS for mental wellbeing (breathing, grounding, etc.)
 * 2. WEEKLY WELLNESS CHECK-IN questionnaire for self-awareness
 * 
 * DISCLAIMER: This is NOT a diagnostic tool. It supports self-awareness
 * and wellness insights. It does not diagnose or treat mental health conditions.
 * 
 * ==============================================================================
 */

// ============================================================================
// WELLNESS CHECK-IN QUESTIONNAIRE TYPES
// ============================================================================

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
export interface HealthInputs {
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
  healthInputs: HealthInputs;
}

/**
 * Question definition for the questionnaire
 */
export interface WellnessQuestion {
  id: string;
  section: 'coreMentalState' | 'bodyAndEnergy' | 'cognitivePerformance';
  field: string;
  question: string;
  description?: string;
  labels: [string, string, string, string, string]; // Labels for 1-5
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

// ============================================================================
// GUIDED ACTIONS TYPES (existing functionality)
// ============================================================================

/**
 * Categories of situations users might face
 */
export type SituationCategory = 
  | 'anxiety'
  | 'stress'
  | 'low-mood'
  | 'sleep-issues'
  | 'focus'
  | 'motivation';

/**
 * A situation the user might be experiencing
 */
export interface Situation {
  id: string;
  category: SituationCategory;
  
  /** How the situation is displayed to the user */
  label: string;
  
  /** Brief description */
  description: string;
  
  /** Icon or emoji */
  icon: string;
}

/**
 * Types of guided actions
 */
export type ActionType = 
  | 'breathing'
  | 'grounding'
  | 'journaling'
  | 'movement'
  | 'meditation'
  | 'affirmation';

/**
 * A guided action the user can take
 */
export interface GuidedAction {
  id: string;
  
  /** Type of action */
  type: ActionType;
  
  /** Title displayed to user */
  title: string;
  
  /** Step-by-step instructions */
  steps: string[];
  
  /** Estimated duration in minutes */
  durationMinutes: number;
  
  /** Which situations this action helps with */
  forSituations: SituationCategory[];
}

/**
 * Quick tip for mental wellness
 */
export interface WellnessTip {
  id: string;
  content: string;
  category: SituationCategory;
}
