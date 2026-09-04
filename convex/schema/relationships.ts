import { defineTable } from "convex/server";
import { v } from "convex/values";

export const relationshipTables = {
  clients: defineTable({
    clerkUserId: v.optional(v.string()),
    displayName: v.string(),
    email: v.optional(v.string()),
    status: v.union(
      v.literal("invited"),
      v.literal("active"),
      v.literal("merged"),
      v.literal("closed"),
    ),
    mergedIntoClientId: v.optional(v.id("clients")),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_clerk_user", ["clerkUserId"])
    .index("by_email", ["email"]),
  professionalProfiles: defineTable({
    userId: v.id("users"),
    workspaceId: v.id("workspaces"),
    title: v.optional(v.string()),
    credentials: v.array(v.string()),
    bio: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_user_workspace", ["userId", "workspaceId"]),
  clientProfiles: defineTable({
    userId: v.id("users"),
    dateOfBirth: v.optional(v.string()),
    timezone: v.string(),
    consentVersion: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_user", ["userId"]),
  relationships: defineTable({
    workspaceId: v.id("workspaces"),
    clientId: v.id("clients"),
    professionalUserId: v.id("users"),
    consentStatus: v.union(v.literal("pending"), v.literal("granted"), v.literal("withdrawn")),
    status: v.union(
      v.literal("invited"),
      v.literal("active"),
      v.literal("paused"),
      v.literal("ended"),
    ),
    startedAt: v.optional(v.number()),
    endedAt: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_workspace", ["workspaceId"])
    .index("by_workspace_client", ["workspaceId", "clientId"])
    .index("by_client", ["clientId"])
    .index("by_professional_status", ["professionalUserId", "status"]),
  clientInvitations: defineTable({
    workspaceId: v.id("workspaces"),
    clientId: v.id("clients"),
    email: v.string(),
    tokenHash: v.string(),
    status: v.union(
      v.literal("pending"),
      v.literal("accepted"),
      v.literal("revoked"),
      v.literal("expired"),
    ),
    invitedBy: v.id("users"),
    acceptedBy: v.optional(v.id("users")),
    expiresAt: v.number(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_token_hash", ["tokenHash"])
    .index("by_workspace_client", ["workspaceId", "clientId"]),
};
