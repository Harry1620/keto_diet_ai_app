import { ConvexError, v } from "convex/values";
import { profileSchema, profileUpdateSchema } from "../src/features/identity/profile";
import { type MutationCtx, mutation, type QueryCtx, query } from "./_generated/server";

export async function verifiedIdentity(ctx: QueryCtx | MutationCtx) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity?.email || identity.emailVerified !== true)
    throw new ConvexError("Sign in with a verified email to continue.");
  return identity;
}

export async function activeUser(ctx: QueryCtx | MutationCtx) {
  const identity = await verifiedIdentity(ctx);
  const user = await ctx.db
    .query("users")
    .withIndex("by_clerk_user", (q) => q.eq("clerkUserId", identity.subject))
    .unique();
  if (user?.status !== "active" || !user.profile)
    throw new ConvexError("Complete your profile to continue.");
  const parsed = profileSchema.safeParse({ ...user.profile, displayName: user.displayName });
  if (!parsed.success) throw new ConvexError("Complete your profile to continue.");
  const { displayName: _, ...profile } = parsed.data;
  return { identity, user: { ...user, profile } };
}

export const current = query({
  args: {},
  handler: async (ctx) => {
    const identity = await verifiedIdentity(ctx);
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_user", (q) => q.eq("clerkUserId", identity.subject))
      .unique();
    if (user && user.status !== "active") throw new ConvexError("This account is unavailable.");
    if (!user?.profile) return null;
    const parsed = profileSchema.safeParse({ ...user.profile, displayName: user.displayName });
    if (!parsed.success) return null;
    const { displayName: _, ...profile } = parsed.data;
    const memberships = await ctx.db
      .query("workspaceMembers")
      .filter((q) => q.eq(q.field("userId"), user._id))
      .collect();
    const workspaces = (
      await Promise.all(memberships.map((m) => ctx.db.get(m.workspaceId)))
    ).filter((w) => w?.status === "active");
    const client = await ctx.db
      .query("clients")
      .withIndex("by_clerk_user", (q) => q.eq("clerkUserId", identity.subject))
      .unique();
    const relationships =
      client?.status === "active"
        ? await ctx.db
            .query("relationships")
            .withIndex("by_client", (q) => q.eq("clientId", client._id))
            .collect()
        : [];
    const activeRelationships = [];
    for (const relationship of relationships) {
      const workspace = await ctx.db.get(relationship.workspaceId);
      const professional = await ctx.db.get(relationship.professionalUserId);
      if (
        workspace?.status === "active" &&
        professional?.status === "active" &&
        relationship.status === "active" &&
        relationship.consentStatus === "granted"
      )
        activeRelationships.push({ ...relationship, workspaceName: workspace.name });
    }
    return {
      user: { ...user, profile },
      workspaces,
      relationships: activeRelationships,
    };
  },
});

export const saveProfile = mutation({
  args: {
    displayName: v.string(),
    age: v.number(),
    gender: v.string(),
    language: v.string(),
    // Only first setup sends a type; a saved account always reuses the one on its user record.
    type: v.optional(v.string()),
    role: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await verifiedIdentity(ctx);
    const existing = await ctx.db
      .query("users")
      .withIndex("by_clerk_user", (q) => q.eq("clerkUserId", identity.subject))
      .unique();
    if (existing && existing.status !== "active")
      throw new ConvexError("This account is unavailable.");
    const parsed = profileUpdateSchema(existing?.profile).safeParse(args);
    if (!parsed.success) throw new ConvexError(parsed.error.issues[0].message);
    const { displayName, ...profile } = parsed.data;
    const data = { email: identity.email as string, displayName, profile, updatedAt: Date.now() };
    if (existing) {
      // Selecting a type or professional role never grants membership or relationship access.
      await ctx.db.patch(existing._id, data);
      return { userId: existing._id, type: profile.type };
    }
    const userId = await ctx.db.insert("users", {
      ...data,
      clerkUserId: identity.subject,
      status: "active",
      createdAt: Date.now(),
    });
    return { userId, type: profile.type };
  },
});

export const provisionWorkspace = mutation({
  args: { name: v.string() },
  handler: async (ctx, args) => {
    const { user, identity } = await activeUser(ctx);
    const orgId = identity.org_id;
    if (
      user.profile.type !== "professional" ||
      typeof orgId !== "string" ||
      identity.org_role !== "org:admin"
    )
      throw new ConvexError(
        "Select an organization you own to create your professional workspace.",
      );
    const existing = await ctx.db
      .query("workspaces")
      .withIndex("by_clerk_organization", (q) => q.eq("clerkOrganizationId", orgId))
      .unique();
    if (existing) {
      const member = await ctx.db
        .query("workspaceMembers")
        .withIndex("by_workspace_user", (q) =>
          q.eq("workspaceId", existing._id).eq("userId", user._id),
        )
        .unique();
      if (!member || existing.status !== "active")
        throw new ConvexError("Workspace access denied.");
      return existing.slug;
    }
    const name = args.name.trim();
    if (!name || name.length > 100)
      throw new ConvexError("Enter a workspace name of up to 100 characters.");
    const now = Date.now();
    const workspaceId = await ctx.db.insert("workspaces", {
      clerkOrganizationId: orgId,
      slug: orgId,
      name,
      status: "active",
      createdBy: user._id,
      createdAt: now,
      updatedAt: now,
    });
    await ctx.db.insert("workspaceMembers", {
      workspaceId,
      userId: user._id,
      role: "owner",
      createdAt: now,
    });
    return orgId;
  },
});
