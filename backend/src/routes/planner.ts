/**
 * ==============================================================================
 * PLANNER ROUTES - API ENDPOINTS
 * ==============================================================================
 * 
 * Endpoints:
 * - POST /analyze - Analyze blood report & generate meal plan
 * - POST /download-meal-plan - Download meal plan as PDF
 * - GET /ai-status - Check AI feature availability
 * 
 * Note: These routes are mounted at both:
 * - /api/planner/* (new structure)
 * - /* (legacy, for backwards compatibility)
 * 
 * ==============================================================================
 */

import { Router, Request, Response } from 'express';
import multer from 'multer';
import { 
  parseBloodReport, 
  generateMealPlanPDF,
  generateMealPlan,
  analyzeAndSummarize,
  getAIStatus
} from '../services';
import { DayMeal, DayPreferences, FoodPreference, Goal } from '../types';

const router = Router();

// Multer config for file uploads (memory storage)
const upload = multer({ storage: multer.memoryStorage() });

// ============================================
// POST /analyze
// ============================================

/**
 * Analyze blood report and generate a 7-day meal plan.
 * 
 * Body (multipart/form-data):
 * - files: PDF file(s)
 * - goal: "Lose weight" | "Gain weight" | "Maintain weight"
 * - food_pref: "Mostly vegetarian" | "Includes eggs / meat"
 * - day_preferences: JSON string of per-day preferences
 * 
 * Response:
 * {
 *   summary: string[],
 *   plan: DayMeal[]
 * }
 */
router.post('/analyze', upload.array('files'), async (req: Request, res: Response) => {
  try {
    const files = req.files as Express.Multer.File[];
    const goal = (req.body.goal || 'Lose weight') as Goal;
    const foodPref = (req.body.food_pref || 'Mostly vegetarian') as FoodPreference;
    const dayPreferencesStr = req.body.day_preferences || '{}';

    // Parse day preferences
    let dayPreferences: DayPreferences = {};
    try {
      dayPreferences = JSON.parse(dayPreferencesStr);
    } catch {
      // Invalid JSON, use empty object
    }

    if (!files || files.length === 0) {
      res.status(400).json({
        error: 'Please upload a blood report PDF first.',
        code: 'REPORT_REQUIRED',
      });
      return;
    }

    const parsedReport = await parseBloodReport(files[0].buffer);

    if (!parsedReport.validation.isBloodReport) {
      res.status(422).json({
        error:
          parsedReport.validation.message ||
          'This is not a blood report. Please upload a blood report PDF to generate your meal plan.',
        code: parsedReport.validation.code || 'NOT_BLOOD_REPORT',
        validation: parsedReport.validation,
      });
      return;
    }

    const { labResults } = parsedReport;

    // Generate summary and plan
    const summary = await analyzeAndSummarize(labResults);
    const plan = generateMealPlan(foodPref, dayPreferences, labResults, goal);

    res.json({
      summary,
      plan,
      labResults,
      bloodReportValidation: parsedReport.validation,
    });
  } catch (error) {
    console.error('Analyze error:', error);
    res.status(500).json({ error: 'Failed to analyze report' });
  }
});

// ============================================
// POST /download-meal-plan
// ============================================

/**
 * Generate and download meal plan as PDF.
 * 
 * Body (form-data):
 * - goal: string
 * - food_pref: string
 * - day_preferences: JSON string
 * - plan: JSON string (optional, from frontend)
 * 
 * Response: PDF file stream
 */
router.post('/download-meal-plan', upload.none(), async (req: Request, res: Response) => {
  try {
    const goal = req.body.goal || 'Lose weight';
    const foodPref = (req.body.food_pref || 'Mostly vegetarian') as FoodPreference;
    const dayPreferencesInput = req.body.day_preferences;
    const existingPlanInput = req.body.plan;

    let dayPreferences: DayPreferences = {};
    if (typeof dayPreferencesInput === 'string') {
      try {
        dayPreferences = JSON.parse(dayPreferencesInput);
      } catch {
        dayPreferences = {};
      }
    } else if (dayPreferencesInput && typeof dayPreferencesInput === 'object') {
      dayPreferences = dayPreferencesInput as DayPreferences;
    }

    // Use existing plan if provided (preserving analysis results), 
    // otherwise generate a fresh one
    let plan: DayMeal[];
    if (existingPlanInput) {
      if (Array.isArray(existingPlanInput)) {
        plan = existingPlanInput as DayMeal[];
      } else if (typeof existingPlanInput === 'string') {
        try {
          const parsedPlan = JSON.parse(existingPlanInput) as unknown;
          plan = Array.isArray(parsedPlan)
            ? (parsedPlan as DayMeal[])
            : generateMealPlan(foodPref, dayPreferences);
        } catch {
          plan = generateMealPlan(foodPref, dayPreferences);
        }
      } else {
        plan = generateMealPlan(foodPref, dayPreferences);
      }
    } else {
      plan = generateMealPlan(foodPref, dayPreferences);
    }

    // Generate PDF
    const pdfBuffer = await generateMealPlanPDF({ plan, goal, foodPref });

    // Send PDF
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename=weekly_meal_plan.pdf');
    res.send(pdfBuffer);
  } catch (error) {
    console.error('PDF generation error:', error);
    res.status(500).json({ error: 'Failed to generate PDF' });
  }
});

// ============================================
// GET /ai-status
// ============================================

/**
 * Check AI feature availability.
 * 
 * Useful for frontend to know what features to show.
 * 
 * Response:
 * {
 *   isConfigured: boolean,
 *   provider: string,
 *   features: { ... }
 * }
 */
router.get('/ai-status', (_req: Request, res: Response) => {
  res.json(getAIStatus());
});

export default router;
