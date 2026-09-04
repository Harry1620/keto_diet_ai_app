import { defineTable } from "convex/server";
import { v } from "convex/values";

export const identityTables = {
  users: defineTable({
    clerkUserId: v.string(),
    email: v.string(),
    displayName: v.string(),
    avatarUrl: v.optional(v.string()),
    status: v.union(v.literal("active"), v.literal("suspended"), v.literal("deleted")),
    personalSettingsJson: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_clerk_user", ["clerkUserId"])
    .index("by_email", ["email"]),
  workspaces: defineTable({
    clerkOrganizationId: v.string(),
    slug: v.string(),
    name: v.string(),
    status: v.union(v.literal("active"), v.literal("suspended"), v.literal("closed")),
    createdBy: v.id("users"),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_clerk_organization", ["clerkOrganizationId"])
    .index("by_slug", ["slug"]),
  workspaceMembers: defineTable({
    workspaceId: v.id("workspaces"),
    userId: v.id("users"),
    role: v.union(
      v.literal("owner"),
      v.literal("admin"),
      v.literal("practitioner"),
      v.literal("assistant"),
    ),
    createdAt: v.number(),
  })
    .index("by_workspace", ["workspaceId"])
    .index("by_workspace_user", ["workspaceId", "userId"]),
};
