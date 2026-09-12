import { buildSignalGroups, detectConditions } from "@convex/meals/lib/conditions";
import { emptyMarkers } from "@convex/meals/lib/markers";
import { calculateTargets, macroSplit } from "@convex/meals/lib/targets";
import { buildWeek, type MealPlan } from "@convex/meals/lib/week";

/**
 * Sample plan for deployments without Convex configured, so the portal still
 * demonstrates the week. Built with the real generator, not hand-written data.
 */
export function demoMealPlan(): MealPlan {
  const profile = { age: 35, gender: "female" as const, heightCm: 165, weightKg: 70 };
  const markers = { ...emptyMarkers(), hba1c: 5.9, ldl: 142, hdl: 46, triglycerides: 168 };
  const conditions = detectConditions(markers, profile.gender);
  const targets = calculateTargets(profile, "weightLoss", markers);
  const { days, groceries } = buildWeek("ketoVegetarian", targets);

  return {
    version: 1,
    generatedAt: Date.parse("2026-09-11T09:00:00Z"),
    profile,
    goal: "weightLoss",
    dietType: "ketoVegetarian",
    reportName: "Sample panel",
    markers,
    conditions,
    signals: buildSignalGroups(markers, conditions),
    targets,
    macroSplit: macroSplit(targets),
    markerCount: 4,
    lowConfidence: false,
    days,
    groceries,
  };
}
