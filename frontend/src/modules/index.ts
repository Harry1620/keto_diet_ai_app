/**
 * ==============================================================================
 * MODULES INDEX
 * ==============================================================================
 * 
 * Central export for all feature modules.
 * 
 * ARCHITECTURE:
 * Each module is a self-contained feature with:
 * - types.ts: Type definitions
 * - api.ts: Backend communication (if needed)
 * - [Module]Page.tsx: Main UI component
 * - index.ts: Public exports
 * 
 * FEATURE STATUS:
 * - planner: ACTIVE (fully implemented)
 * - recipes: PLACEHOLDER (paid feature, not built)
 * - athlete: PLACEHOLDER (not built)
 * - mental: PLACEHOLDER (not built)
 * 
 * ==============================================================================
 */

// Active modules
export * from './planner';

// Placeholder modules (export pages for routing, even if disabled)
export { RecipesPage } from './recipes';
export { AthletePage } from './athlete';
export { MentalPage } from './mental';
