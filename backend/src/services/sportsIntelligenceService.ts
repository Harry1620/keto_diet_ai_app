import type {
  BurnoutStatus,
  MomentumStatus,
  PerformanceCheckIn,
  ScoreVersion,
  SportsRecommendations,
  SportsScoringResult,
  WeeklySportsScore,
} from '../types';

interface ScoringContext {
  userId?: string;
  previousCheckIn?: PerformanceCheckIn;
  previousScore?: WeeklySportsScore;
  version?: ScoreVersion;
}

const DEFAULT_USER_ID = 'local-user';
const DEFAULT_VERSION: ScoreVersion = 'sports-v1.0';

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function normalizeRatingToTen(value: number): number {
  return clamp((value - 1) * 2.5, 0, 10);
}

function calculateSleepHoursScore(sleepHours: number): number {
  if (sleepHours >= 7 && sleepHours <= 9) return 10;
  if (sleepHours >= 6) return 8;
  if (sleepHours >= 5) return 6;
  return 3;
}

function calculateSleepQualityScore(sleepQuality: number): number {
  return clamp(sleepQuality * 2, 0, 10);
}

function calculateSleepScore(sleepHours: number, sleepQuality: number): number {
  return (calculateSleepHoursScore(sleepHours) + calculateSleepQualityScore(sleepQuality)) / 2;
}

export function calculateLoadScore(checkIn: PerformanceCheckIn): number {
  const score = (checkIn.trainingIntensity * 2) + (checkIn.weeklyTrainingHours / 2);
  return round1(clamp(score, 0, 10));
}

export function calculateRecoveryScore(checkIn: PerformanceCheckIn): number {
  const sleepHoursScore = calculateSleepHoursScore(checkIn.sleepHours);
  const sleepQualityScore = calculateSleepQualityScore(checkIn.sleepQuality);
  const domsReverseScore = clamp(10 - (checkIn.domsDays * 2), 0, 10);
  const fatigueReverseScore = clamp(10 - normalizeRatingToTen(checkIn.fatigueLevel), 0, 10);

  const score =
    (sleepHoursScore * 0.4) +
    (sleepQualityScore * 0.3) +
    (domsReverseScore * 0.2) +
    (fatigueReverseScore * 0.1);

  return round1(clamp(score, 0, 10));
}

export function calculateReadinessScore(checkIn: PerformanceCheckIn, recoveryScore: number): number {
  const fatigueNormalized = normalizeRatingToTen(checkIn.fatigueLevel);
  const stressNormalized = normalizeRatingToTen(checkIn.stressLevel);
  const cognitiveScore = clamp((checkIn.cognitiveScore ?? 3) * 2, 0, 10);

  const readinessScore =
    (recoveryScore * 0.5) +
    ((10 - fatigueNormalized) * 0.2) +
    ((10 - stressNormalized) * 0.2) +
    (cognitiveScore * 0.1);

  return Math.round(clamp(readinessScore, 0, 10) * 10);
}

export function calculateBurnoutIndex(
  checkIn: PerformanceCheckIn,
  loadScore: number,
  recoveryScore: number,
): { burnoutIndex: number; burnoutStatus: BurnoutStatus } {
  const sleepScore = calculateSleepScore(checkIn.sleepHours, checkIn.sleepQuality);
  const stressReverseScore = clamp(10 - normalizeRatingToTen(checkIn.stressLevel), 0, 10);

  const burnoutIndex =
    (loadScore * 0.3) +
    ((10 - recoveryScore) * 0.3) +
    ((10 - sleepScore) * 0.2) +
    ((10 - stressReverseScore) * 0.2);

  const roundedBurnout = round1(clamp(burnoutIndex, 0, 10));

  if (roundedBurnout >= 7) {
    return { burnoutIndex: roundedBurnout, burnoutStatus: 'red' };
  }
  if (roundedBurnout >= 5) {
    return { burnoutIndex: roundedBurnout, burnoutStatus: 'yellow' };
  }
  return { burnoutIndex: roundedBurnout, burnoutStatus: 'green' };
}

function normalizeElasticityDelta(delta: number): number {
  return round1(clamp(((delta + 7) / 14) * 10, 0, 10));
}

export function calculateElasticityScore(
  currentCheckIn: PerformanceCheckIn,
  previousCheckIn?: PerformanceCheckIn,
  previousScore?: WeeklySportsScore,
): number {
  if (!previousCheckIn) return 5;

  const previousLoadScore = previousScore?.loadScore ?? calculateLoadScore(previousCheckIn);
  const isHighLoadContext = previousLoadScore >= 8 && previousCheckIn.domsDays >= 3;

  if (!isHighLoadContext) return 5;

  const delta = previousCheckIn.domsDays - currentCheckIn.domsDays;
  return normalizeElasticityDelta(delta);
}

export function calculateStrengthIndex(
  currentCheckIn: PerformanceCheckIn,
  previousCheckIn?: PerformanceCheckIn,
): number | null {
  if (!previousCheckIn?.strengthInputs || !currentCheckIn.strengthInputs) return null;

  const progressRatios: number[] = [];

  const pairs: Array<[number | undefined, number | undefined]> = [
    [currentCheckIn.strengthInputs.bench1RM, previousCheckIn.strengthInputs.bench1RM],
    [currentCheckIn.strengthInputs.squat1RM, previousCheckIn.strengthInputs.squat1RM],
    [currentCheckIn.strengthInputs.deadlift1RM, previousCheckIn.strengthInputs.deadlift1RM],
    [currentCheckIn.strengthInputs.overheadPress1RM, previousCheckIn.strengthInputs.overheadPress1RM],
  ];

  for (const [current, previous] of pairs) {
    if (current && previous && previous > 0) {
      progressRatios.push((current - previous) / previous);
    }
  }

  if (progressRatios.length === 0) return null;

  const averageProgress = progressRatios.reduce((sum, value) => sum + value, 0) / progressRatios.length;
  const normalized = 5 + (averageProgress * 100);
  return round1(clamp(normalized, 0, 10));
}

export function calculateCnsFatigue(
  checkIn: PerformanceCheckIn,
  loadScore: number,
  recoveryScore: number,
): number {
  const sleepScore = calculateSleepScore(checkIn.sleepHours, checkIn.sleepQuality);
  const cnsFatigue =
    (loadScore * 0.4) +
    ((10 - sleepScore) * 0.3) +
    ((10 - recoveryScore) * 0.3);

  return round1(clamp(cnsFatigue, 0, 10));
}

function normalizeRunningDuration(durationMinutes: number): number {
  return clamp((durationMinutes - 30) / 15, 0, 10);
}

function normalizeRestingHr(restingHr?: number): number {
  if (!restingHr) return 7;
  return clamp((80 - restingHr) / 4, 0, 10);
}

export function calculateVo2Proxy(checkIn: PerformanceCheckIn, recoveryScore: number): number | null {
  if (!checkIn.enduranceInputs?.runningDurationMinutes) return null;

  const durationScore = normalizeRunningDuration(checkIn.enduranceInputs.runningDurationMinutes);
  const restHrScore = normalizeRestingHr(checkIn.enduranceInputs.restingHr);

  const vo2Proxy =
    (durationScore * 0.4) +
    (recoveryScore * 0.3) +
    (restHrScore * 0.3);

  return round1(clamp(vo2Proxy, 0, 10));
}

export function calculateEnduranceMomentum(
  currentCheckIn: PerformanceCheckIn,
  previousCheckIn?: PerformanceCheckIn,
): number | null {
  const currentLongRun = currentCheckIn.enduranceInputs?.longRunMinutes;
  const previousLongRun = previousCheckIn?.enduranceInputs?.longRunMinutes;

  if (!currentLongRun || !previousLongRun) return null;
  return round1(currentLongRun - previousLongRun);
}

export function calculateMomentumStatus(
  readinessScore: number,
  previousScore?: WeeklySportsScore,
): MomentumStatus {
  if (!previousScore) return 'stable';

  const delta = readinessScore - previousScore.readinessScore;
  if (delta >= 3) return 'up';
  if (delta <= -3) return 'down';
  return 'stable';
}

export function buildSportsRecommendations(score: WeeklySportsScore): SportsRecommendations {
  const alerts: string[] = [];
  const recommendations: string[] = [];

  if (score.burnoutIndex >= 7) {
    alerts.push('Recovery lagging behind training intensity.');
    recommendations.push('Reduce intensity for 2 to 3 sessions and prioritize sleep this week.');
  }

  if (score.recoveryScore <= 5) {
    recommendations.push('Increase recovery inputs with earlier sleep and one low-intensity day.');
  }

  if (score.loadScore >= 8 && score.recoveryScore <= 6) {
    recommendations.push('Your training load is high relative to recovery, plan a deload window.');
  }

  if (score.cnsFatigue !== null && score.cnsFatigue >= 7) {
    recommendations.push('CNS fatigue is elevated, reduce heavy compounds for the next microcycle.');
  }

  if (score.vo2Proxy !== null && score.vo2Proxy < 5) {
    recommendations.push('Build aerobic base with longer easy sessions before adding high-intensity work.');
  }

  if (score.momentumStatus === 'down') {
    recommendations.push('Momentum is declining, keep sessions shorter and focus on consistent recovery habits.');
  }

  if (recommendations.length === 0) {
    recommendations.push('Performance trend is stable, continue progressive training with current recovery habits.');
  }

  return { alerts, recommendations };
}

export function generateSportsScore(
  checkIn: PerformanceCheckIn,
  context: ScoringContext = {},
): SportsScoringResult {
  const loadScore = calculateLoadScore(checkIn);
  const recoveryScore = calculateRecoveryScore(checkIn);
  const readinessScore = calculateReadinessScore(checkIn, recoveryScore);
  const { burnoutIndex, burnoutStatus } = calculateBurnoutIndex(checkIn, loadScore, recoveryScore);
  const elasticityScore = calculateElasticityScore(checkIn, context.previousCheckIn, context.previousScore);

  const strengthIndex = checkIn.athleteType === 'strength'
    ? calculateStrengthIndex(checkIn, context.previousCheckIn)
    : null;

  const cnsFatigue = checkIn.athleteType === 'strength'
    ? calculateCnsFatigue(checkIn, loadScore, recoveryScore)
    : null;

  const vo2Proxy = checkIn.athleteType === 'endurance'
    ? calculateVo2Proxy(checkIn, recoveryScore)
    : null;

  const enduranceMomentum = checkIn.athleteType === 'endurance'
    ? calculateEnduranceMomentum(checkIn, context.previousCheckIn)
    : null;

  const momentumStatus = calculateMomentumStatus(readinessScore, context.previousScore);

  const score: WeeklySportsScore = {
    userId: context.userId ?? checkIn.userId ?? DEFAULT_USER_ID,
    weekStart: checkIn.weekStart,
    loadScore,
    recoveryScore,
    readinessScore,
    burnoutIndex,
    burnoutStatus,
    elasticityScore,
    strengthIndex,
    cnsFatigue,
    vo2Proxy,
    enduranceMomentum,
    momentumStatus,
    version: context.version ?? DEFAULT_VERSION,
  };

  const recommendations = buildSportsRecommendations(score);
  return { score, recommendations };
}
