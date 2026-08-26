import { Router, Request, Response } from 'express';
import {
  AthleteProfile,
  AthleteType,
  PerformanceCheckIn,
  RecoveryRating,
  SportsGoal,
  SportsStats,
  TrainingIntensity,
  WeeklySportsScore,
} from '../types';
import { generateSportsScore } from '../services/sportsIntelligenceService';

const router: Router = Router();
const DEFAULT_USER_ID = 'local-user';

// MVP beta storage: goals and readiness snapshots are intentionally
// process-local and may reset between deployments.
let goalsStore: SportsGoal[] = [
  { id: 'g1', title: 'Cardio minutes', target: 180, unit: 'min', current: 120 },
  { id: 'g2', title: 'Strength sessions', target: 4, unit: 'sessions', current: 2 },
  { id: 'g3', title: 'Mobility days', target: 3, unit: 'days', current: 1 },
];

const statsStore: SportsStats = {
  weeklyMinutes: 245,
  calories: 1850,
  sessions: 5,
  pr: '5K in 26:40',
};

let athleteProfileStore: AthleteProfile = {
  userId: DEFAULT_USER_ID,
  athleteType: 'general',
  weeklyTrainingGoalHours: 4,
};

let checkInsStore: PerformanceCheckIn[] = [];
let weeklyScoresStore: WeeklySportsScore[] = [];

type ParsedCheckInResult =
  | { valid: true; checkIn: PerformanceCheckIn }
  | { valid: false; errors: string[] };

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function parseTrainingIntensity(value: unknown, errors: string[]): TrainingIntensity {
  if (!isFiniteNumber(value) || value < 1 || value > 5) {
    errors.push('trainingIntensity must be between 1 and 5');
    return 3;
  }
  return value as TrainingIntensity;
}

function parseRecoveryRating(fieldName: string, value: unknown, errors: string[]): RecoveryRating {
  if (!isFiniteNumber(value) || value < 1 || value > 5) {
    errors.push(`${fieldName} must be between 1 and 5`);
    return 3;
  }
  return value as RecoveryRating;
}

function parseAthleteType(value: unknown): AthleteType {
  if (value === 'general' || value === 'strength' || value === 'endurance') {
    return value;
  }
  return athleteProfileStore.athleteType;
}

function parseWeekStart(value: unknown): string {
  if (typeof value === 'string' && value.trim()) return value;
  const now = new Date();
  const day = now.getUTCDay() || 7;
  now.setUTCDate(now.getUTCDate() - day + 1);
  now.setUTCHours(0, 0, 0, 0);
  return now.toISOString().slice(0, 10);
}

function parsePerformanceCheckIn(payload: unknown): ParsedCheckInResult {
  const body = payload as Record<string, unknown>;
  const errors: string[] = [];

  const trainingIntensity = parseTrainingIntensity(body.trainingIntensity, errors);
  const weeklyTrainingHours = isFiniteNumber(body.weeklyTrainingHours) ? body.weeklyTrainingHours : NaN;
  if (!Number.isFinite(weeklyTrainingHours) || weeklyTrainingHours < 0) {
    errors.push('weeklyTrainingHours must be a valid number >= 0');
  }

  const sleepHours = isFiniteNumber(body.sleepHours) ? body.sleepHours : NaN;
  if (!Number.isFinite(sleepHours) || sleepHours < 0 || sleepHours > 24) {
    errors.push('sleepHours must be a valid number between 0 and 24');
  }

  const domsDays = isFiniteNumber(body.domsDays) ? body.domsDays : NaN;
  if (!Number.isFinite(domsDays) || domsDays < 0 || domsDays > 7) {
    errors.push('domsDays must be a valid number between 0 and 7');
  }

  const sleepQuality = parseRecoveryRating('sleepQuality', body.sleepQuality, errors);
  const fatigueLevel = parseRecoveryRating('fatigueLevel', body.fatigueLevel, errors);
  const stressLevel = parseRecoveryRating('stressLevel', body.stressLevel, errors);

  const athleteType = parseAthleteType(body.athleteType);
  const weekStart = parseWeekStart(body.weekStart);
  const date = typeof body.date === 'string' && body.date.trim()
    ? body.date
    : new Date().toISOString();

  const trainingSessions = isFiniteNumber(body.trainingSessions) ? body.trainingSessions : undefined;
  const steps = isFiniteNumber(body.steps) ? body.steps : undefined;
  const cognitiveScore = isFiniteNumber(body.cognitiveScore)
    ? parseRecoveryRating('cognitiveScore', body.cognitiveScore, errors)
    : undefined;

  const strengthInputsRaw = body.strengthInputs as Record<string, unknown> | undefined;
  const strengthInputs = strengthInputsRaw
    ? {
        bench1RM: isFiniteNumber(strengthInputsRaw.bench1RM) ? strengthInputsRaw.bench1RM : undefined,
        squat1RM: isFiniteNumber(strengthInputsRaw.squat1RM) ? strengthInputsRaw.squat1RM : undefined,
        deadlift1RM: isFiniteNumber(strengthInputsRaw.deadlift1RM) ? strengthInputsRaw.deadlift1RM : undefined,
        overheadPress1RM: isFiniteNumber(strengthInputsRaw.overheadPress1RM)
          ? strengthInputsRaw.overheadPress1RM
          : undefined,
      }
    : undefined;

  const enduranceInputsRaw = body.enduranceInputs as Record<string, unknown> | undefined;
  const enduranceInputs = enduranceInputsRaw
    ? {
        runningDurationMinutes: isFiniteNumber(enduranceInputsRaw.runningDurationMinutes)
          ? enduranceInputsRaw.runningDurationMinutes
          : undefined,
        perceivedExertion: isFiniteNumber(enduranceInputsRaw.perceivedExertion)
          ? parseRecoveryRating('enduranceInputs.perceivedExertion', enduranceInputsRaw.perceivedExertion, errors)
          : undefined,
        nextDayRecovery: isFiniteNumber(enduranceInputsRaw.nextDayRecovery)
          ? parseRecoveryRating('enduranceInputs.nextDayRecovery', enduranceInputsRaw.nextDayRecovery, errors)
          : undefined,
        restingHr: isFiniteNumber(enduranceInputsRaw.restingHr) ? enduranceInputsRaw.restingHr : undefined,
        longRunMinutes: isFiniteNumber(enduranceInputsRaw.longRunMinutes)
          ? enduranceInputsRaw.longRunMinutes
          : undefined,
      }
    : undefined;

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    checkIn: {
      userId: athleteProfileStore.userId,
      weekStart,
      date,
      athleteType,
      trainingIntensity,
      weeklyTrainingHours,
      trainingSessions,
      steps,
      sleepHours,
      sleepQuality,
      domsDays,
      fatigueLevel,
      stressLevel,
      cognitiveScore,
      strengthInputs,
      enduranceInputs,
    },
  };
}

function getLatestScore(userId: string): WeeklySportsScore | null {
  const userScores = weeklyScoresStore
    .filter((score) => score.userId === userId)
    .sort((a, b) => a.weekStart.localeCompare(b.weekStart));

  return userScores.length ? userScores[userScores.length - 1] : null;
}

function getHistory(userId: string, weeks: number): WeeklySportsScore[] {
  const userScores = weeklyScoresStore
    .filter((score) => score.userId === userId)
    .sort((a, b) => a.weekStart.localeCompare(b.weekStart));

  if (weeks <= 0) return userScores;
  return userScores.slice(-weeks);
}

// GET goals
router.get('/goals', (_req: Request, res: Response) => {
  res.json({ goals: goalsStore });
});

// POST goals (replace entire list)
router.post('/goals', (req: Request, res: Response) => {
  const { goals } = req.body as { goals: SportsGoal[] };
  if (!Array.isArray(goals)) {
    return res.status(400).json({ error: 'Invalid payload' });
  }
  goalsStore = goals.map((g) => ({ ...g, current: Number(g.current) || 0, target: Number(g.target) || 0 }));
  res.json({ goals: goalsStore });
});

// GET stats
router.get('/stats', (_req: Request, res: Response) => {
  res.json({ stats: statsStore });
});

// GET profile
router.get('/profile', (_req: Request, res: Response) => {
  res.json({ profile: athleteProfileStore });
});

// POST profile
router.post('/profile', (req: Request, res: Response) => {
  const payload = req.body as Partial<AthleteProfile>;

  if (payload.athleteType && !['general', 'strength', 'endurance'].includes(payload.athleteType)) {
    return res.status(400).json({
      success: false,
      error: 'athleteType must be one of: general, strength, endurance',
    });
  }

  const goalHours = payload.weeklyTrainingGoalHours;
  if (goalHours !== undefined && (!Number.isFinite(goalHours) || goalHours < 0)) {
    return res.status(400).json({
      success: false,
      error: 'weeklyTrainingGoalHours must be a number >= 0',
    });
  }

  athleteProfileStore = {
    userId: DEFAULT_USER_ID,
    athleteType: (payload.athleteType as AthleteType) ?? athleteProfileStore.athleteType,
    weeklyTrainingGoalHours: goalHours ?? athleteProfileStore.weeklyTrainingGoalHours,
  };

  return res.json({ success: true, profile: athleteProfileStore });
});

// POST weekly check-in
router.post('/checkin', (req: Request, res: Response) => {
  const parsed = parsePerformanceCheckIn(req.body);

  if (!parsed.valid) {
    return res.status(400).json({
      success: false,
      errors: parsed.errors,
    });
  }

  const checkIn = parsed.checkIn;
  const userId = checkIn.userId ?? DEFAULT_USER_ID;

  const existingWeekScore = weeklyScoresStore.find(
    (score) => score.userId === userId && score.weekStart === checkIn.weekStart,
  );

  if (existingWeekScore) {
    return res.status(409).json({
      success: false,
      error: 'Weekly snapshot already exists for this weekStart. Snapshots are immutable.',
      existing: existingWeekScore,
    });
  }

  const previousCheckIn = checkInsStore
    .filter((item) => item.userId === userId)
    .sort((a, b) => a.weekStart.localeCompare(b.weekStart))
    .slice(-1)[0];

  const previousScore = getLatestScore(userId) ?? undefined;

  const result = generateSportsScore(checkIn, {
    userId,
    previousCheckIn,
    previousScore,
    version: 'sports-v1.0',
  });

  checkInsStore = [...checkInsStore, checkIn];
  weeklyScoresStore = [...weeklyScoresStore, result.score];

  return res.json({
    success: true,
    score: result.score,
    alerts: result.recommendations.alerts,
    recommendations: result.recommendations.recommendations,
  });
});

// GET latest score
router.get('/scores/latest', (_req: Request, res: Response) => {
  const latest = getLatestScore(DEFAULT_USER_ID);
  if (!latest) {
    return res.json({
      success: false,
      error: 'No weekly scores found. Submit a check-in first.',
    });
  }

  return res.json({ success: true, score: latest });
});

// GET score history
router.get('/scores/history', (req: Request, res: Response) => {
  const rawWeeks = Number(req.query.weeks);
  const weeks = Number.isFinite(rawWeeks) && rawWeeks > 0 ? Math.min(52, rawWeeks) : 4;
  const history = getHistory(DEFAULT_USER_ID, weeks);
  return res.json({ success: true, history, weeks });
});

export default router;
