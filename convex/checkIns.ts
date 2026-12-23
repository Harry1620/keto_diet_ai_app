import { ConvexError, v } from "convex/values";
import { checkInSchema } from "../src/features/clients/check-ins";
import { mutation } from "./_generated/server";
import { activeUser } from "./accounts";
import { clientForIdentity } from "./invitations";

const unavailable = "This care relationship is not available.";

/**
 * A client's weekly check-in for one relationship. The relationship must belong to
 * the caller's own client record and still be active with consent granted, the same
 * test accounts.current uses to list the portals a client can open.
 */
export const submit = mutation({
  args: {
    relationshipId: v.id("relationships"),
    wins: v.string(),
    blockers: v.string(),
    supportRequest: v.string(),
  },
  handler: async (ctx, args) => {
    const { identity, user } = await activeUser(ctx);
    const parsed = checkInSchema.safeParse(args);
    if (!parsed.success) throw new ConvexError(parsed.error.issues[0].message);
    const client = await clientForIdentity(ctx, identity.subject);
    const relationship = await ctx.db.get(args.relationshipId);
    if (
      !client ||
      relationship?.clientId !== client._id ||
      relationship.status !== "active" ||
      relationship.consentStatus !== "granted"
    )
      throw new ConvexError(unavailable);
    const workspace = await ctx.db.get(relationship.workspaceId);
    if (workspace?.status !== "active") throw new ConvexError(unavailable);
    await ctx.db.insert("checkIns", {
      workspaceId: relationship.workspaceId,
      clientId: client._id,
      relationshipId: relationship._id,
      submittedBy: user._id,
      ...parsed.data,
      submittedAt: Date.now(),
    });
  },
});
