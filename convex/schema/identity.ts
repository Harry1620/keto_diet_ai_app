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
    profile: v.optional(
      v.object({
        age: v.number(),
        gender: v.union(
          v.literal("female"),
          v.literal("male"),
          v.literal("nonbinary"),
          v.literal("prefer_not_to_say"),
        ),
        language: v.string(),
        // Accept the old value until existing profiles have been updated.
        role: v.union(
          v.literal("personal"),
          v.literal("professional"),
          v.literal("trainer"),
          v.literal("client"),
        ),
        professionalRole: v.optional(v.union(v.literal("dietitian"), v.literal("coach"))),
      }),
    ),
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
