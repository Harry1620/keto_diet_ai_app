import { ConvexError, v } from "convex/values";
import { query } from "./_generated/server";
import { activeUser } from "./accounts";

// The caseload of one workspace: accepted clients plus invitations still waiting to
// be redeemed, so a professional sees everyone they have reached out to.
export const listForWorkspace = query({
  args: { workspaceSlug: v.string() },
  handler: async (ctx, args) => {
    const { user } = await activeUser(ctx);
    const workspace = await ctx.db
      .query("workspaces")
      .withIndex("by_slug", (q) => q.eq("slug", args.workspaceSlug))
      .unique();
    if (workspace?.status !== "active") throw new ConvexError("Workspace access denied.");
    const member = await ctx.db
      .query("workspaceMembers")
      .withIndex("by_workspace_user", (q) =>
        q.eq("workspaceId", workspace._id).eq("userId", user._id),
      )
      .unique();
    if (!member) throw new ConvexError("Workspace access denied.");

    const relationships = await ctx.db
      .query("relationships")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", workspace._id))
      .collect();
    const rows: {
      id: string;
      name: string;
      email?: string;
      status: "invited" | "active" | "paused";
      since: number;
    }[] = [];
    for (const relationship of relationships) {
      if (relationship.status === "ended") continue;
      const client = await ctx.db.get(relationship.clientId);
      if (client?.status !== "active" && client?.status !== "invited") continue;
      rows.push({
        id: relationship._id,
        name: client.displayName,
        email: client.email,
        status: relationship.status === "paused" ? "paused" : "active",
        since: relationship.startedAt ?? relationship.createdAt,
      });
    }

    // Invitations only become relationships once accepted, so pending ones are listed
    // from their own table.
    const invitations = await ctx.db
      .query("clientInvitations")
      .withIndex("by_workspace_client", (q) => q.eq("workspaceId", workspace._id))
      .collect();
    const now = Date.now();
    for (const invitation of invitations) {
      if (invitation.status !== "pending" || invitation.expiresAt <= now) continue;
      rows.push({
        id: invitation._id,
        name: invitation.email,
        email: invitation.email,
        status: "invited",
        since: invitation.createdAt,
      });
    }

    return rows.sort((a, b) => b.since - a.since);
  },
});
