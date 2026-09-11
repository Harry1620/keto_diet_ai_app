import { v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import {
  internalMutation,
  type MutationCtx,
  mutation,
  type QueryCtx,
  query,
} from "../_generated/server";
import { requireIdentity } from "../lib/authz";
import type { MealPlan } from "./lib/week";

async function currentUser(ctx: QueryCtx | MutationCtx): Promise<Doc<"users">> {
  const identity = requireIdentity(await ctx.auth.getUserIdentity());
  const user = await ctx.db
    .query("users")
    .withIndex("by_clerk_user", (q) => q.eq("clerkUserId", identity.subject))
    .unique();
  if (!user) throw new Error("Profile not found");
  return user;
}

async function activePlanFor(ctx: QueryCtx | MutationCtx, ownerId: Id<"users">) {
  const plans = await ctx.db
    .query("personalPlans")
    .withIndex("by_owner_module", (q) => q.eq("ownerId", ownerId).eq("module", "meals"))
    .collect();
  return plans.find((plan) => plan.status === "active") ?? null;
}

export const getActivePlan = query({
  args: {},
  handler: async (ctx) => {
    const user = await currentUser(ctx);
    const plan = await activePlanFor(ctx, user._id);
    if (!plan) return null;
    return JSON.parse(plan.contentJson) as MealPlan;
  },
});

export const clearPlan = mutation({
  args: {},
  handler: async (ctx) => {
    const user = await currentUser(ctx);
    const plan = await activePlanFor(ctx, user._id);
    if (!plan) return null;
    await ctx.db.patch(plan._id, { status: "archived", updatedAt: Date.now() });
    return null;
  },
});

/**
 * Only the generated plan crosses this boundary. The report bytes and the text
 * pulled out of them stay inside the action and are never written anywhere.
 */
export const savePlan = internalMutation({
  args: {
    clerkUserId: v.string(),
    contentJson: v.string(),
    markerCount: v.number(),
    idempotencyKey: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_user", (q) => q.eq("clerkUserId", args.clerkUserId))
      .unique();
    if (!user) throw new Error("Profile not found");

    const now = Date.now();
    const scopeKey = user._id;
    const existing = await ctx.db
      .query("idempotencyRecords")
      .withIndex("by_scope_operation_key", (q) =>
        q.eq("scopeKey", scopeKey).eq("operation", "meals.generate").eq("key", args.idempotencyKey),
      )
      .unique();
    if (existing && existing.expiresAt > now) return existing.resultId ?? null;

    const previous = await activePlanFor(ctx, user._id);
    if (previous) await ctx.db.patch(previous._id, { status: "archived", updatedAt: now });

    const planId = await ctx.db.insert("personalPlans", {
      ownerId: user._id,
      module: "meals",
      contentJson: args.contentJson,
      status: "active",
      createdAt: now,
      updatedAt: now,
    });

    await ctx.db.insert("idempotencyRecords", {
      scopeKey,
      operation: "meals.generate",
      key: args.idempotencyKey,
      resultId: planId,
      expiresAt: now + 24 * 60 * 60 * 1000,
      createdAt: now,
    });

    // Marker values and the report name stay out of the audit trail on purpose.
    await ctx.db.insert("auditEvents", {
      actorId: user._id,
      action: "meals.plan.generated",
      targetType: "personalPlans",
      targetId: planId,
      traceId: args.idempotencyKey,
      metadataJson: JSON.stringify({ markerCount: args.markerCount }),
      occurredAt: now,
    });

    return planId;
  },
});
