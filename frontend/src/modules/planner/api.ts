/**
 * ==============================================================================
 * MEAL PLANNER API SERVICE
 * ==============================================================================
 * 
 * API calls for the Meal Planner module.
 * This file handles ALL communication with the backend for meal planning.
 * 
 * ARCHITECTURE NOTES:
 * - This is PURE API logic - no UI code here
 * - Functions return data, they don't manipulate DOM
 * - Error handling returns typed errors, doesn't show alerts
 * - Can be reused in React Native without modification
 * 
 * FUTURE IMPROVEMENTS:
 * - Add request caching
 * - Add offline support
 * - Add retry logic
 * 
 * ==============================================================================
 */

import type { AnalyzeResponse, DayPreferences, WeeklyMealPlan } from './types';

/**
 * Base URL for API calls
 * Uses environment variable if available, otherwise defaults to hosted Production URL
 */
const API_BASE = import.meta.env.VITE_API_URL || 'https://keto-diet-api.onrender.com';

/**
 * Custom error class for API errors
 * Provides structured error information
 */
export class PlannerApiError extends Error {
  statusCode?: number;
  endpoint?: string;

  constructor(
    message: string,
    statusCode?: number,
    endpoint?: string
  ) {
    super(message);
    this.name = 'PlannerApiError';
    this.statusCode = statusCode;
    this.endpoint = endpoint;
  }
}

/**
 * Analyze blood reports and generate a meal plan
 * 
 * WHAT IT DOES:
 * 1. Sends uploaded PDF files to backend
 * 2. Backend extracts health markers (Vitamin D, B12, etc.)
 * 3. Returns health summary and personalized meal plan
 * 
 * @param files - PDF files of blood reports (FileList from input)
 * @param goal - User's health goal (lose/gain/maintain)
 * @param foodPref - Overall food preference
 * @param dayPreferences - Per-day food preferences
 * 
 * @returns Promise with health summary and meal plan
 * @throws PlannerApiError if request fails
 * 
 * USAGE:
 * ```typescript
 * const { summary, plan } = await analyzeReports(
 *   fileInput.files,
 *   'Lose weight',
 *   'Mostly vegetarian',
 *   { monday: 'veg', tuesday: 'nonveg', ... }
 * );
 * ```
 */
export async function analyzeReports(
  files: FileList,
  goal: string,
  foodPref: string,
  dayPreferences: DayPreferences
): Promise<AnalyzeResponse> {
  const formData = new FormData();

  // Append all uploaded files
  // Backend currently only processes the first file
  // TODO: Support multiple file analysis
  Array.from(files).forEach((file) => {
    formData.append('files', file);
  });

  // Append meal plan parameters
  formData.append('goal', goal);
  formData.append('food_pref', foodPref);
  formData.append('day_preferences', JSON.stringify(dayPreferences));

  try {
    const response = await fetch(`${API_BASE}/analyze`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      throw new PlannerApiError(
        `Analysis failed: ${response.statusText}`,
        response.status,
        '/analyze'
      );
    }

    return response.json();
  } catch (error) {
    if (error instanceof PlannerApiError) {
      throw error;
    }
    throw new PlannerApiError(
      'Failed to connect to server. Please check your connection.',
      undefined,
      '/analyze'
    );
  }
}

/**
 * Download meal plan as a PDF file
 * 
 * WHAT IT DOES:
 * 1. Generates a meal plan on the backend
 * 2. Creates a beautifully formatted PDF
 * 3. Triggers browser download
 * 
 * NOTE: This function has a side effect (triggers download)
 * This is acceptable because downloading is inherently a side effect.
 * 
 * @param goal - User's health goal
 * @param foodPref - Overall food preference
 * @param dayPreferences - Per-day food preferences
 * 
 * @throws PlannerApiError if request fails
 * 
 * USAGE:
 * ```typescript
 * try {
 *   await downloadMealPlan('Lose weight', 'Vegetarian', dayPrefs);
 *   // Download started automatically
 * } catch (error) {
 *   // Handle error
 * }
 * ```
 */
export async function downloadMealPlan(
  goal: string,
  foodPref: string,
  dayPreferences: DayPreferences,
  plan?: WeeklyMealPlan // Optional plan if already generated
): Promise<void> {
  const formData = new FormData();
  formData.append('goal', goal);
  formData.append('food_pref', foodPref);
  formData.append('day_preferences', JSON.stringify(dayPreferences));
  
  if (plan) {
    formData.append('plan', JSON.stringify(plan));
  }

  try {
    const response = await fetch(`${API_BASE}/download-meal-plan`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      throw new PlannerApiError(
        `Download failed: ${response.statusText}`,
        response.status,
        '/download-meal-plan'
      );
    }

    // Convert response to downloadable blob
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);

    // Trigger browser download
    // This is a web-specific implementation
    // TODO: Abstract this for React Native (use different download mechanism)
    const safeGoal = goal ? goal.toLowerCase().replace(/[^a-z0-9]+/gi, '-').replace(/(^-|-$)/g, '') : 'keto';
    const filename = `personalized-keto-plan-${safeGoal || 'plan'}.pdf`;

    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();

    // Clean up blob URL to free memory
    window.URL.revokeObjectURL(url);
  } catch (error) {
    if (error instanceof PlannerApiError) {
      throw error;
    }
    throw new PlannerApiError(
      'Failed to download PDF. Please try again.',
      undefined,
      '/download-meal-plan'
    );
  }
}
