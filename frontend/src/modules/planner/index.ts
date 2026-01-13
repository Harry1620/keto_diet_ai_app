/**
 * ==============================================================================
 * MEAL PLANNER MODULE INDEX
 * ==============================================================================
 * 
 * Public exports for the Meal Planner module.
 * Import from here instead of individual files.
 * 
 * Example:
 *   import { PlannerPage, analyzeReports } from '@/modules/planner';
 * 
 * ==============================================================================
 */

// Page component
export { default as PlannerPage } from './PlannerPage';

// API functions
export { analyzeReports, downloadMealPlan, PlannerApiError } from './api';

// Types
export * from './types';
