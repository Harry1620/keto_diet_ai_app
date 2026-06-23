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
  getAIStatus,
  generateDeterministicKetoPlan,
  extractCanonicalBloodMarkersFromPdf,
  persistKetoPlanResult,
  fetchGeneratedKetoPlan,
  fetchMarkersForGeneratedPlan,
  generateKetoPlanReportPDF,
  recordPdfExport,
} from '../services';
import { DayMeal, DayPreferences, FoodPreference, Goal } from '../types';
import { requireAuth } from '../middleware/auth';
import {
  CanonicalBloodMarkers,
  CanonicalDietType,
  CanonicalGoal,
  KetoUserProfile,
  Weekday,
} from '../types/ketoPlanning';

const router = Router();

// Multer config for file uploads (memory storage)
const upload = multer({ storage: multer.memoryStorage() });

const VALID_CANONICAL_GOALS = new Set<CanonicalGoal>([
  'weight_loss',
  'weight_gain',
  'maintenance',
]);

const VALID_CANONICAL_DIETS = new Set<CanonicalDietType>([
  'keto_vegetarian',
  'keto_vegan',
  'keto_non_vegetarian',
]);

const VALID_WEEKDAYS = new Set<Weekday>([
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
]);

function numberOrNull(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function parseCanonicalMarkers(value: unknown): CanonicalBloodMarkers {
  const source =
    value && typeof value === 'object'
      ? (value as Record<string, unknown>)
      : {};

  return {
    vitamin_d: numberOrNull(source.vitamin_d),
    vitamin_b12: numberOrNull(source.vitamin_b12),
    hba1c: numberOrNull(source.hba1c),
    fasting_glucose: numberOrNull(source.fasting_glucose),
    hdl: numberOrNull(source.hdl),
    ldl: numberOrNull(source.ldl),
    triglycerides: numberOrNull(source.triglycerides),
    hemoglobin: numberOrNull(source.hemoglobin),
    ferritin: numberOrNull(source.ferritin),
    crp: numberOrNull(source.crp),
  };
}

function parseProfile(value: unknown): KetoUserProfile | null {
  if (!value || typeof value !== 'object') return null;
  const source = value as Record<string, unknown>;
  const gender = source.gender;
  const profile = {
    age: numberOrNull(source.age),
    gender:
      gender === 'male' || gender === 'female' || gender === 'other'
        ? gender
        : null,
    heightCm: numberOrNull(source.heightCm),
    weightKg: numberOrNull(source.weightKg),
  };

  if (
    profile.age === null ||
    profile.gender === null ||
    profile.heightCm === null ||
    profile.weightKg === null
  ) {
    return null;
  }

  return profile as KetoUserProfile;
}

function parseNonVegDays(value: unknown): Weekday[] {
  if (!Array.isArray(value)) return [];
  return value.filter((day): day is Weekday => VALID_WEEKDAYS.has(day));
}

function parseJsonFormField(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

function parseSnakeDietType(value: unknown): CanonicalDietType | null {
  if (typeof value !== 'string') return null;
  if (VALID_CANONICAL_DIETS.has(value as CanonicalDietType)) {
    return value as CanonicalDietType;
  }
  return null;
}

function getOptionalText(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

// ============================================
// POST /analyze
// ============================================

router.post('/generate-keto-plan', requireAuth, async (req: Request, res: Response) => {
  try {
    const goal = req.body.goal as CanonicalGoal;
    const dietType = req.body.dietType as CanonicalDietType;
    const profile = parseProfile(req.body.profile);

    if (!VALID_CANONICAL_GOALS.has(goal)) {
      res.status(400).json({ error: 'Invalid canonical goal' });
      return;
    }

    if (!VALID_CANONICAL_DIETS.has(dietType)) {
      res.status(400).json({ error: 'Invalid canonical diet type' });
      return;
    }

    if (!profile) {
      res.status(400).json({
        error:
          'Profile must include numeric age, heightCm, weightKg and gender male/female/other',
      });
      return;
    }

    const generatedPlan = await generateDeterministicKetoPlan({
      profile,
      goal,
      dietType,
      nonVegDays: parseNonVegDays(req.body.nonVegDays),
      markers: parseCanonicalMarkers(req.body.markers),
    });

    res.json(generatedPlan);
  } catch (error) {
    console.error('Canonical keto plan generation error:', error);
    res.status(500).json({ error: 'Failed to generate keto plan' });
  }
});

router.post(
  '/analyze-keto',
  requireAuth,
  upload.single('file'),
  async (req: Request, res: Response) => {
    try {
      const file = req.file;
      if (!file) {
        res.status(400).json({ error: 'A digital blood report PDF is required.' });
        return;
      }

      const profile = parseProfile(parseJsonFormField(req.body.profile));
      const goal = req.body.goal as CanonicalGoal;
      const dietType = parseSnakeDietType(req.body.diet_type);
      const nonVegDays = parseNonVegDays(
        parseJsonFormField(req.body.non_veg_days),
      );

      if (!VALID_CANONICAL_GOALS.has(goal)) {
        res.status(400).json({ error: 'Invalid canonical goal' });
        return;
      }

      if (!dietType) {
        res.status(400).json({ error: 'Invalid canonical diet type' });
        return;
      }

      if (!profile) {
        res.status(400).json({
          error:
            'Profile must include numeric age, heightCm, weightKg and gender male/female/other',
        });
        return;
      }

      const extraction = await extractCanonicalBloodMarkersFromPdf(file.buffer);
      if (!extraction.validation.readable) {
        res.status(422).json({
          error:
            extraction.validation.message ||
            'Unable to extract supported blood markers from this report.',
          code: extraction.validation.code,
          validation: extraction.validation,
        });
        return;
      }

      const generatedPlan = await generateDeterministicKetoPlan({
        profile,
        goal,
        dietType,
        nonVegDays,
        markers: extraction.markers,
      });

      const persistence = await persistKetoPlanResult({
        ownership: {
          userId: req.user!.id,
          organizationId: getOptionalText(req.body.organization_id),
          workspaceId: getOptionalText(req.body.workspace_id),
          clientId: getOptionalText(req.body.client_id),
        },
        reportHash: extraction.reportHash,
        markers: extraction.markers,
        markerValidation: extraction.validation,
        profile,
        goal,
        dietType,
        nonVegDays,
        generatedPlan,
      });

      res.json({
        marker_result_id: persistence.markerResultId,
        generated_plan_id: persistence.generatedPlanId,
        persistence: {
          persisted: persistence.persisted,
          skipped_reason: persistence.skippedReason,
        },
        markers: extraction.markers,
        report_hash: extraction.reportHash,
        conditions: generatedPlan.conditions,
        targets: generatedPlan.targets,
        plan: generatedPlan.plan,
        validation: generatedPlan.validation,
        blood_report_validation: extraction.validation,
      });
    } catch (error) {
      console.error('Canonical keto analysis error:', error);
      res.status(500).json({ error: 'Failed to analyze keto report' });
    }
  },
);

router.get('/plans/:planId', requireAuth, async (req: Request, res: Response) => {
  try {
    const storedPlan = await fetchGeneratedKetoPlan(
      req.params.planId,
      req.user!.id,
    );

    if (!storedPlan) {
      res.status(404).json({ error: 'Generated plan not found' });
      return;
    }

    res.json({
      generated_plan_id: storedPlan.id,
      marker_result_id: storedPlan.marker_result_id,
      profile: storedPlan.profile,
      goal: storedPlan.goal,
      diet_type: storedPlan.diet_type,
      non_veg_days: storedPlan.non_veg_days,
      targets: storedPlan.targets,
      conditions: storedPlan.conditions,
      plan: storedPlan.plan,
      validation: storedPlan.validation,
      created_at: storedPlan.created_at,
    });
  } catch (error) {
    console.error('Generated plan lookup error:', error);
    res.status(500).json({ error: 'Failed to load generated plan' });
  }
});

router.post('/plans/:planId/pdf', requireAuth, async (req: Request, res: Response) => {
  try {
    const storedPlan = await fetchGeneratedKetoPlan(
      req.params.planId,
      req.user!.id,
    );

    if (!storedPlan) {
      res.status(404).json({ error: 'Generated plan not found' });
      return;
    }

    const markers = await fetchMarkersForGeneratedPlan(
      storedPlan.marker_result_id,
    );
    const pdfBuffer = await generateKetoPlanReportPDF({
      storedPlan,
      markers,
    });
    const filename = `keto-plan-${storedPlan.id}.pdf`;
    const exportRecord = await recordPdfExport({
      storedPlan,
      filename,
      metadata: {
        byteLength: pdfBuffer.byteLength,
        source: 'api',
      },
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('X-PDF-Export-Persisted', String(exportRecord.persisted));
    if (exportRecord.exportId) {
      res.setHeader('X-PDF-Export-Id', exportRecord.exportId);
    }
    res.send(pdfBuffer);
  } catch (error) {
    console.error('Keto PDF export error:', error);
    res.status(500).json({ error: 'Failed to generate keto plan PDF' });
  }
});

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
