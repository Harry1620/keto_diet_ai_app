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
  getAIStatus,
  generateDeterministicKetoPlan,
  extractCanonicalBloodMarkersFromPdf,
  fetchGeneratedKetoPlan,
  fetchMarkersForGeneratedPlan,
  generateKetoPlanReportPDF,
  recordPdfExport,
  fetchPdfExport,
  analyzeRecipeCoverage,
  generateClaudePlan,
  persistDualKetoPlanResult,
  retrievePlanningKnowledgeContext,
  getClaudeConfiguration,
  getOrganizationRecipeCoverage,
} from '../services';
import { requireAuth } from '../middleware/auth';
import {
  CanonicalDietType,
  CanonicalGoal,
  KetoUserProfile,
  Weekday,
} from '../types/ketoPlanning';
import { assertPlannerOwnership } from '../services/tenantAccessService';
import {
  getTenantContext,
  hasTenantPermission,
} from '../services/tenantAccessService';
import {
  editPlanDraftOperations,
  listPlansForContext,
  regeneratePlanDraft,
  regeneratePlanMeal,
  releasePlan,
  savePlanMealAsRecipe,
} from '../services/planWorkflowService';
import { PlanVersionConflictError } from '../services/planWorkflowService';
import {
  listReplacementRecipes,
  listValidatedRecipes,
  VaultUnavailableError,
} from '../services/recipeRepository';
import { isRecipeAllowedForDiet } from '../services/mealPlanGenerator';
import { supabaseAdmin } from '../config/supabase';

const router = Router();

// Multer config for file uploads (memory storage)
const upload = multer({ storage: multer.memoryStorage() });

async function auditClinicalPlan(
  action: 'patient_plan_viewed' | 'patient_plan_exported',
  plan: { id: string; organization_id: string | null; client_id: string | null },
  actorUserId: string,
) {
  if (!plan.organization_id || !plan.client_id) return;
  const { error } = await supabaseAdmin.from('audit_logs').insert({
    organization_id: plan.organization_id,
    actor_user_id: actorUserId,
    action,
    target_type: 'generated_plan',
    target_id: plan.id,
    metadata: { clientId: plan.client_id },
  });
  if (error) console.error('Unable to record plan audit event:', error.message);
}

function legacyPlannerDisabled(_req: Request, res: Response) {
  res.status(410).json({
    code: 'LEGACY_PLANNER_DISABLED',
    error: 'Use the client Plan Studio and vault-backed dual-plan pipeline.',
  });
}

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

router.post('/generate-keto-plan', requireAuth, legacyPlannerDisabled);

router.post('/demo-keto', requireAuth, async (req: Request, res: Response) => {
  try {
    const goal = req.body.goal as CanonicalGoal;
    const dietType = parseSnakeDietType(req.body.diet_type);
    if (!VALID_CANONICAL_GOALS.has(goal) || !dietType) {
      res.status(400).json({ error: 'A valid goal and diet type are required.' });
      return;
    }

    const profile: KetoUserProfile = {
      age: 38,
      gender: 'female',
      heightCm: 168,
      weightKg: 74,
    };
    const markers = {
      vitamin_d: 24,
      vitamin_b12: 410,
      hba1c: 5.8,
      fasting_glucose: 103,
      hdl: 48,
      ldl: 118,
      triglycerides: 132,
      hemoglobin: 13.2,
      ferritin: 46,
      crp: 1.1,
    };
    const nonVegDays: Weekday[] =
      dietType === 'keto_non_vegetarian'
        ? ['tuesday', 'thursday', 'saturday']
        : [];
    const planningInput = {
      organizationId: null,
      profile,
      goal,
      dietType,
      nonVegDays,
      markers,
    };
    const recipes = await listValidatedRecipes(null);
    const coverage = analyzeRecipeCoverage({ recipes, request: planningInput });
    if (coverage.missingMealTypes.length > 0) {
      res.status(422).json({
        error: `The demo vault has no eligible ${coverage.missingMealTypes.join(', ')} recipes.`,
        code: 'DEMO_COVERAGE_GAP',
        missing_meal_types: coverage.missingMealTypes,
      });
      return;
    }

    const generated = await generateDeterministicKetoPlan(
      planningInput,
      recipes,
    );
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      demo: true,
      syntheticProfile: profile,
      syntheticMarkers: markers,
      plan: {
        marker_result_id: null,
        profile,
        goal,
        diet_type: dietType,
        non_veg_days: nonVegDays,
        ...generated,
        status: 'draft',
        version: 1,
        recommendations:
          'Demo only: review the generated meals and validation output. Do not use this synthetic plan for clinical care.',
        recommended_foods: [],
        foods_to_avoid: [],
        override_reason: null,
        released_at: null,
        created_at: new Date().toISOString(),
        generation_group_id: 'demo',
        plan_variant: 'vault',
        generation_status: 'ready',
        generation_metadata: {
          coverage_warnings: coverage.warnings,
          demo: true,
        },
        selected_for_release: false,
      },
    });
  } catch (error) {
    console.error('Demo keto plan generation failed:', error);
    if (error instanceof VaultUnavailableError) {
      res.status(503).json({ code: error.code, error: error.message });
      return;
    }
    res.status(500).json({ error: 'Unable to generate the demo plan.' });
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
        res.status(400).json({ error: 'A blood report PDF is required.' });
        return;
      }

      const profile = parseProfile(parseJsonFormField(req.body.profile));
      const goal = req.body.goal as CanonicalGoal;
      const dietType = parseSnakeDietType(req.body.diet_type);
      const nonVegDays = parseNonVegDays(
        parseJsonFormField(req.body.non_veg_days),
      );
      const organizationId = getOptionalText(req.body.organization_id);
      const workspaceId = getOptionalText(req.body.workspace_id);
      const clientId = getOptionalText(req.body.client_id);

      await assertPlannerOwnership({
        organizationId,
        workspaceId,
        clientId,
        userId: req.user!.id,
      });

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
      const markersConfirmed =
        req.body.markers_confirmed === 'true' ||
        req.body.markers_confirmed === true;
      if (
        extraction.validation.requiresConfirmation &&
        !markersConfirmed
      ) {
        res.status(409).json({
          error:
            'Review and confirm the extracted blood markers before generating this plan.',
          code: 'MARKER_CONFIRMATION_REQUIRED',
          requires_confirmation: true,
          markers: extraction.markers,
          report_hash: extraction.reportHash,
          blood_report_validation: extraction.validation,
        });
        return;
      }

      const planningInput = {
        organizationId,
        profile,
        goal,
        dietType,
        nonVegDays,
        markers: extraction.markers,
      };
      const publishedRecipes = await listValidatedRecipes(organizationId);
      const coverage = analyzeRecipeCoverage({
        recipes: publishedRecipes,
        request: planningInput,
      });
      if (coverage.missingMealTypes.length > 0) {
        const detailedCoverage = organizationId
          ? await getOrganizationRecipeCoverage({
              organizationId,
              dietType,
              minimumPerMealType: 4,
            })
          : null;
        res.status(422).json({
          error: `The approved vault has no eligible ${coverage.missingMealTypes.join(', ')} recipes.`,
          code: 'KNOWLEDGE_COVERAGE_GAP',
          coverage_warnings: coverage.warnings,
          missing_meal_types: coverage.missingMealTypes,
          ai_recipe_generation_available: Boolean(
            organizationId && getClaudeConfiguration().isConfigured,
          ),
          coverage: detailedCoverage?.mealTypes ?? null,
        });
        return;
      }

      const generatedPlan = await generateDeterministicKetoPlan(
        planningInput,
        publishedRecipes,
      );
      const knowledgeContext = await retrievePlanningKnowledgeContext({
        organizationId,
        terms: [goal, dietType, ...generatedPlan.conditions],
      });
      const aiResult = await generateClaudePlan({
        request: planningInput,
        vaultPlan: generatedPlan,
        publishedRecipes,
        coverageWarnings: coverage.warnings,
        knowledgeContext,
      });

      const persistence = await persistDualKetoPlanResult({
        ownership: {
          userId: req.user!.id,
          organizationId,
          workspaceId,
          clientId,
        },
        reportHash: extraction.reportHash,
        report: {
          buffer: file.buffer,
          originalFilename: file.originalname,
          mimeType: file.mimetype,
        },
        markers: extraction.markers,
        markerValidation: extraction.validation,
        profile,
        goal,
        dietType,
        nonVegDays,
        vaultPlan: generatedPlan,
        coverageWarnings: coverage.warnings,
        aiResult,
      });

      res.json({
        generationGroupId: persistence.generationGroupId,
        marker_result_id: persistence.markerResultId,
        blood_report_id: persistence.bloodReportId,
        markers: extraction.markers,
        report_hash: extraction.reportHash,
        conditions: generatedPlan.conditions,
        targets: generatedPlan.targets,
        vaultPlan: {
          status: 'ready',
          planId: persistence.vaultPlanId,
          plan: generatedPlan,
          coverageWarnings: coverage.warnings,
        },
        aiPlan: {
          status: aiResult.status,
          planId: persistence.aiPlanId,
          ...(aiResult.plan ? { plan: aiResult.plan } : {}),
          draftRecipeIds: persistence.draftRecipeIds,
          ...(aiResult.error ? { error: aiResult.error } : {}),
        },
        // Compatibility fields keep older clients on the dependable vault plan.
        generated_plan_id: persistence.vaultPlanId,
        plan: generatedPlan.plan,
        validation: generatedPlan.validation,
        blood_report_validation: extraction.validation,
      });
    } catch (error) {
      console.error('Canonical keto analysis error:', error);
      if (error instanceof VaultUnavailableError) {
        res.status(503).json({ code: error.code, error: error.message });
        return;
      }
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

    void auditClinicalPlan('patient_plan_viewed', storedPlan, req.user!.id);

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
      status: storedPlan.status,
      version: storedPlan.version,
      generation_group_id: storedPlan.generation_group_id,
      plan_variant: storedPlan.plan_variant,
      generation_status: storedPlan.generation_status,
      generation_metadata: storedPlan.generation_metadata,
      selected_for_release: storedPlan.selected_for_release,
      recommendations: storedPlan.recommendations,
      recommended_foods: storedPlan.recommended_foods,
      foods_to_avoid: storedPlan.foods_to_avoid,
      override_reason: storedPlan.override_reason,
      released_at: storedPlan.released_at,
      created_at: storedPlan.created_at,
    });
  } catch (error) {
    console.error('Generated plan lookup error:', error);
    res.status(500).json({ error: 'Failed to load generated plan' });
  }
});

router.get('/plans', requireAuth, async (req: Request, res: Response) => {
  try {
    const plans = await listPlansForContext({
      userId: req.user!.id,
      organizationId: getOptionalText(req.query.organization_id),
      clientId: getOptionalText(req.query.client_id),
    });
    res.json(plans);
  } catch (error) {
    res.status(403).json({
      error: error instanceof Error ? error.message : 'Unable to load plans.',
    });
  }
});

router.get('/plans/:planId/replacements', requireAuth, async (req, res) => {
  try {
    const storedPlan = await fetchGeneratedKetoPlan(
      req.params.planId,
      req.user!.id,
    );
    if (!storedPlan) {
      res.status(404).json({ error: 'Generated plan not found' });
      return;
    }
    const day = req.query.day as Weekday;
    const mealType = req.query.meal_type;
    if (!VALID_WEEKDAYS.has(day) || !['breakfast', 'lunch', 'snack', 'dinner'].includes(String(mealType))) {
      res.status(400).json({ error: 'Valid day and meal_type are required.' });
      return;
    }
    const includeDrafts =
      storedPlan.plan_variant === 'ai' && req.query.include_drafts === 'true';
    const search = String(req.query.search ?? '').trim().toLowerCase();
    const supports = String(req.query.supports ?? '')
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean);
    const limit = Math.max(1, Math.min(Number(req.query.limit) || 50, 100));
    const offset = Math.max(0, Number.parseInt(String(req.query.cursor ?? '0'), 10) || 0);
    const matchingRecipes = (await listReplacementRecipes({
      organizationId: storedPlan.organization_id,
      includeDrafts,
    }))
      .filter((recipe) => recipe.mealType === mealType)
      .filter((recipe) =>
        isRecipeAllowedForDiet(
          recipe,
          storedPlan.diet_type,
          day,
          storedPlan.non_veg_days,
        ),
      )
      .filter((recipe) => !search || recipe.title.toLowerCase().includes(search))
      .filter((recipe) =>
        supports.length === 0 || supports.some((value) => recipe.supports.includes(value)),
      );
    const recipes = matchingRecipes.slice(offset, offset + limit);
    const nextCursor =
      offset + recipes.length < matchingRecipes.length
        ? String(offset + recipes.length)
        : null;
    res.json({ items: recipes, nextCursor });
  } catch (error) {
    res.status(400).json({
      error: error instanceof Error ? error.message : 'Unable to load replacements.',
    });
  }
});

router.get('/recipes', requireAuth, async (req: Request, res: Response) => {
  try {
    const organizationId = getOptionalText(req.query.organization_id);
    const dietType = parseSnakeDietType(req.query.diet_type);
    const day = req.query.day as Weekday;
    const nonVegDays = parseNonVegDays(
      parseJsonFormField(req.query.non_veg_days),
    );
    if (!dietType || !VALID_WEEKDAYS.has(day)) {
      res.status(400).json({ error: 'Valid diet_type and day are required.' });
      return;
    }
    if (organizationId) {
      const tenant = await getTenantContext(organizationId, req.user!.id);
      if (!tenant || !hasTenantPermission(tenant.role, 'recipes:read')) {
        res.status(403).json({ error: 'Organization recipe access denied.' });
        return;
      }
    }
    const recipes = (await listValidatedRecipes(organizationId)).filter(
      (recipe) =>
        isRecipeAllowedForDiet(recipe, dietType, day, nonVegDays),
    );
    res.json(recipes);
  } catch (error) {
    console.error('Planner recipe lookup failed:', error);
    res.status(500).json({ error: 'Unable to load replacement recipes.' });
  }
});

router.patch('/plans/:planId/draft', requireAuth, async (req, res) => {
  try {
    if (!Array.isArray(req.body.mealChanges)) {
      res.status(400).json({
        error: 'Operation-based mealChanges are required.',
        code: 'PLAN_OPERATIONS_REQUIRED',
      });
      return;
    }
    const plan = await editPlanDraftOperations({
      planId: req.params.planId,
      userId: req.user!.id,
      expectedVersion: Number(req.body.expectedVersion),
      mealChanges: req.body.mealChanges,
      recommendations:
        typeof req.body.recommendations === 'string'
          ? req.body.recommendations
          : undefined,
      recommendedFoods: Array.isArray(req.body.recommendedFoods)
        ? req.body.recommendedFoods
        : undefined,
      foodsToAvoid: Array.isArray(req.body.foodsToAvoid)
        ? req.body.foodsToAvoid
        : undefined,
    });
    res.status(201).json(plan);
  } catch (error) {
    const status = error instanceof PlanVersionConflictError ? 409 : 400;
    res.status(status).json({
      error: error instanceof Error ? error.message : 'Unable to edit plan.',
      ...(error instanceof PlanVersionConflictError ? { code: error.code } : {}),
    });
  }
});

router.post('/plans/:planId/regenerate', requireAuth, async (req, res) => {
  try {
    const plan = await regeneratePlanDraft(req.params.planId, req.user!.id);
    res.status(201).json(plan);
  } catch (error) {
    res.status(400).json({
      error:
        error instanceof Error ? error.message : 'Unable to regenerate plan.',
    });
  }
});

router.post(
  '/plans/:planId/meals/:day/:mealType/regenerate',
  requireAuth,
  async (req, res) => {
    try {
      const day = req.params.day as Weekday;
      const mealType = req.params.mealType;
      if (
        !VALID_WEEKDAYS.has(day) ||
        !['breakfast', 'lunch', 'snack', 'dinner'].includes(mealType)
      ) {
        res.status(400).json({ error: 'Invalid day or meal type.' });
        return;
      }
      const plan = await regeneratePlanMeal({
        planId: req.params.planId,
        userId: req.user!.id,
        day,
        mealType: mealType as 'breakfast' | 'lunch' | 'snack' | 'dinner',
        expectedVersion: Number(req.body.expectedVersion),
      });
      res.status(201).json(plan);
    } catch (error) {
      const status = error instanceof PlanVersionConflictError ? 409 : 400;
      res.status(status).json({
        error: error instanceof Error ? error.message : 'Unable to regenerate meal.',
        ...(error instanceof PlanVersionConflictError ? { code: error.code } : {}),
      });
    }
  },
);

router.post('/plans/:planId/release', requireAuth, async (req, res) => {
  try {
    const plan = await releasePlan({
      planId: req.params.planId,
      userId: req.user!.id,
      overrideReason: getOptionalText(req.body.override_reason),
      warningsAcknowledged: req.body.warnings_acknowledged === true,
    });
    res.json(plan);
  } catch (error) {
    res.status(400).json({
      error: error instanceof Error ? error.message : 'Unable to release plan.',
    });
  }
});

router.post('/plans/:planId/save-meal-as-recipe', requireAuth, async (req, res) => {
  try {
    const mealType = req.body.meal_type;
    if (!['breakfast', 'lunch', 'snack', 'dinner'].includes(mealType)) {
      res.status(400).json({ error: 'Invalid meal type.' });
      return;
    }
    const recipeId = await savePlanMealAsRecipe({
      planId: req.params.planId,
      userId: req.user!.id,
      day: String(req.body.day),
      mealType,
    });
    res.status(201).json({ recipe_id: recipeId });
  } catch (error) {
    res.status(400).json({
      error:
        error instanceof Error ? error.message : 'Unable to save plan meal.',
    });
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

    if (
      storedPlan.status !== 'released' ||
      storedPlan.selected_for_release !== true
    ) {
      res.status(409).json({
        error: 'Release and select this plan before generating its client PDF.',
        code: 'PLAN_NOT_SELECTED_FOR_RELEASE',
      });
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
      pdfBuffer,
      metadata: {
        byteLength: pdfBuffer.byteLength,
        source: 'api',
      },
    });
    void auditClinicalPlan('patient_plan_exported', storedPlan, req.user!.id);

    if (req.query.delivery === 'signed') {
      res.json({
        export_id: exportRecord.exportId,
        filename,
        signed_url: exportRecord.signedUrl ?? null,
        expires_in_seconds: exportRecord.signedUrl ? 900 : null,
      });
      return;
    }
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

router.get(
  '/plans/:planId/pdf/:exportId',
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const exported = await fetchPdfExport({
        planId: req.params.planId,
        exportId: req.params.exportId,
        userId: req.user!.id,
      });
      if (!exported) {
        res.status(404).json({ error: 'PDF export not found' });
        return;
      }
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${exported.filename}"`,
      );
      res.send(exported.buffer);
    } catch (error) {
      console.error('Stored PDF export download failed:', error);
      res.status(500).json({ error: 'Failed to download PDF export' });
    }
  },
);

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
router.post('/analyze', requireAuth, legacyPlannerDisabled);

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
router.post('/download-meal-plan', requireAuth, legacyPlannerDisabled);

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
