/**
 * Daily calorie and macro targets from body details, goal, and glucose markers.
 * Mifflin-St Jeor basal rate with a light activity factor.
 */

import type { Gender } from "./conditions";
import type { CanonicalBloodMarkers } from "./markers";

export type Goal = "weightLoss" | "maintenance" | "weightGain";

export type PlanProfile = {
  age: number;
  gender: Gender;
  heightCm: number;
  weightKg: number;
};

export type NutritionTargets = {
  calories: number;
  proteinGrams: number;
  fatGrams: number;
  netCarbsRange: [number, number];
};

export type MacroSplit = { protein: number; fat: number; carbs: number };

const ACTIVITY_FACTOR = 1.2;
const MIN_CALORIES = 1200;
const MAX_CALORIES = 4000;
const MIN_FAT_GRAMS = 60;

export function calculateTargets(
  profile: PlanProfile,
  goal: Goal,
  markers: CanonicalBloodMarkers,
): NutritionTargets {
  const genderOffset = profile.gender === "male" ? 5 : -161;
  const basalRate =
    10 * profile.weightKg + 6.25 * profile.heightCm - 5 * profile.age + genderOffset;
  const maintenance = Math.round(basalRate * ACTIVITY_FACTOR);
  const adjusted =
    goal === "weightLoss"
      ? maintenance - 500
      : goal === "weightGain"
        ? maintenance + 300
        : maintenance;
  const calories = Math.min(MAX_CALORIES, Math.max(MIN_CALORIES, adjusted));

  const glucoseConcern =
    (markers.hba1c !== null && markers.hba1c >= 5.7) ||
    (markers.fastingGlucose !== null && markers.fastingGlucose >= 100);
  const netCarbsRange: [number, number] = glucoseConcern ? [20, 30] : [20, 50];

  const proteinPerKg = goal === "weightGain" ? 1.6 : goal === "weightLoss" ? 1.3 : 1.4;
  const proteinGrams = Math.round(profile.weightKg * proteinPerKg);
  const fatGrams = Math.max(
    MIN_FAT_GRAMS,
    Math.round((calories - netCarbsRange[1] * 4 - proteinGrams * 4) / 9),
  );

  return { calories, proteinGrams, fatGrams, netCarbsRange };
}

/** Whole percentages that sum to 100, for the macro ring. */
export function macroSplit(targets: NutritionTargets): MacroSplit {
  const proteinCalories = targets.proteinGrams * 4;
  const fatCalories = targets.fatGrams * 9;
  const carbCalories = targets.netCarbsRange[1] * 4;
  const total = proteinCalories + fatCalories + carbCalories;
  const protein = Math.round((proteinCalories / total) * 100);
  const fat = Math.round((fatCalories / total) * 100);
  return { protein, fat, carbs: 100 - protein - fat };
}
