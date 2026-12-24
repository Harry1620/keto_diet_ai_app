"use client";

import { api } from "@convex/_generated/api";
import type { MealPlan } from "@convex/meals/lib/week";
import { useAction, useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { readReportText } from "@/features/meal/read-report";

export type PlanIntake = {
  report: File;
  profile: {
    age: number;
    gender: "female" | "male" | "other";
    heightCm: number;
    weightKg: number;
  };
  goal: "weightLoss" | "maintenance" | "weightGain";
  dietType: "ketoVegetarian" | "ketoVegan" | "ketoNonVegetarian";
};

export type MealPlanState = {
  isLoading: boolean;
  plan: MealPlan | null;
  error: string;
  isGenerating: boolean;
  generate: (intake: PlanIntake) => Promise<void>;
  clear: () => Promise<void>;
};

/**
 * Requires a Convex client, so only call this below a configured provider. The
 * PDF never leaves the browser: its text is handed to the action and dropped
 * when the call resolves.
 */
export function useMealPlan(): MealPlanState {
  const storedPlan = useQuery(api.meals.plans.getActivePlan, {});
  const generatePlan = useAction(api.meals.generate.generatePlan);
  const clearPlan = useMutation(api.meals.plans.clearPlan);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState("");

  async function generate(intake: PlanIntake) {
    setIsGenerating(true);
    setError("");
    try {
      const report = await readReportText(intake.report);
      if (!report.ok) {
        setError(report.reason);
        return;
      }
      const result = await generatePlan({
        reportText: report.text,
        reportName: intake.report.name,
        profile: intake.profile,
        goal: intake.goal,
        dietType: intake.dietType,
        idempotencyKey: crypto.randomUUID(),
      });
      if (result.status === "rejected") setError(result.message);
    } catch {
      setError("We could not build your plan. Try again in a moment.");
    } finally {
      setIsGenerating(false);
    }
  }

  async function clear() {
    setError("");
    await clearPlan({});
  }

  return {
    isLoading: storedPlan === undefined,
    plan: storedPlan ?? null,
    error,
    isGenerating,
    generate,
    clear,
  };
}
