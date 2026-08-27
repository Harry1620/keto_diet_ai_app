import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import PageSkeleton from '../../components/PageSkeleton';
import {
  fetchLatestSportsScore,
  fetchAthleteProfile,
  saveAthleteProfile,
  submitPerformanceCheckIn,
} from './api';
import type {
  AthleteType,
  CheckInResult,
  PerformanceCheckIn as PerformanceCheckInPayload,
  RecoveryRating,
  TrainingIntensity,
  WeeklySportsScore,
} from './types';

type StepNumber = 1 | 2 | 3 | 4;

interface PerformanceCheckInProps {
  onScoreSaved?: (score: WeeklySportsScore) => void;
}

interface HoverTip {
  visible: boolean;
  x: number;
  y: number;
  text: string;
}

interface FormState {
  athleteType: AthleteType;
  weeklyTrainingGoalHours: number;
  trainingIntensity: TrainingIntensity;
  weeklyTrainingHours: number;
  trainingSessions: number;
  steps?: number;
  sleepHours: number;
  sleepQuality: RecoveryRating;
  domsDays: number;
  fatigueLevel: RecoveryRating;
  stressLevel: RecoveryRating;
  cognitiveScore?: RecoveryRating;
  bench1RM?: number;
  squat1RM?: number;
  deadlift1RM?: number;
  overheadPress1RM?: number;
  runningDurationMinutes?: number;
  perceivedExertion?: RecoveryRating;
  nextDayRecovery?: RecoveryRating;
  restingHr?: number;
  longRunMinutes?: number;
}

const ATHLETE_COPY: Record<AthleteType, { title: string; line: string; icon: string }> = {
  general: {
    title: 'General Training',
    line: 'Balanced fitness, consistency, and health outcomes.',
    icon: 'GYM',
  },
  strength: {
    title: 'Strength Focus',
    line: 'Progressive overload, heavy compounds, CNS-aware recovery.',
    icon: 'STR',
  },
  endurance: {
    title: 'Endurance Focus',
    line: 'Aerobic engine, run economy, and long-run momentum.',
    icon: 'END',
  },
};

const INITIAL_STATE: FormState = {
  athleteType: 'general',
  weeklyTrainingGoalHours: 4,
  trainingIntensity: 3,
  weeklyTrainingHours: 4,
  trainingSessions: 4,
  steps: 7000,
  sleepHours: 7,
  sleepQuality: 3,
  domsDays: 1,
  fatigueLevel: 3,
  stressLevel: 3,
  cognitiveScore: 3,
};

function getWeekStartIsoString(date: Date): string {
  const utc = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const day = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() - day + 1);
  return utc.toISOString().slice(0, 10);
}

function numberOrUndefined(raw: string): number | undefined {
  if (!raw.trim()) return undefined;
  const numeric = Number(raw);
  if (!Number.isFinite(numeric)) return undefined;
  return numeric;
}

function ratingFrom(raw: string): RecoveryRating {
  const parsed = Number(raw);
  if (parsed < 1) return 1;
  if (parsed > 5) return 5;
  return parsed as RecoveryRating;
}

function PerformanceCheckIn({ onScoreSaved }: PerformanceCheckInProps) {
  const [step, setStep] = useState<StepNumber>(1);
  const [form, setForm] = useState<FormState>(INITIAL_STATE);
  const [submitting, setSubmitting] = useState(false);
  const [submittedForWeek, setSubmittedForWeek] = useState<string | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [profileMessage, setProfileMessage] = useState<string | null>(null);
  const [result, setResult] = useState<CheckInResult | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [showTooltip, setShowTooltip] = useState<HoverTip>({
    visible: false,
    x: 0,
    y: 0,
    text: '',
  });

  const currentWeek = useMemo(() => getWeekStartIsoString(new Date()), []);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const [profile, latest] = await Promise.all([
          fetchAthleteProfile(),
          fetchLatestSportsScore(),
        ]);

        if (latest.success && latest.score && latest.score.weekStart === currentWeek) {
          setSubmittedForWeek(latest.score.weekStart);
          setResult({ success: true, score: latest.score });
        }

        if (!profile) return;

        setForm((prev) => ({
          ...prev,
          athleteType: profile.athleteType,
          weeklyTrainingGoalHours: profile.weeklyTrainingGoalHours ?? prev.weeklyTrainingGoalHours,
        }));
      } finally {
        setLoadingProfile(false);
      }
    };

    loadProfile();
  }, [currentWeek]);

  const canProceed = useMemo(() => {
    if (step === 1) {
      return form.trainingIntensity >= 1 && form.weeklyTrainingHours > 0 && form.trainingSessions > 0;
    }
    if (step === 2) {
      return form.sleepHours > 0 && form.sleepQuality >= 1 && form.domsDays >= 0;
    }
    if (step === 3) {
      return form.fatigueLevel >= 1 && form.stressLevel >= 1;
    }
    return true;
  }, [form, step]);

  const stepLabel = useMemo(() => {
    if (step === 1) return 'Load Inputs';
    if (step === 2) return 'Recovery Inputs';
    if (step === 3) return 'Mind & Strain';
    return 'Advanced Inputs';
  }, [step]);

  const handleProfileSelection = async (athleteType: AthleteType) => {
    setForm((prev) => ({ ...prev, athleteType }));
    const profile = await saveAthleteProfile({
      athleteType,
      weeklyTrainingGoalHours: form.weeklyTrainingGoalHours,
    });
    setProfileMessage(profile ? 'Focus profile synced.' : 'Profile saved locally.');
  };

  const handleWeeklyGoalSave = async () => {
    const profile = await saveAthleteProfile({
      athleteType: form.athleteType,
      weeklyTrainingGoalHours: form.weeklyTrainingGoalHours,
    });
    setProfileMessage(profile ? 'Weekly goal updated.' : 'Goal stored locally.');
  };

  const handleSubmit = async () => {
    if (submittedForWeek === currentWeek) {
      setErrors(['Weekly snapshot already captured. Use next week for a new check-in.']);
      return;
    }

    const payload: PerformanceCheckInPayload = {
      weekStart: currentWeek,
      date: new Date().toISOString(),
      athleteType: form.athleteType,
      trainingIntensity: form.trainingIntensity,
      weeklyTrainingHours: form.weeklyTrainingHours,
      trainingSessions: form.trainingSessions,
      steps: form.steps,
      sleepHours: form.sleepHours,
      sleepQuality: form.sleepQuality,
      domsDays: form.domsDays,
      fatigueLevel: form.fatigueLevel,
      stressLevel: form.stressLevel,
      cognitiveScore: form.cognitiveScore,
      strengthInputs: form.athleteType === 'strength'
        ? {
            bench1RM: form.bench1RM,
            squat1RM: form.squat1RM,
            deadlift1RM: form.deadlift1RM,
            overheadPress1RM: form.overheadPress1RM,
          }
        : undefined,
      enduranceInputs: form.athleteType === 'endurance'
        ? {
            runningDurationMinutes: form.runningDurationMinutes,
            perceivedExertion: form.perceivedExertion,
            nextDayRecovery: form.nextDayRecovery,
            restingHr: form.restingHr,
            longRunMinutes: form.longRunMinutes,
          }
        : undefined,
    };

    setSubmitting(true);
    setErrors([]);
    setResult(null);

    const response = await submitPerformanceCheckIn(payload);
    setSubmitting(false);
    setResult(response);

    if (!response.success) {
      if (response.error?.toLowerCase().includes('immutable') && response.existing) {
        setResult({ success: true, score: response.existing });
        setSubmittedForWeek(response.existing.weekStart);
        setErrors(['This week is already stored. Showing existing snapshot.']);
        return;
      }
      setErrors(response.errors || [response.error || 'Unable to submit check-in']);
      return;
    }

    if (response.score && onScoreSaved) {
      setSubmittedForWeek(response.score.weekStart);
      onScoreSaved(response.score);
    }
  };

  const nextStep = () => {
    if (!canProceed) return;
    setStep((prev) => (prev < 4 ? ((prev + 1) as StepNumber) : prev));
  };

  const previousStep = () => {
    setStep((prev) => (prev > 1 ? ((prev - 1) as StepNumber) : prev));
  };

  const readinessPreview = useMemo(() => {
    const load = Math.min(10, (form.trainingIntensity * 2) + (form.weeklyTrainingHours / 2));

    const sleepHoursScore = form.sleepHours >= 7 && form.sleepHours <= 9
      ? 10
      : form.sleepHours >= 6
        ? 8
        : form.sleepHours >= 5
          ? 6
          : 3;

    const sleepQualityScore = form.sleepQuality * 2;
    const domsReverse = Math.max(0, 10 - (form.domsDays * 2));
    const fatigueReverse = Math.max(0, 10 - ((form.fatigueLevel - 1) * 2.5));

    const recovery =
      (sleepHoursScore * 0.4) +
      (sleepQualityScore * 0.3) +
      (domsReverse * 0.2) +
      (fatigueReverse * 0.1);

    const stressNorm = Math.max(0, 10 - ((form.stressLevel - 1) * 2.5));
    const cog = (form.cognitiveScore ?? 3) * 2;

    const readiness = Math.round(
      ((recovery * 0.5) + (fatigueReverse * 0.2) + (stressNorm * 0.2) + (cog * 0.1)) * 10,
    );

    return {
      readiness,
      load: Number(load.toFixed(1)),
      recovery: Number(recovery.toFixed(1)),
    };
  }, [form]);

  const previewColor = useMemo(() => {
    if (readinessPreview.readiness >= 80) return 'var(--accent-neon)';
    if (readinessPreview.readiness >= 60) return '#f59e0b';
    if (readinessPreview.readiness >= 40) return '#fb923c';
    return '#ef4444';
  }, [readinessPreview.readiness]);

  const insightPoints = useMemo(() => [
    {
      label: 'Load Drift',
      value: Math.max(0, (readinessPreview.load - 5) * 14),
      tip: 'Higher values mean elevated weekly load pressure.',
    },
    {
      label: 'Recovery Reserve',
      value: readinessPreview.recovery * 10,
      tip: 'Recovery reserve reflects how quickly your system can bounce back.',
    },
    {
      label: 'Readiness Pulse',
      value: readinessPreview.readiness,
      tip: 'This is a live estimate of your final readiness score.',
    },
  ], [readinessPreview]);

  return (
    <section className="sports-lab-shell fade-in">
      <div className="sports-lab-grain" />

      <header className="sports-lab-hero">
        <p className="sports-lab-eyebrow">Performance Intelligence</p>
        <h2 className="sports-lab-title">Weekly Readiness Calibration</h2>
        <p className="sports-lab-subtitle">
          Log your training stress and recovery signals in under two minutes.
          The engine converts raw effort into actionable readiness.
        </p>
      </header>

      <div className="athlete-focus-grid">
        {(['general', 'strength', 'endurance'] as AthleteType[]).map((type) => {
          const item = ATHLETE_COPY[type];
          const selected = form.athleteType === type;
          return (
            <button
              key={type}
              type="button"
              className={`athlete-focus-card ${selected ? 'is-selected' : ''}`}
              onClick={() => handleProfileSelection(type)}
            >
              <span className="athlete-focus-stamp">{item.icon}</span>
              <span className="athlete-focus-title">{item.title}</span>
              <span className="athlete-focus-line">{item.line}</span>
            </button>
          );
        })}
      </div>

      <div className="sports-lab-progress-row">
        <div className="sports-lab-progress-meta">
          <span>Step {step} / 4</span>
          <span>{stepLabel}</span>
        </div>
        <div className="sports-lab-progress-track" role="progressbar" aria-valuemin={1} aria-valuemax={4} aria-valuenow={step}>
          <div className="sports-lab-progress-fill" style={{ width: `${(step / 4) * 100}%` }} />
        </div>
      </div>

      <div className="sports-live-grid" onMouseLeave={() => setShowTooltip((prev) => ({ ...prev, visible: false }))}>
        <div className="sports-live-panel">
          <p className="sports-live-label">Live Readiness Preview</p>
          <div className="sports-live-score" style={{ color: previewColor }}>{readinessPreview.readiness}</div>
          <div className="sports-live-substats">
            <span>Load {readinessPreview.load}/10</span>
            <span>Recovery {readinessPreview.recovery}/10</span>
          </div>
        </div>

        <div className="sports-live-bars" role="list" aria-label="Live readiness detail bars">
          {insightPoints.map((point) => (
            <div key={point.label} className="sports-live-bar" role="listitem">
              <div className="sports-live-bar-head">
                <span>{point.label}</span>
                <strong>{Math.round(point.value)}</strong>
              </div>
              <button
                type="button"
                className="sports-live-track"
                style={{ '--fill': `${Math.min(100, Math.max(0, point.value))}%` } as CSSProperties}
                onMouseEnter={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  setShowTooltip({
                    visible: true,
                    x: rect.left + rect.width / 2,
                    y: rect.top - 8,
                    text: point.tip,
                  });
                }}
                onFocus={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  setShowTooltip({
                    visible: true,
                    x: rect.left + rect.width / 2,
                    y: rect.top - 8,
                    text: point.tip,
                  });
                }}
                onBlur={() => setShowTooltip((prev) => ({ ...prev, visible: false }))}
              >
                <span className="sr-only">{point.tip}</span>
              </button>
            </div>
          ))}
        </div>
      </div>

      {showTooltip.visible && (
        <div
          className="sports-hover-tip"
          style={{ left: showTooltip.x, top: showTooltip.y }}
          role="status"
          aria-live="polite"
        >
          {showTooltip.text}
        </div>
      )}

      {loadingProfile ? (
        <PageSkeleton
          compact
          label="Loading your athlete profile"
        />
      ) : (
        <>
          <div className="sports-lab-panel">
            {step === 1 && (
              <div className="sports-form-grid">
                <label className="sports-input">
                  <span>Training Intensity (1-5)</span>
                  <input
                    type="range"
                    min={1}
                    max={5}
                    value={form.trainingIntensity}
                    onChange={(e) => setForm((prev) => ({ ...prev, trainingIntensity: Number(e.target.value) as TrainingIntensity }))}
                  />
                  <strong>{form.trainingIntensity}</strong>
                </label>

                <label className="sports-input">
                  <span>Weekly Training Hours</span>
                  <input
                    type="number"
                    min={0}
                    step={0.5}
                    value={form.weeklyTrainingHours}
                    onChange={(e) => setForm((prev) => ({ ...prev, weeklyTrainingHours: Number(e.target.value) || 0 }))}
                  />
                </label>

                <label className="sports-input">
                  <span>Sessions This Week</span>
                  <input
                    type="number"
                    min={0}
                    value={form.trainingSessions}
                    onChange={(e) => setForm((prev) => ({ ...prev, trainingSessions: Number(e.target.value) || 0 }))}
                  />
                </label>

                <label className="sports-input">
                  <span>Average Daily Steps (Optional)</span>
                  <input
                    type="number"
                    min={0}
                    value={form.steps ?? ''}
                    onChange={(e) => setForm((prev) => ({ ...prev, steps: numberOrUndefined(e.target.value) }))}
                  />
                </label>
              </div>
            )}

            {step === 2 && (
              <div className="sports-form-grid">
                <label className="sports-input">
                  <span>Sleep Hours (avg/night)</span>
                  <input
                    type="number"
                    min={0}
                    max={12}
                    step={0.5}
                    value={form.sleepHours}
                    onChange={(e) => setForm((prev) => ({ ...prev, sleepHours: Number(e.target.value) || 0 }))}
                  />
                </label>

                <label className="sports-input">
                  <span>Sleep Quality (1-5)</span>
                  <input
                    type="range"
                    min={1}
                    max={5}
                    value={form.sleepQuality}
                    onChange={(e) => setForm((prev) => ({ ...prev, sleepQuality: ratingFrom(e.target.value) }))}
                  />
                  <strong>{form.sleepQuality}</strong>
                </label>

                <label className="sports-input">
                  <span>DOMS Days This Week</span>
                  <input
                    type="number"
                    min={0}
                    max={7}
                    value={form.domsDays}
                    onChange={(e) => setForm((prev) => ({ ...prev, domsDays: Number(e.target.value) || 0 }))}
                  />
                </label>

                <label className="sports-input">
                  <span>Weekly Goal Hours</span>
                  <div className="sports-goal-row">
                    <input
                      type="number"
                      min={0}
                      value={form.weeklyTrainingGoalHours}
                      onChange={(e) => setForm((prev) => ({ ...prev, weeklyTrainingGoalHours: Number(e.target.value) || 0 }))}
                    />
                    <button type="button" onClick={handleWeeklyGoalSave}>Save</button>
                  </div>
                </label>
              </div>
            )}

            {step === 3 && (
              <div className="sports-form-grid">
                <label className="sports-input">
                  <span>Fatigue Level (1-5)</span>
                  <input
                    type="range"
                    min={1}
                    max={5}
                    value={form.fatigueLevel}
                    onChange={(e) => setForm((prev) => ({ ...prev, fatigueLevel: ratingFrom(e.target.value) }))}
                  />
                  <strong>{form.fatigueLevel}</strong>
                </label>

                <label className="sports-input">
                  <span>Stress Level (1-5)</span>
                  <input
                    type="range"
                    min={1}
                    max={5}
                    value={form.stressLevel}
                    onChange={(e) => setForm((prev) => ({ ...prev, stressLevel: ratingFrom(e.target.value) }))}
                  />
                  <strong>{form.stressLevel}</strong>
                </label>

                <label className="sports-input">
                  <span>Cognitive Sharpness (1-5)</span>
                  <input
                    type="range"
                    min={1}
                    max={5}
                    value={form.cognitiveScore ?? 3}
                    onChange={(e) => setForm((prev) => ({ ...prev, cognitiveScore: ratingFrom(e.target.value) }))}
                  />
                  <strong>{form.cognitiveScore ?? 3}</strong>
                </label>
              </div>
            )}

            {step === 4 && (
              <div className="sports-form-grid">
                {form.athleteType === 'strength' && (
                  <>
                    <label className="sports-input">
                      <span>Bench 1RM</span>
                      <input
                        type="number"
                        min={0}
                        value={form.bench1RM ?? ''}
                        onChange={(e) => setForm((prev) => ({ ...prev, bench1RM: numberOrUndefined(e.target.value) }))}
                      />
                    </label>
                    <label className="sports-input">
                      <span>Squat 1RM</span>
                      <input
                        type="number"
                        min={0}
                        value={form.squat1RM ?? ''}
                        onChange={(e) => setForm((prev) => ({ ...prev, squat1RM: numberOrUndefined(e.target.value) }))}
                      />
                    </label>
                    <label className="sports-input">
                      <span>Deadlift 1RM</span>
                      <input
                        type="number"
                        min={0}
                        value={form.deadlift1RM ?? ''}
                        onChange={(e) => setForm((prev) => ({ ...prev, deadlift1RM: numberOrUndefined(e.target.value) }))}
                      />
                    </label>
                    <label className="sports-input">
                      <span>Overhead Press 1RM (Optional)</span>
                      <input
                        type="number"
                        min={0}
                        value={form.overheadPress1RM ?? ''}
                        onChange={(e) => setForm((prev) => ({ ...prev, overheadPress1RM: numberOrUndefined(e.target.value) }))}
                      />
                    </label>
                  </>
                )}

                {form.athleteType === 'endurance' && (
                  <>
                    <label className="sports-input">
                      <span>Running Duration (minutes)</span>
                      <input
                        type="number"
                        min={0}
                        value={form.runningDurationMinutes ?? ''}
                        onChange={(e) => setForm((prev) => ({ ...prev, runningDurationMinutes: numberOrUndefined(e.target.value) }))}
                      />
                    </label>
                    <label className="sports-input">
                      <span>Perceived Exertion (1-5)</span>
                      <input
                        type="range"
                        min={1}
                        max={5}
                        value={form.perceivedExertion ?? 3}
                        onChange={(e) => setForm((prev) => ({ ...prev, perceivedExertion: ratingFrom(e.target.value) }))}
                      />
                      <strong>{form.perceivedExertion ?? 3}</strong>
                    </label>
                    <label className="sports-input">
                      <span>Next-day Recovery (1-5)</span>
                      <input
                        type="range"
                        min={1}
                        max={5}
                        value={form.nextDayRecovery ?? 3}
                        onChange={(e) => setForm((prev) => ({ ...prev, nextDayRecovery: ratingFrom(e.target.value) }))}
                      />
                      <strong>{form.nextDayRecovery ?? 3}</strong>
                    </label>
                    <label className="sports-input">
                      <span>Resting HR (Optional)</span>
                      <input
                        type="number"
                        min={30}
                        value={form.restingHr ?? ''}
                        onChange={(e) => setForm((prev) => ({ ...prev, restingHr: numberOrUndefined(e.target.value) }))}
                      />
                    </label>
                    <label className="sports-input">
                      <span>Long Run Duration (minutes)</span>
                      <input
                        type="number"
                        min={0}
                        value={form.longRunMinutes ?? ''}
                        onChange={(e) => setForm((prev) => ({ ...prev, longRunMinutes: numberOrUndefined(e.target.value) }))}
                      />
                    </label>
                  </>
                )}

                {form.athleteType === 'general' && (
                  <div className="sports-inline-tip">
                    <p>
                      General mode keeps advanced inputs optional. You can submit now,
                      or switch to Strength/Endurance mode for deeper scoring.
                    </p>
                  </div>
                )}
              </div>
            )}

            {profileMessage && <p className="sports-lab-helper">{profileMessage}</p>}

            <div className="sports-form-nav">
              <button type="button" onClick={previousStep} disabled={step === 1 || submitting}>
                Back
              </button>

              {step < 4 ? (
                <button type="button" className="is-primary" onClick={nextStep} disabled={!canProceed || submitting}>
                  Continue
                </button>
              ) : (
                <button
                  type="button"
                  className="is-primary"
                  onClick={handleSubmit}
                  disabled={submitting || submittedForWeek === currentWeek}
                >
                  {submitting ? 'Computing...' : 'Compute Readiness'}
                </button>
              )}
            </div>

            {submittedForWeek === currentWeek && (
              <p className="sports-lab-helper">
                Weekly snapshot is already locked for this week. Revisit next Monday for a fresh entry.
              </p>
            )}
          </div>

          {errors.length > 0 && (
            <div className="sports-feedback danger">
              <p>Check-in could not be processed:</p>
              <ul>
                {errors.map((error) => <li key={error}>{error}</li>)}
              </ul>
            </div>
          )}

          {result?.success && result.score && (
            <div className="sports-feedback success">
              <h3>Readiness Snapshot Captured</h3>
              <div className="sports-score-grid">
                <div>
                  <span>Readiness</span>
                  <strong>{result.score.readinessScore}</strong>
                </div>
                <div>
                  <span>Load</span>
                  <strong>{result.score.loadScore}/10</strong>
                </div>
                <div>
                  <span>Recovery</span>
                  <strong>{result.score.recoveryScore}/10</strong>
                </div>
                <div>
                  <span>Burnout</span>
                  <strong>{result.score.burnoutStatus.toUpperCase()}</strong>
                </div>
              </div>

              {result.alerts && result.alerts.length > 0 && (
                <div className="sports-notes">
                  {result.alerts.map((alert) => <p key={alert}>Alert: {alert}</p>)}
                </div>
              )}

              {result.recommendations && result.recommendations.length > 0 && (
                <div className="sports-notes">
                  {result.recommendations.slice(0, 3).map((note) => <p key={note}>Tip: {note}</p>)}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}

export default PerformanceCheckIn;
