import { v } from "convex/values";
import { internal } from "../_generated/api";
import { action } from "../_generated/server";
import { requireIdentity } from "../lib/authz";
import { buildSignalGroups, detectConditions } from "./lib/conditions";
import { extractMarkers } from "./lib/markers";
import { validateReportText } from "./lib/report";
import { calculateTargets, macroSplit } from "./lib/targets";
import { buildWeek, type DietType, type MealPlan } from "./lib/week";

export type GenerateResult =
  | { status: "ready"; plan: MealPlan }
  | { status: "rejected"; message: string };

/**
 * The browser reads the PDF and sends only its text. That text lives in this
 * handler's memory for one call. It is never stored, never passed to a mutation,
 * and never logged.
 */
export const generatePlan = action({
  args: {
    reportText: v.string(),
    reportName: v.string(),
    profile: v.object({
      age: v.number(),
      gender: v.union(v.literal("female"), v.literal("male"), v.literal("other")),
      heightCm: v.number(),
      weightKg: v.number(),
    }),
    goal: v.union(v.literal("weightLoss"), v.literal("maintenance"), v.literal("weightGain")),
    dietType: v.union(
      v.literal("ketoVegetarian"),
      v.literal("ketoVegan"),
      v.literal("ketoNonVegetarian"),
    ),
    idempotencyKey: v.string(),
  },
  handler: async (ctx, args): Promise<GenerateResult> => {
    const identity = requireIdentity(await ctx.auth.getUserIdentity());

    const textCheck = validateReportText(args.reportText);
    if (!textCheck.ok) return { status: "rejected", message: textCheck.reason };

    const extraction = extractMarkers(args.reportText);
    if (!extraction.readable)
      return {
        status: "rejected",
        message: extraction.message ?? "Blood report could not be read.",
      };

    const conditions = detectConditions(extraction.markers, args.profile.gender);
    const targets = calculateTargets(args.profile, args.goal, extraction.markers);
    const dietType = args.dietType as DietType;
    const { days, groceries } = buildWeek(dietType, targets);

    const plan: MealPlan = {
      version: 1,
      generatedAt: Date.now(),
      profile: args.profile,
      goal: args.goal,
      dietType,
      reportName: args.reportName,
      markers: extraction.markers,
      conditions,
      signals: buildSignalGroups(extraction.markers, conditions),
      targets,
      macroSplit: macroSplit(targets),
      markerCount: extraction.detected.length,
      lowConfidence: extraction.lowConfidence,
      days,
      groceries,
    };

    await ctx.runMutation(internal.meals.plans.savePlan, {
      clerkUserId: identity.subject,
      contentJson: JSON.stringify(plan),
      markerCount: plan.markerCount,
      idempotencyKey: args.idempotencyKey,
    });

    return { status: "ready", plan };
  },
});
