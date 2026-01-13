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
 * - planner: ACTIVE (fully implemented, core feature)
 * - mental: ACTIVE (interactive action-guidance system)
 * - recipes: PLACEHOLDER (paid feature, coming soon)
 * - athlete: PLACEHOLDER (coming soon)
 * 
 * HOW TO ENABLE A FEATURE:
 * 1. Set isEnabled: true in /config/features.ts
 * 2. The navbar and dashboard will update automatically
 * 3. Routes are already defined, just protected by feature flag
 * 
 * ==============================================================================
 */

// Active modules
export * from './planner';
export { MentalPage } from './mental';

// Placeholder modules (export pages for routing, even if disabled)
export { RecipesPage } from './recipes';
export { AthletePage } from './athlete';
