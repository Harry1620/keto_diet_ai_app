import { ConvexError, v } from "convex/values";
import {
  type CaseloadSeat,
  clientInvitationSchema,
  duplicateInvitationReason,
  transitionInvitation,
} from "../src/features/clients/invitations";
import {
  clientCareRoleConflict,
  occupiesCareRole,
  professionalCareRoleConflict,
} from "../src/features/clients/relationships";
import type { Id } from "./_generated/dataModel";
import { type MutationCtx, mutation, type QueryCtx, query } from "./_generated/server";
import { activeUser, verifiedIdentity } from "./accounts";

/**
 * A client keeps at most one professional per care role: a second dietitian or a
 * second coach would leave two people owning the same plan. Relationships are
 * scanned across workspaces because the limit follows the client, not the studio,
 * and the professional's own relationship never blocks their own invitation.
 */
async function careRoleConflict(
  ctx: QueryCtx | MutationCtx,
  clientId: Id<"clients">,
  professionalUserId: Id<"users">,
) {
  const professional = await ctx.db.get(professionalUserId);
  const role = professional?.profile?.role;
  // A professional without a recorded role has no slot to collide with.
  if (!role) return null;
  const relationships = await ctx.db
    .query("relationships")
    .withIndex("by_client", (q) => q.eq("clientId", clientId))
    .collect();
  for (const relationship of relationships) {
    if (relationship.professionalUserId === professionalUserId) continue;
    if (!occupiesCareRole(relationship)) continue;
    const other = await ctx.db.get(relationship.professionalUserId);
    const workspace = await ctx.db.get(relationship.workspaceId);
    if (other?.status !== "active" || workspace?.status !== "active") continue;
    if (other.profile?.role === role) return role;
  }
  return null;
}

/** The client-side entry points all resolve the caller's client record the same way. */
export async function clientForIdentity(ctx: QueryCtx | MutationCtx, clerkUserId: string) {
  const client = await ctx.db
    .query("clients")
    .withIndex("by_clerk_user", (q) => q.eq("clerkUserId", clerkUserId))
    .unique();
  return client?.status === "active" ? client : null;
}

/**
 * Every email the workspace already holds a seat for, from both populations the
 * caseload shows: clients with a live relationship, and invitations still pending.
 */
async function caseloadSeats(ctx: MutationCtx, workspaceId: Id<"workspaces">, now: number) {
  const seats: CaseloadSeat[] = [];
  const relationships = await ctx.db
    .query("relationships")
    .withIndex("by_workspace", (q) => q.eq("workspaceId", workspaceId))
    .collect();
  for (const relationship of relationships) {
    if (relationship.status === "ended") continue;
    const client = await ctx.db.get(relationship.clientId);
    if (!client || client.status === "merged" || client.status === "closed") continue;
    seats.push({ email: client.email ?? null, kind: "connected" });
  }
  // Index prefix scan: by_workspace_client keyed on the workspace alone.
  const invitations = await ctx.db
    .query("clientInvitations")
    .withIndex("by_workspace_client", (q) => q.eq("workspaceId", workspaceId))
    .collect();
  for (const invitation of invitations)
    if (invitation.status === "pending" && invitation.expiresAt > now)
      seats.push({ email: invitation.email, kind: "pending" });
  return seats;
}

async function validInvitation(ctx: QueryCtx | MutationCtx, tokenHash: string) {
  const identity = await verifiedIdentity(ctx);
  const invitation = await ctx.db
    .query("clientInvitations")
    .withIndex("by_token_hash", (q) => q.eq("tokenHash", tokenHash))
    .unique();
  if (
    invitation?.status !== "pending" ||
    invitation.expiresAt <= Date.now() ||
    invitation.email !== identity.email?.toLowerCase()
  )
    throw new ConvexError(
      "This invitation is invalid, expired, or belongs to a different email address. Ask your professional for a new code.",
    );
  const workspace = await ctx.db.get(invitation.workspaceId);
  const professional = await ctx.db.get(invitation.invitedBy);
  const member = await ctx.db
    .query("workspaceMembers")
    .withIndex("by_workspace_user", (q) =>
      q.eq("workspaceId", invitation.workspaceId).eq("userId", invitation.invitedBy),
    )
    .unique();
  if (
    workspace?.status !== "active" ||
    professional?.status !== "active" ||
    !member ||
    member.role === "assistant"
  )
    throw new ConvexError("This professional invitation is no longer available.");
  // Surfaced during preview so the conflict is visible before consent is given.
  const client = await clientForIdentity(ctx, identity.subject);
  const conflict = client && (await careRoleConflict(ctx, client._id, invitation.invitedBy));
  if (conflict) throw new ConvexError(clientCareRoleConflict(conflict));
  return { invitation, workspace, professional, identity };
}

export const preview = query({
  args: { tokenHash: v.string() },
  handler: async (ctx, args) => {
    const { professional, workspace } = await validInvitation(ctx, args.tokenHash);
    return { professionalName: professional.displayName, workspaceName: workspace.name };
  },
});

export const create = mutation({
  args: { workspaceSlug: v.string(), email: v.string(), tokenHash: v.string() },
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
    if (!member || member.role === "assistant") throw new ConvexError("Workspace access denied.");
    const parsed = clientInvitationSchema.safeParse({ email: args.email });
    if (!parsed.success || !/^[a-f0-9]{64}$/.test(args.tokenHash))
      throw new ConvexError("Enter a valid client email.");
    const { email } = parsed.data;
    if (email === user.email.toLowerCase())
      throw new ConvexError("Use your client's email address.");
    // A signed-up client is matched by email so the clash is reported before a code is shared.
    const existingClient = await ctx.db
      .query("clients")
      .withIndex("by_email", (q) => q.eq("email", email))
      .filter((q) => q.eq(q.field("status"), "active"))
      .first();
    const taken = existingClient && (await careRoleConflict(ctx, existingClient._id, user._id));
    if (taken) throw new ConvexError(professionalCareRoleConflict(taken));
    const now = Date.now();
    const seats = await caseloadSeats(ctx, workspace._id, now);
    const duplicate = duplicateInvitationReason(email, seats);
    if (duplicate) throw new ConvexError(duplicate);
    const clientId = await ctx.db.insert("clients", {
      displayName: email,
      email,
      status: "invited",
      createdAt: now,
      updatedAt: now,
    });
    await ctx.db.insert("clientInvitations", {
      workspaceId: workspace._id,
      clientId,
      email,
      tokenHash: args.tokenHash,
      invitedBy: user._id,
      status: "pending",
      expiresAt: now + 7 * 24 * 60 * 60 * 1000,
      createdAt: now,
      updatedAt: now,
    });
  },
});

/**
 * Revoking is the only way out of a pending invitation before it expires: the code
 * is stored as a hash, so an invite whose code was lost cannot be resent or used,
 * and without this it sits in the caseload for a week looking like a live lead.
 */
export const revoke = mutation({
  args: { invitationId: v.id("clientInvitations") },
  handler: async (ctx, args) => {
    const { user } = await activeUser(ctx);
    const invitation = await ctx.db.get(args.invitationId);
    if (!invitation) throw new ConvexError("This invitation is no longer available.");
    const member = await ctx.db
      .query("workspaceMembers")
      .withIndex("by_workspace_user", (q) =>
        q.eq("workspaceId", invitation.workspaceId).eq("userId", user._id),
      )
      .unique();
    if (!member || member.role === "assistant") throw new ConvexError("Workspace access denied.");
    if (invitation.status !== "pending")
      throw new ConvexError("This invitation has already been used or revoked.");
    const now = Date.now();
    await ctx.db.patch(invitation._id, {
      status: transitionInvitation("pending", "revoked"),
      updatedAt: now,
    });
    // The placeholder client row exists only to carry the invited email. Once the
    // invitation is gone it has nothing behind it, so it closes with the invite.
    const client = await ctx.db.get(invitation.clientId);
    if (client?.status === "invited" && !client.clerkUserId)
      await ctx.db.patch(client._id, { status: "closed", updatedAt: now });
  },
});

export const accept = mutation({
  args: { tokenHash: v.string(), consent: v.boolean() },
  handler: async (ctx, args) => {
    if (!args.consent)
      throw new ConvexError("Confirm that you want to connect with this professional.");
    const { user } = await activeUser(ctx);
    const { invitation, identity } = await validInvitation(ctx, args.tokenHash);
    if (invitation.invitedBy === user._id)
      throw new ConvexError("You cannot accept your own invitation.");
    const now = Date.now();
    const existingClient = await ctx.db
      .query("clients")
      .withIndex("by_clerk_user", (q) => q.eq("clerkUserId", identity.subject))
      .unique();
    if (existingClient && existingClient.status !== "active")
      throw new ConvexError("Client access is unavailable.");
    const clientId = existingClient?._id ?? invitation.clientId;
    if (existingClient && clientId !== invitation.clientId)
      await ctx.db.patch(invitation.clientId, {
        status: "merged",
        mergedIntoClientId: clientId,
        updatedAt: now,
      });
    await ctx.db.patch(clientId, {
      clerkUserId: identity.subject,
      displayName: user.displayName,
      email: user.email,
      status: "active",
      updatedAt: now,
    });
    // Rechecked on the merged client id: the invitation may predate another connection.
    const conflict = await careRoleConflict(ctx, clientId, invitation.invitedBy);
    if (conflict) throw new ConvexError(clientCareRoleConflict(conflict));
    const relationships = await ctx.db
      .query("relationships")
      .withIndex("by_workspace_client", (q) =>
        q.eq("workspaceId", invitation.workspaceId).eq("clientId", clientId),
      )
      .collect();
    const existing = relationships.find(
      (r) =>
        r.professionalUserId === invitation.invitedBy &&
        r.status === "active" &&
        r.consentStatus === "granted",
    );
    const relationshipId =
      existing?._id ??
      (await ctx.db.insert("relationships", {
        workspaceId: invitation.workspaceId,
        clientId,
        professionalUserId: invitation.invitedBy,
        consentStatus: "granted",
        status: "active",
        startedAt: now,
        createdAt: now,
        updatedAt: now,
      }));
    await ctx.db.patch(invitation._id, {
      status: "accepted",
      acceptedBy: user._id,
      updatedAt: now,
    });
    return relationshipId;
  },
});
