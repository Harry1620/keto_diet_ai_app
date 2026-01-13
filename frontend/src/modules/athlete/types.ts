/**
 * ==============================================================================
 * ATHLETE MODULE - TYPES
 * ==============================================================================
 * 
 * PLACEHOLDER - NOT IMPLEMENTED
 * 
 * This module will provide progress tracking and improvement guidance
 * for fitness enthusiasts and athletes.
 * 
 * IMPORTANT DISCLAIMER:
 * - This is NOT a medical tool
 * - No diagnosis or health claims
 * - Focus on: diet, recovery, consistency
 * - General wellness guidance only
 * 
 * PLANNED FEATURES:
 * - Progress tracking (weight, measurements, performance)
 * - Goal setting and milestones
 * - Diet optimization suggestions
 * - Recovery guidance
 * - Consistency tracking
 * 
 * TODO: Define progress metrics with fitness experts
 * TODO: Create guidance content library
 * TODO: Design progress visualization
 * 
 * ==============================================================================
 */

/**
 * Types of progress metrics that can be tracked
 */
export type MetricType = 
  | 'weight' 
  | 'body-fat' 
  | 'muscle-mass' 
  | 'endurance' 
  | 'strength'
  | 'flexibility';

/**
 * A single progress entry
 */
export interface ProgressEntry {
  /** Unique identifier */
  id: string;
  
  /** What metric this tracks */
  metricType: MetricType;
  
  /** Numeric value */
  value: number;
  
  /** Unit of measurement */
  unit: string;
  
  /** When this was recorded */
  recordedAt: Date;
  
  /** Optional notes */
  notes?: string;
}

/**
 * User's fitness goal
 */
export interface FitnessGoal {
  id: string;
  
  /** What the user wants to achieve */
  description: string;
  
  /** Target metric */
  metricType: MetricType;
  
  /** Target value */
  targetValue: number;
  
  /** Target date */
  targetDate: Date;
  
  /** Current progress (0-100%) */
  progress: number;
}

/**
 * Guidance categories
 * 
 * IMPORTANT: No medical advice. General wellness only.
 */
export type GuidanceCategory = 
  | 'diet' 
  | 'recovery' 
  | 'consistency' 
  | 'motivation';

/**
 * A guidance tip/suggestion
 */
export interface GuidanceTip {
  id: string;
  category: GuidanceCategory;
  title: string;
  content: string;
  
  /** When to show this tip (based on user behavior) */
  triggerCondition?: string;
}
