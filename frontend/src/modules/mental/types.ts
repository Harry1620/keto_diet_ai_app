/**
 * ==============================================================================
 * MENTAL HEALTH MODULE - TYPES
 * ==============================================================================
 * 
 * PLACEHOLDER - NOT IMPLEMENTED
 * 
 * This module provides GUIDED ACTIONS for mental wellbeing.
 * 
 * IMPORTANT - WHAT THIS IS NOT:
 * - NOT a diagnostic tool
 * - NOT surveys or questionnaires
 * - NOT feedback collection
 * - NOT therapy replacement
 * 
 * WHAT THIS IS:
 * - Situation → Action guidance
 * - Practical coping strategies
 * - Mindfulness exercises
 * - General wellness tips
 * 
 * EXAMPLE FLOW:
 * User selects: "Feeling anxious"
 * App shows: Breathing exercise, grounding technique, etc.
 * 
 * TODO: Work with mental health professional for content
 * TODO: Add crisis resource links
 * TODO: Create situation library
 * 
 * ==============================================================================
 */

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
