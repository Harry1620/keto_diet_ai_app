import { ConvexError, v } from "convex/values";
import { nutritionWeekSchema, weekKeySchema } from "../src/features/nutrition/model";
import { mutation, query } from "./_generated/server";
import { activeUser } from "./accounts";

export const getWeek = query({
  args: { week: v.string() },
  handler: async (ctx, args) => {
    const { user } = await activeUser(ctx);
    const week = weekKeySchema.parse(args.week);
    const record = await ctx.db
      .query("nutritionWeeks")
      .withIndex("by_owner_week", (q) => q.eq("ownerId", user._id).eq("week", week))
      .unique();
    return record
      ? {
          plan: nutritionWeekSchema.parse(JSON.parse(record.contentJson)),
          revision: record.revision,
        }
      : null;
  },
});

export const saveWeek = mutation({
  args: { week: v.string(), contentJson: v.string(), revision: v.number() },
  handler: async (ctx, args) => {
    const { user } = await activeUser(ctx);
    const week = weekKeySchema.parse(args.week);
    if (args.contentJson.length > 100000) throw new ConvexError("This plan is too large to save.");
    const plan = nutritionWeekSchema.parse(JSON.parse(args.contentJson));
    const existing = await ctx.db
      .query("nutritionWeeks")
      .withIndex("by_owner_week", (q) => q.eq("ownerId", user._id).eq("week", week))
      .unique();
    if ((existing?.revision ?? 0) !== args.revision) {
      throw new ConvexError(
        "This week changed in another session. Copy your changes, then reload before saving.",
      );
    }
    const revision = args.revision + 1;
    const data = { contentJson: JSON.stringify(plan), revision, updatedAt: Date.now() };
    if (existing) await ctx.db.patch(existing._id, data);
    else await ctx.db.insert("nutritionWeeks", { ownerId: user._id, week, ...data });
    return revision;
  },
});
