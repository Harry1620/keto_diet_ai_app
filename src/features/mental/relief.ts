/**
 * Quick relief: the feelings a person can pick from and the guided exercises
 * offered for each one. Exercises are general wellness practices, not therapy.
 */

export type ReliefIcon =
  | "breath"
  | "wave"
  | "spark"
  | "body"
  | "ground"
  | "walk"
  | "stretch"
  | "eye"
  | "target"
  | "notebook"
  | "thought"
  | "gratitude";

export type SituationId = "stressed" | "anxious" | "low-energy" | "unfocused" | "need-reset";

export type Situation = {
  id: SituationId;
  label: string;
  description: string;
  icon: ReliefIcon;
};

export type ActionType = "breathing" | "grounding" | "movement" | "journaling" | "mindfulness";

export type BreathPattern = { inhale: number; hold: number; exhale: number };

export type ReliefAction = {
  id: string;
  title: string;
  duration: string;
  description: string;
  type: ActionType;
  icon: ReliefIcon;
  steps?: string[];
  breathPattern?: BreathPattern;
  journalPrompts?: string[];
};

export const BREATH_CYCLES = 4;

export const SITUATIONS: Situation[] = [
  {
    id: "stressed",
    label: "Stressed",
    description: "Feeling overwhelmed or tense",
    icon: "wave",
  },
  { id: "anxious", label: "Anxious", description: "Worried or on edge", icon: "thought" },
  { id: "low-energy", label: "Low energy", description: "Tired or unmotivated", icon: "spark" },
  {
    id: "unfocused",
    label: "Scattered",
    description: "Cannot focus or concentrate",
    icon: "target",
  },
  {
    id: "need-reset",
    label: "Need a reset",
    description: "Just need a short break",
    icon: "breath",
  },
];

export const ACTIONS: Record<SituationId, ReliefAction[]> = {
  stressed: [
    {
      id: "box-breathing",
      title: "Box breathing",
      duration: "2 min",
      description: "An even four-count rhythm that settles a racing system.",
      type: "breathing",
      icon: "breath",
      breathPattern: { inhale: 4, hold: 4, exhale: 4 },
    },
    {
      id: "body-scan",
      title: "Quick body scan",
      duration: "3 min",
      description: "Release tension you might be holding without noticing.",
      type: "mindfulness",
      icon: "body",
      steps: [
        "Close your eyes and take a deep breath",
        "Notice your forehead and jaw, then let them relax",
        "Drop your shoulders away from your ears",
        "Unclench your hands and let the fingers go soft",
        "Feel your feet on the ground",
        "Take three slow breaths",
      ],
    },
    {
      id: "stress-journal",
      title: "Brain dump",
      duration: "5 min",
      description: "Move the noise out of your head and onto the page.",
      type: "journaling",
      icon: "notebook",
      journalPrompts: [
        "What is taking up the most mental space right now?",
        "What is one thing I can do about it today?",
        "What is outside my control that I need to let go of?",
      ],
    },
  ],
  anxious: [
    {
      id: "grounding-54321",
      title: "5-4-3-2-1 grounding",
      duration: "3 min",
      description: "Anchor yourself to the present moment through your senses.",
      type: "grounding",
      icon: "ground",
      steps: [
        "Five things you can see, looking around slowly",
        "Four things you can touch, feeling the textures",
        "Three things you can hear, listening carefully",
        "Two things you can smell, or imagine smelling",
        "One thing you can taste, or a sip of water",
      ],
    },
    {
      id: "478-breathing",
      title: "4-7-8 calm breathing",
      duration: "3 min",
      description: "A long exhale that slows the nervous system down.",
      type: "breathing",
      icon: "wave",
      breathPattern: { inhale: 4, hold: 7, exhale: 8 },
    },
    {
      id: "anxiety-reframe",
      title: "Thought check",
      duration: "5 min",
      description: "Put an anxious thought next to the evidence for it.",
      type: "journaling",
      icon: "thought",
      journalPrompts: [
        "What am I worried about, specifically?",
        "What is the actual evidence for this worry?",
        "What would I tell a friend in this situation?",
        "What is the most likely outcome?",
      ],
    },
  ],
  "low-energy": [
    {
      id: "energizing-breath",
      title: "Energizing breath",
      duration: "1 min",
      description: "A quick, even rhythm to lift alertness.",
      type: "breathing",
      icon: "spark",
      breathPattern: { inhale: 2, hold: 0, exhale: 2 },
    },
    {
      id: "micro-movement",
      title: "Micro movement",
      duration: "2 min",
      description: "Get your blood moving without leaving your spot.",
      type: "movement",
      icon: "walk",
      steps: [
        "Stand up and stretch your arms overhead",
        "Roll your shoulders back five times",
        "March in place for thirty seconds",
        "Do five gentle squats or knee lifts",
        "Shake out your hands and arms",
        "Take three deep breaths",
      ],
    },
    {
      id: "motivation-prompt",
      title: "Motivation finder",
      duration: "3 min",
      description: "Reconnect with the reason behind the effort.",
      type: "journaling",
      icon: "target",
      journalPrompts: [
        "What is one small win I can get today?",
        "What made me feel accomplished recently?",
        "Who am I doing this for?",
      ],
    },
  ],
  unfocused: [
    {
      id: "focus-reset",
      title: "Focus reset",
      duration: "2 min",
      description: "Clear the mental clutter and set one intention.",
      type: "mindfulness",
      icon: "target",
      steps: [
        "Close everything except what you need",
        "Take five slow, deep breaths",
        "Say out loud what you will focus on for the next twenty-five minutes",
        "Set a timer and begin",
        "When distracted, take one breath and return",
      ],
    },
    {
      id: "eye-focus",
      title: "Eye reset",
      duration: "1 min",
      description: "Rest your eyes and reset your attention.",
      type: "movement",
      icon: "eye",
      steps: [
        "Look away from the screen",
        "Focus on something far away for twenty seconds",
        "Close your eyes and breathe slowly",
        "Gently massage your temples",
        "Open your eyes and blink ten times",
        "Return to what you were doing",
      ],
    },
  ],
  "need-reset": [
    {
      id: "quick-breath",
      title: "Quick breath break",
      duration: "1 min",
      description: "A simple reset in about sixty seconds.",
      type: "breathing",
      icon: "breath",
      breathPattern: { inhale: 4, hold: 4, exhale: 4 },
    },
    {
      id: "gratitude-moment",
      title: "Gratitude moment",
      duration: "2 min",
      description: "Shift perspective by naming what is already good.",
      type: "journaling",
      icon: "gratitude",
      journalPrompts: [
        "Three things I am grateful for right now",
        "One person who made my life better recently",
        "One thing about myself I appreciate",
      ],
    },
    {
      id: "stretch-reset",
      title: "Desk stretch",
      duration: "2 min",
      description: "A physical reset you can do beside your chair.",
      type: "movement",
      icon: "stretch",
      steps: [
        "Interlace your fingers and stretch your arms up",
        "Tilt your head left, then right, holding ten seconds each",
        "Roll your shoulders forward, then back",
        "Twist your torso left, then right",
        "Stand up and reach for your toes or knees",
        "Shake everything out",
      ],
    },
  ],
};

export const ACTION_TYPE_LABELS: Record<ActionType, string> = {
  breathing: "Breathing",
  grounding: "Grounding",
  movement: "Movement",
  journaling: "Journaling",
  mindfulness: "Mindfulness",
};

export type BreathPhase = "ready" | "inhale" | "hold" | "exhale";

export type BreathState = {
  phase: BreathPhase;
  remaining: number;
  cycle: number;
  done: boolean;
};

/** Seconds of lead-in before the first inhale. */
export const READY_COUNT = 3;

export function freshBreath(): BreathState {
  return { phase: "ready", remaining: READY_COUNT, cycle: 0, done: false };
}

/** The phase a breathing exercise moves through, in order, for one cycle. */
export function nextBreathPhase(
  phase: "inhale" | "hold" | "exhale",
  pattern: BreathPattern,
): "inhale" | "hold" | "exhale" {
  if (phase === "inhale") return pattern.hold > 0 ? "hold" : "exhale";
  if (phase === "hold") return "exhale";
  return "inhale";
}

/** One second of the exercise: count down, then move to the next phase. */
export function advanceBreath(state: BreathState, pattern: BreathPattern): BreathState {
  if (state.done) return state;
  if (state.remaining > 1) return { ...state, remaining: state.remaining - 1 };

  if (state.phase === "ready")
    return { phase: "inhale", remaining: pattern.inhale, cycle: 0, done: false };

  const cycle = state.phase === "exhale" ? state.cycle + 1 : state.cycle;
  if (cycle >= BREATH_CYCLES) return { ...state, remaining: 0, cycle, done: true };

  const phase = nextBreathPhase(state.phase, pattern);
  return { phase, remaining: pattern[phase], cycle, done: false };
}
