/**
 * Weekly wellness check-in: questions, scoring, and insight generation.
 *
 * These tools support self-awareness. They do not diagnose or treat mental
 * health conditions, so every string here stays observational.
 */

export type WellnessRating = 1 | 2 | 3 | 4 | 5;

export type CoreMentalState = {
  overallVibe: WellnessRating | null;
  stressLoad: WellnessRating | null;
  recoverySpeed: WellnessRating | null;
};

export type BodyAndEnergy = {
  energyMotivation: WellnessRating | null;
  sleepQuality: WellnessRating | null;
};

export type CognitivePerformance = {
  focusClarity: WellnessRating | null;
};

export type OpenEndedResponses = {
  calmHelpers: string;
  weekDescription: string;
  mentalUnloading: string;
  booksGenres: string;
};

export type HealthInputs = {
  vitaminB12: number | null;
  vitaminD: number | null;
  ferritin: number | null;
  tsh: number | null;
  crp: number | null;
};

export type WellnessCheckIn = {
  date: string;
  coreMentalState: CoreMentalState;
  bodyAndEnergy: BodyAndEnergy;
  cognitivePerformance: CognitivePerformance;
  openEnded: OpenEndedResponses;
  healthInputs: HealthInputs;
};

export type WellnessInsights = {
  overallScore: number;
  summary: string;
  strengths: string[];
  areasForAttention: string[];
  recommendations: string[];
};

type RatedField =
  | { section: "coreMentalState"; field: keyof CoreMentalState }
  | { section: "bodyAndEnergy"; field: keyof BodyAndEnergy }
  | { section: "cognitivePerformance"; field: keyof CognitivePerformance };

export type WellnessQuestion = RatedField & {
  id: string;
  label: string;
  question: string;
  description?: string;
  scale: [string, string, string, string, string];
};

export const WELLNESS_QUESTIONS: WellnessQuestion[] = [
  {
    id: "overallVibe",
    section: "coreMentalState",
    field: "overallVibe",
    label: "Overall vibe",
    question: "How did you feel mentally most of the week?",
    scale: ["Drained", "Low", "Okay", "Good", "Great"],
  },
  {
    id: "stressLoad",
    section: "coreMentalState",
    field: "stressLoad",
    label: "Stress load",
    question: "How intense did stress feel this week?",
    description: "1 is very high stress and 5 is minimal stress.",
    scale: ["Very high", "High", "Moderate", "Low", "Minimal"],
  },
  {
    id: "recoverySpeed",
    section: "coreMentalState",
    field: "recoverySpeed",
    label: "Recovery speed",
    question: "After stress or effort, how fast did you bounce back?",
    scale: ["Very slow", "Slow", "Average", "Fast", "Very fast"],
  },
  {
    id: "energyMotivation",
    section: "bodyAndEnergy",
    field: "energyMotivation",
    label: "Energy and motivation",
    question: "How energized did you feel during the day?",
    scale: ["Exhausted", "Low", "Average", "Energetic", "Very energetic"],
  },
  {
    id: "sleepQuality",
    section: "bodyAndEnergy",
    field: "sleepQuality",
    label: "Sleep quality",
    question: "How refreshing was your sleep overall?",
    scale: ["Very poor", "Poor", "Okay", "Good", "Very good"],
  },
  {
    id: "focusClarity",
    section: "cognitivePerformance",
    field: "focusClarity",
    label: "Focus and clarity",
    question: "How clear and focused did your mind feel?",
    scale: ["Foggy", "Distracted", "Manageable", "Clear", "Sharp"],
  },
];

export type WellnessStep = {
  id: "coreMentalState" | "bodyAndEnergy" | "cognitivePerformance" | "optional";
  title: string;
  description: string;
};

export const WELLNESS_STEPS: WellnessStep[] = [
  {
    id: "coreMentalState",
    title: "Core mental state",
    description: "Answer based on how you felt over the past seven days.",
  },
  {
    id: "bodyAndEnergy",
    title: "Body and energy",
    description: "How your physical energy has been.",
  },
  {
    id: "cognitivePerformance",
    title: "Cognitive performance",
    description: "How clear your thinking has been.",
  },
  {
    id: "optional",
    title: "Optional questions",
    description: "Share more if you want to. Every field on this step can stay empty.",
  },
];

export const emptyCheckIn = (): WellnessCheckIn => ({
  date: new Date().toISOString(),
  coreMentalState: { overallVibe: null, stressLoad: null, recoverySpeed: null },
  bodyAndEnergy: { energyMotivation: null, sleepQuality: null },
  cognitivePerformance: { focusClarity: null },
  openEnded: { calmHelpers: "", weekDescription: "", mentalUnloading: "", booksGenres: "" },
  healthInputs: { vitaminB12: null, vitaminD: null, ferritin: null, tsh: null, crp: null },
});

function ratings(checkIn: WellnessCheckIn): WellnessRating[] {
  return WELLNESS_QUESTIONS.map(
    (question) =>
      (checkIn[question.section] as Record<string, WellnessRating | null>)[question.field],
  ).filter((rating): rating is WellnessRating => rating !== null);
}

/** Mean of the answered ratings, expressed on a 0 to 100 scale. */
export function calculateWellnessScore(checkIn: WellnessCheckIn): number {
  const answered = ratings(checkIn);
  if (answered.length === 0) return 0;
  const average = answered.reduce((total, rating) => total + rating, 0) / answered.length;
  return Math.round((average / 5) * 100);
}

/** Lab values are read as talking points for a clinician, never as a diagnosis. */
function analyzeHealthInputs(healthInputs: HealthInputs): string[] {
  const notes: string[] = [];
  const { vitaminB12, vitaminD, ferritin, tsh, crp } = healthInputs;

  if (vitaminB12 !== null) {
    if (vitaminB12 < 300)
      notes.push(
        "Vitamin B12 looks low, which can affect energy and mood. Ask your doctor about it.",
      );
    else if (vitaminB12 > 900)
      notes.push("Vitamin B12 is high. This is usually not a concern, but mention it to a doctor.");
  }

  if (vitaminD !== null) {
    if (vitaminD < 20)
      notes.push(
        "Vitamin D is low, which can affect mood, energy, and immunity. Daylight and supplements are worth discussing.",
      );
    else if (vitaminD < 30)
      notes.push("Vitamin D is slightly low. Consider more daylight or ask about supplements.");
  }

  if (ferritin !== null && ferritin < 30)
    notes.push(
      "Ferritin looks low, which can cause fatigue and brain fog. Iron-rich food or supplements are worth discussing.",
    );

  if (tsh !== null) {
    if (tsh > 4)
      notes.push("TSH is elevated, which can affect energy and mood. Please consult your doctor.");
    else if (tsh < 0.4)
      notes.push("TSH is low, which can affect metabolism and mood. Worth raising with a doctor.");
  }

  if (crp !== null) {
    if (crp > 3)
      notes.push(
        "CRP suggests inflammation, which can affect how you feel day to day. Discuss it with your doctor.",
      );
    else if (crp > 1)
      notes.push("CRP shows some inflammation. Sleep, stress, and food choices all influence it.");
  }

  return notes;
}

const HIGH = 4;
const LOW = 2;

type Reading = {
  rating: WellnessRating | null;
  strength: string;
  attention: string;
  recommendation: string;
};

/** Turn one check-in into a score, a summary, and plain observations. */
export function generateInsights(checkIn: WellnessCheckIn): WellnessInsights {
  const { coreMentalState, bodyAndEnergy, cognitivePerformance, openEnded, healthInputs } = checkIn;
  const overallScore = calculateWellnessScore(checkIn);

  const readings: Reading[] = [
    {
      rating: coreMentalState.overallVibe,
      strength: "Your overall mental state is positive",
      attention: "Your mental state has been challenging this week",
      recommendation: "Consider reaching out to friends, family, or a professional for support",
    },
    {
      rating: coreMentalState.stressLoad,
      strength: "You are managing stress effectively",
      attention: "Stress levels have been elevated",
      recommendation: "Try breathing exercises, mindfulness, or movement when stress spikes",
    },
    {
      rating: coreMentalState.recoverySpeed,
      strength: "You bounce back quickly from challenges",
      attention: "Recovery from stress has been slow",
      recommendation: "Protect time for rest and recovery activities",
    },
    {
      rating: bodyAndEnergy.energyMotivation,
      strength: "Your energy levels are strong",
      attention: "Energy and motivation have been low",
      recommendation: "Review your meals, sleep schedule, and physical activity",
    },
    {
      rating: bodyAndEnergy.sleepQuality,
      strength: "Your sleep quality is good",
      attention: "Sleep quality needs improvement",
      recommendation: "Keep a consistent sleep routine and limit screens before bed",
    },
    {
      rating: cognitivePerformance.focusClarity,
      strength: "Your mental clarity and focus are sharp",
      attention: "Focus and clarity have been challenging",
      recommendation: "Take regular breaks, practice mindfulness, and review your workload",
    },
  ];

  const strengths: string[] = [];
  const areasForAttention: string[] = [];
  const recommendations: string[] = [];

  for (const reading of readings) {
    if (reading.rating === null) continue;
    if (reading.rating >= HIGH) strengths.push(reading.strength);
    else if (reading.rating <= LOW) {
      areasForAttention.push(reading.attention);
      recommendations.push(reading.recommendation);
    }
  }

  const calmHelpers = openEnded.calmHelpers.trim();
  if (calmHelpers) recommendations.push(`Keep doing what helped: ${calmHelpers}`);

  if (openEnded.mentalUnloading.trim().length > 20) {
    strengths.push("You wrote your thoughts out, which is a habit worth keeping");
    recommendations.push("Unloading your thoughts regularly can reduce mental clutter");
  }

  recommendations.push(...analyzeHealthInputs(healthInputs));

  let summary: string;
  if (overallScore >= 80)
    summary = "A good week. Most wellness areas are steady, so keep the momentum.";
  else if (overallScore >= 60)
    summary = "A decent week with a few areas to watch. Small changes go a long way.";
  else if (overallScore >= 40)
    summary = "A demanding week. Self-care and support are worth prioritising.";
  else
    summary =
      "A hard week. Please prioritise your wellbeing, and seek professional support if this continues.";

  if (recommendations.length === 0)
    recommendations.push("Nothing stands out to change. Keep your current wellness habits.");

  return { overallScore, summary, strengths, areasForAttention, recommendations };
}

/** Every rating question is required; open-ended and lab fields are not. */
export function validateCheckIn(checkIn: WellnessCheckIn): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  for (const question of WELLNESS_QUESTIONS) {
    const value = (checkIn[question.section] as Record<string, WellnessRating | null>)[
      question.field
    ];
    if (value === null) {
      errors.push(`${question.label} is required`);
      continue;
    }
    if (value < 1 || value > 5) errors.push(`${question.label} must be between 1 and 5`);
  }

  return { valid: errors.length === 0, errors };
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * Rebuilds a check-in from a stored draft. Anything missing or malformed falls
 * back to the empty value, so a stale or edited draft cannot break the form.
 */
export function restoreCheckIn(raw: unknown): WellnessCheckIn {
  const checkIn = emptyCheckIn();
  if (!isRecord(raw)) return checkIn;

  for (const question of WELLNESS_QUESTIONS) {
    const section = raw[question.section];
    const value = isRecord(section) ? section[question.field] : null;
    if (typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 5) {
      (checkIn[question.section] as Record<string, WellnessRating | null>)[question.field] =
        value as WellnessRating;
    }
  }

  const openEnded = isRecord(raw.openEnded) ? raw.openEnded : {};
  for (const field of Object.keys(checkIn.openEnded) as (keyof OpenEndedResponses)[]) {
    const value = openEnded[field];
    if (typeof value === "string") checkIn.openEnded[field] = value;
  }

  const healthInputs = isRecord(raw.healthInputs) ? raw.healthInputs : {};
  for (const field of Object.keys(checkIn.healthInputs) as (keyof HealthInputs)[]) {
    const value = healthInputs[field];
    if (typeof value === "number" && Number.isFinite(value) && value >= 0) {
      checkIn.healthInputs[field] = value;
    }
  }

  return checkIn;
}
