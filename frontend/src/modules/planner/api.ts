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
const API_BASE = (import.meta.env.VITE_API_URL || '').trim();
const PDF_CACHE_TTL_MS = 15 * 60 * 1000;
const PDF_CACHE_MAX_ENTRIES = 6;

interface CachedPdf {
  blob: Blob;
  createdAt: number;
}

const pdfCache = new Map<string, CachedPdf>();
const pdfCacheOrder: string[] = [];

/**
 * Custom error class for API errors
 * Provides structured error information
 */
export class PlannerApiError extends Error {
  statusCode?: number;
  endpoint?: string;
  code?: string;

  constructor(
    message: string,
    statusCode?: number,
    endpoint?: string,
    code?: string,
  ) {
    super(message);
    this.name = 'PlannerApiError';
    this.statusCode = statusCode;
    this.endpoint = endpoint;
    this.code = code;
  }
}

function buildPdfCacheKey(
  goal: string,
  foodPref: string,
  dayPreferences: DayPreferences,
  plan?: WeeklyMealPlan,
): string {
  const dayPrefs = JSON.stringify(dayPreferences || {});
  const planData = plan ? JSON.stringify(plan) : '';
  return `${goal}__${foodPref}__${dayPrefs}__${planData}`;
}

function makePdfFilename(goal: string): string {
  const safeGoal = goal
    ? goal.toLowerCase().replace(/[^a-z0-9]+/gi, '-').replace(/(^-|-$)/g, '')
    : 'keto';
  return `personalized-keto-plan-${safeGoal || 'plan'}.pdf`;
}

function triggerPdfDownload(blob: Blob, filename: string): void {
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}

function getCachedPdf(cacheKey: string): Blob | null {
  const cached = pdfCache.get(cacheKey);
  if (!cached) return null;

  const isExpired = Date.now() - cached.createdAt > PDF_CACHE_TTL_MS;
  if (isExpired) {
    pdfCache.delete(cacheKey);
    const idx = pdfCacheOrder.indexOf(cacheKey);
    if (idx >= 0) pdfCacheOrder.splice(idx, 1);
    return null;
  }

  return cached.blob;
}

function setCachedPdf(cacheKey: string, blob: Blob): void {
  if (!pdfCache.has(cacheKey)) {
    pdfCacheOrder.push(cacheKey);
  }

  pdfCache.set(cacheKey, { blob, createdAt: Date.now() });

  while (pdfCacheOrder.length > PDF_CACHE_MAX_ENTRIES) {
    const oldest = pdfCacheOrder.shift();
    if (oldest) pdfCache.delete(oldest);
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
    const response = await fetch(`${API_BASE}/api/planner/analyze`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const errorBody = await response.json().catch(() => null);

      throw new PlannerApiError(
        errorBody?.error || `Analysis failed: ${response.statusText}`,
        response.status,
        '/analyze',
        errorBody?.code,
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
  const cacheKey = buildPdfCacheKey(goal, foodPref, dayPreferences, plan);
  const filename = makePdfFilename(goal);

  const cachedBlob = getCachedPdf(cacheKey);
  if (cachedBlob) {
    triggerPdfDownload(cachedBlob, filename);
    return;
  }

  const payload = {
    goal,
    food_pref: foodPref,
    day_preferences: dayPreferences,
    plan: plan ?? null,
  };

  try {
    const response = await fetch(`${API_BASE}/api/planner/download-meal-plan`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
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
    setCachedPdf(cacheKey, blob);
    triggerPdfDownload(blob, filename);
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
