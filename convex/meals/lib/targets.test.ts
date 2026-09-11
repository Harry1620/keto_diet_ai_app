import { describe, expect, it } from "vitest";
import { emptyMarkers } from "./markers";
import { calculateTargets, macroSplit, type PlanProfile } from "./targets";

const profile: PlanProfile = { age: 35, gender: "female", heightCm: 165, weightKg: 70 };

describe("calculateTargets", () => {
  it("takes 500 calories off maintenance for weight loss", () => {
    const larger: PlanProfile = { age: 35, gender: "male", heightCm: 180, weightKg: 80 };
    const maintenance = calculateTargets(larger, "maintenance", emptyMarkers());
    const loss = calculateTargets(larger, "weightLoss", emptyMarkers());

    expect(maintenance.calories - loss.calories).toBe(500);
  });

  it("never drops below the 1200 calorie floor", () => {
    const small: PlanProfile = { age: 70, gender: "female", heightCm: 150, weightKg: 45 };

    expect(calculateTargets(small, "weightLoss", emptyMarkers()).calories).toBe(1200);
  });

  it("tightens net carbs when glucose markers are raised", () => {
    expect(calculateTargets(profile, "weightLoss", emptyMarkers()).netCarbsRange).toEqual([20, 50]);
    expect(
      calculateTargets(profile, "weightLoss", { ...emptyMarkers(), hba1c: 5.7 }).netCarbsRange,
    ).toEqual([20, 30]);
    expect(
      calculateTargets(profile, "weightLoss", { ...emptyMarkers(), fastingGlucose: 100 })
        .netCarbsRange,
    ).toEqual([20, 30]);
  });

  it("scales protein with the goal", () => {
    const gain = calculateTargets(profile, "weightGain", emptyMarkers());
    const loss = calculateTargets(profile, "weightLoss", emptyMarkers());

    expect(gain.proteinGrams).toBeGreaterThan(loss.proteinGrams);
  });
});

describe("macroSplit", () => {
  it("returns whole percentages that sum to 100", () => {
    const split = macroSplit(calculateTargets(profile, "weightLoss", emptyMarkers()));

    expect(split.protein + split.fat + split.carbs).toBe(100);
    expect(split.fat).toBeGreaterThan(split.carbs);
  });
});
