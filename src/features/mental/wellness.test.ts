import { describe, expect, it } from "vitest";
import { ACTIONS, nextBreathPhase, SITUATIONS } from "./relief";
import {
  calculateWellnessScore,
  emptyCheckIn,
  generateInsights,
  validateCheckIn,
  type WellnessCheckIn,
  type WellnessRating,
} from "./wellness";

function answered(rating: WellnessRating): WellnessCheckIn {
  const checkIn = emptyCheckIn();
  return {
    ...checkIn,
    coreMentalState: { overallVibe: rating, stressLoad: rating, recoverySpeed: rating },
    bodyAndEnergy: { energyMotivation: rating, sleepQuality: rating },
    cognitivePerformance: { focusClarity: rating },
  };
}

describe("wellness scoring", () => {
  it("maps the rating average onto a 0 to 100 scale", () => {
    expect(calculateWellnessScore(answered(5))).toBe(100);
    expect(calculateWellnessScore(answered(3))).toBe(60);
    expect(calculateWellnessScore(emptyCheckIn())).toBe(0);
  });

  it("reads high ratings as strengths and low ratings as attention areas", () => {
    const strong = generateInsights(answered(5));
    expect(strong.strengths).toHaveLength(6);
    expect(strong.areasForAttention).toHaveLength(0);
    expect(strong.recommendations).not.toHaveLength(0);

    const struggling = generateInsights(answered(1));
    expect(struggling.strengths).toHaveLength(0);
    expect(struggling.areasForAttention).toHaveLength(6);
  });

  it("keeps lab values as talking points, not conclusions", () => {
    const checkIn = answered(4);
    checkIn.healthInputs = { vitaminB12: 120, vitaminD: 15, ferritin: 10, tsh: 6, crp: 5 };
    const insights = generateInsights(checkIn);
    expect(insights.recommendations.join(" ")).toContain("doctor");
  });

  it("echoes what already helped and credits journalling", () => {
    const checkIn = answered(3);
    checkIn.openEnded.calmHelpers = "morning walks";
    checkIn.openEnded.mentalUnloading = "A long week, but the evenings were calmer than usual.";
    const insights = generateInsights(checkIn);
    expect(insights.recommendations).toContain("Keep doing what helped: morning walks");
    expect(insights.strengths).toContain(
      "You wrote your thoughts out, which is a habit worth keeping",
    );
  });
});

describe("check-in validation", () => {
  it("requires every rating question", () => {
    const result = validateCheckIn(emptyCheckIn());
    expect(result.valid).toBe(false);
    expect(result.errors).toHaveLength(6);
  });

  it("accepts a fully rated check-in with empty optional fields", () => {
    expect(validateCheckIn(answered(3))).toEqual({ valid: true, errors: [] });
  });
});

describe("quick relief", () => {
  it("offers at least one exercise for every feeling", () => {
    for (const situation of SITUATIONS) {
      expect(ACTIONS[situation.id].length).toBeGreaterThan(0);
    }
  });

  it("skips the hold phase when the pattern has none", () => {
    expect(nextBreathPhase("inhale", { inhale: 4, hold: 4, exhale: 4 })).toBe("hold");
    expect(nextBreathPhase("inhale", { inhale: 2, hold: 0, exhale: 2 })).toBe("exhale");
    expect(nextBreathPhase("exhale", { inhale: 4, hold: 4, exhale: 4 })).toBe("inhale");
  });
});
