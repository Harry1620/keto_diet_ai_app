import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { type QueryCtx, query } from "./_generated/server";
import { activeUser } from "./accounts";

export type CaseloadRow = {
  clientId: Id<"clients">;
  relationshipId: Id<"relationships"> | null;
  name: string;
  email: string | null;
  status: "invited" | "active" | "paused" | "ended";
  consentStatus: "pending" | "granted" | "withdrawn" | null;
  program: string | null;
  lastCheckInAt: number | null;
  openTasks: number;
  invitationExpiresAt: number | null;
  invitationId: Id<"clientInvitations"> | null;
};

/**
 * Membership is the access check: a workspace the caller is not a member of is
 * reported as denied rather than missing, matching invitations.create.
 */
async function memberWorkspace(ctx: QueryCtx, slug: string, userId: Id<"users">) {
  const workspace = await ctx.db
    .query("workspaces")
    .withIndex("by_slug", (q) => q.eq("slug", slug))
    .unique();
  if (workspace?.status !== "active") throw new ConvexError("Workspace access denied.");
  const member = await ctx.db
    .query("workspaceMembers")
    .withIndex("by_workspace_user", (q) => q.eq("workspaceId", workspace._id).eq("userId", userId))
    .unique();
  if (!member) throw new ConvexError("Workspace access denied.");
  return workspace;
}

/** Per-client care signals. Read once per row, so it stays proportional to the caseload. */
async function careSignals(ctx: QueryCtx, workspaceId: Id<"workspaces">, clientId: Id<"clients">) {
  const [program, lastCheckIn, openTasks] = await Promise.all([
    ctx.db
      .query("programs")
      .withIndex("by_workspace_client", (q) =>
        q.eq("workspaceId", workspaceId).eq("clientId", clientId),
      )
      .order("desc")
      .first(),
    ctx.db
      .query("checkIns")
      .withIndex("by_workspace_client", (q) =>
        q.eq("workspaceId", workspaceId).eq("clientId", clientId),
      )
      .order("desc")
      .first(),
    ctx.db
      .query("tasks")
      .withIndex("by_workspace_client_status", (q) =>
        q.eq("workspaceId", workspaceId).eq("clientId", clientId).eq("status", "open"),
      )
      .collect(),
  ]);
  return {
    program: program?.name ?? null,
    lastCheckInAt: lastCheckIn?.submittedAt ?? null,
    openTasks: openTasks.length,
  };
}

function row(client: Doc<"clients">, rest: Omit<CaseloadRow, "clientId" | "name" | "email">) {
  return {
    clientId: client._id,
    name: client.displayName,
    email: client.email ?? null,
    ...rest,
  } satisfies CaseloadRow;
}

/**
 * The caseload is two populations that the professional has to tell apart: people
 * who accepted an invitation and have a relationship, and invitations still
 * outstanding. Both are returned so a pending invite is visible instead of
 * looking like the invitation was lost.
 */
export const caseload = query({
  args: { workspaceSlug: v.string() },
  handler: async (ctx, args) => {
    const { user } = await activeUser(ctx);
    const workspace = await memberWorkspace(ctx, args.workspaceSlug, user._id);

    const relationships = await ctx.db
      .query("relationships")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", workspace._id))
      .collect();
    const connected: CaseloadRow[] = [];
    for (const relationship of relationships) {
      if (relationship.status === "ended") continue;
      const client = await ctx.db.get(relationship.clientId);
      if (!client || client.status === "merged" || client.status === "closed") continue;
      connected.push(
        row(client, {
          relationshipId: relationship._id,
          status: relationship.status,
          consentStatus: relationship.consentStatus,
          invitationExpiresAt: null,
          invitationId: null,
          ...(await careSignals(ctx, workspace._id, client._id)),
        }),
      );
    }

    // Index prefix scan: by_workspace_client keyed on the workspace alone.
    const invitations = await ctx.db
      .query("clientInvitations")
      .withIndex("by_workspace_client", (q) => q.eq("workspaceId", workspace._id))
      .collect();
    const connectedIds = new Set(connected.map((entry) => entry.clientId));
    // An invitation sent to someone who is already connected here was answered by the
    // relationship, not by this record: the client signed in and has nothing left to
    // accept. Matching on email keeps those rows out of the caseload even when the
    // invitation minted a second client record before that was refused at creation.
    const connectedEmails = new Set(
      connected.flatMap((entry) => (entry.email ? [entry.email.toLowerCase()] : [])),
    );
    const now = Date.now();
    const pending: CaseloadRow[] = [];
    for (const invitation of invitations) {
      if (invitation.status !== "pending" || invitation.expiresAt <= now) continue;
      if (connectedIds.has(invitation.clientId)) continue;
      if (connectedEmails.has(invitation.email.toLowerCase())) continue;
      const client = await ctx.db.get(invitation.clientId);
      if (!client) continue;
      pending.push(
        row(client, {
          relationshipId: null,
          status: "invited",
          consentStatus: null,
          program: null,
          lastCheckInAt: null,
          openTasks: 0,
          invitationExpiresAt: invitation.expiresAt,
          invitationId: invitation._id,
        }),
      );
    }

    return {
      workspaceName: workspace.name,
      rows: [...connected, ...pending].sort((a, b) => a.name.localeCompare(b.name)),
    };
  },
});
