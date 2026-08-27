import { Request, Response, Router } from 'express';
import multer from 'multer';
import { extractCanonicalBloodMarkersFromPdf } from '../services/bloodMarkerService';
import { generateDeterministicKetoPlan } from '../services/mealPlanGenerator';
import { analyzeRecipeCoverage } from '../services/recipeCoverageService';
import { listValidatedRecipes } from '../services/recipeRepository';
import type {
  CanonicalDietType,
  CanonicalGoal,
  KetoUserProfile,
  Weekday,
} from '../types/ketoPlanning';

const router: Router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
});

const VALID_GOALS = new Set<CanonicalGoal>([
  'weight_loss',
  'weight_gain',
  'maintenance',
]);
const VALID_DIETS = new Set<CanonicalDietType>([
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

function parseJson(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

function parseProfile(value: unknown): KetoUserProfile | null {
  if (!value || typeof value !== 'object') return null;
  const source = value as Record<string, unknown>;
  const age = Number(source.age);
  const heightCm = Number(source.heightCm);
  const weightKg = Number(source.weightKg);
  const gender = source.gender;

  if (
    !Number.isFinite(age) || age < 18 || age > 120 ||
    !Number.isFinite(heightCm) || heightCm < 100 || heightCm > 250 ||
    !Number.isFinite(weightKg) || weightKg < 30 || weightKg > 350 ||
    (gender !== 'female' && gender !== 'male' && gender !== 'other')
  ) {
    return null;
  }

  return { age, heightCm, weightKg, gender };
}

function parseNonVegDays(value: unknown): Weekday[] {
  const parsed = parseJson(value);
  if (!Array.isArray(parsed)) return [];
  return [...new Set(parsed.filter((day): day is Weekday => VALID_WEEKDAYS.has(day)))] ;
}

function isPdf(file: Express.Multer.File): boolean {
  const hasPdfName = file.originalname.toLowerCase().endsWith('.pdf');
  const hasPdfMimeType = file.mimetype === 'application/pdf';
  const hasPdfSignature = file.buffer.subarray(0, 5).toString('ascii') === '%PDF-';
  return hasPdfName && hasPdfMimeType && hasPdfSignature;
}

router.post(
  '/analyze-keto',
  upload.single('file'),
  async (req: Request, res: Response) => {
    try {
      const file = req.file;
      if (!file) {
        res.status(400).json({ error: 'A blood report PDF is required.' });
        return;
      }
      if (!isPdf(file)) {
        res.status(415).json({ error: 'Blood report must be a valid PDF.' });
        return;
      }

      const profile = parseProfile(parseJson(req.body.profile));
      const goal = req.body.goal as CanonicalGoal;
      const dietType = req.body.diet_type as CanonicalDietType;
      const nonVegDays = parseNonVegDays(req.body.non_veg_days);

      if (!profile) {
        res.status(400).json({
          error: 'Profile values are missing or outside the supported range.',
        });
        return;
      }
      if (!VALID_GOALS.has(goal)) {
        res.status(400).json({ error: 'Choose a supported goal.' });
        return;
      }
      if (!VALID_DIETS.has(dietType)) {
        res.status(400).json({ error: 'Choose a supported diet.' });
        return;
      }

      const extraction = await extractCanonicalBloodMarkersFromPdf(file.buffer);
      if (!extraction.validation.readable) {
        res.status(422).json({
          error: extraction.validation.message || 'Blood report could not be read.',
          code: extraction.validation.code,
          blood_report_validation: extraction.validation,
        });
        return;
      }

      const markersConfirmed =
        req.body.markers_confirmed === 'true' || req.body.markers_confirmed === true;
      if (extraction.validation.requiresConfirmation && !markersConfirmed) {
        res.status(409).json({
          error: 'Confirm the extracted blood markers before generating this plan.',
          code: 'MARKER_CONFIRMATION_REQUIRED',
          requires_confirmation: true,
          markers: extraction.markers,
          report_hash: extraction.reportHash,
          blood_report_validation: extraction.validation,
        });
        return;
      }

      const planningInput = {
        profile,
        goal,
        dietType,
        nonVegDays: dietType === 'keto_non_vegetarian' ? nonVegDays : [],
        markers: extraction.markers,
      };
      const recipes = await listValidatedRecipes();
      const coverage = analyzeRecipeCoverage({ recipes, request: planningInput });
      if (coverage.missingMealTypes.length > 0) {
        res.status(422).json({
          error: `Bundled recipes have no eligible ${coverage.missingMealTypes.join(', ')} options for this diet.`,
          code: 'RECIPE_COVERAGE_GAP',
          missing_meal_types: coverage.missingMealTypes,
          coverage_warnings: coverage.warnings,
        });
        return;
      }

      const plan = await generateDeterministicKetoPlan(planningInput, recipes);
      res.setHeader('Cache-Control', 'no-store');
      res.json({
        markers: extraction.markers,
        report_hash: extraction.reportHash,
        coverage_warnings: coverage.warnings,
        blood_report_validation: extraction.validation,
        plan,
      });
    } catch (error) {
      console.error('Keto plan generation failed:', error);
      res.status(500).json({ error: 'Unable to generate the meal plan.' });
    }
  },
);

export default router;
