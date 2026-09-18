import type { Id } from "./_generated/dataModel";
import { internalMutation, type MutationCtx } from "./_generated/server";

/**
 * Demo roster for preview deployments. A preview deployment starts with empty
 * tables, but it shares the development Clerk instance, so the accounts in
 * docs/demo-account.md can sign in and then land on nothing. This writes the
 * rows those Clerk users expect to find.
 *
 * Only ever run against a preview deployment, through `convex deploy
 * --preview-run`. The Clerk user ids below are development-instance ids and
 * mean nothing on production.
 */

const personal = {
  clerkUserId: "user_3JUmNVhwosby5nZSiefmwfPSdxj",
  email: "demo.personal+clerk_test@nourishdemo.dev",
  displayName: "Demo Personal",
  profile: { type: "personal", age: 34, gender: "prefer_not_to_say", language: "en" },
} as const;

const practices = [
  {
    workspace: { slug: "demo-practice", name: "Demo Practice" },
    professional: {
      clerkUserId: "user_3JUfR63ec79RfLj8suN0eYIUhmk",
      email: "demo.professional+clerk_test@nourishdemo.dev",
      displayName: "Demo Practice",
      profile: {
        type: "professional",
        role: "dietitian",
        age: 41,
        gender: "prefer_not_to_say",
        language: "en",
      },
    },
    clients: [
      {
        clerkUserId: "user_3JUmUot1mXTEtFjaL2h74LEwvYg",
        email: "demo.client2+clerk_test@nourishdemo.dev",
        displayName: "Demo Client Two",
      },
      {
        clerkUserId: "user_3JUme1auuvgGy1Ee4AdUvuHzVf2",
        email: "demo.client3+clerk_test@nourishdemo.dev",
        displayName: "Demo Client Three",
      },
    ],
  },
  {
    workspace: { slug: "demo-coaching", name: "Demo Coaching" },
    professional: {
      clerkUserId: "user_3JUlmK5SGRVgOk2rEVqxeoghR8U",
      email: "demo.professional2+clerk_test@nourishdemo.dev",
      displayName: "Demo Coaching",
      profile: {
        type: "professional",
        role: "coach",
        age: 38,
        gender: "prefer_not_to_say",
        language: "en",
      },
    },
    clients: [
      {
        clerkUserId: "user_3JUmmL0QTZPT66nDrmHfh8ZqxK4",
        email: "demo.client4+clerk_test@nourishdemo.dev",
        displayName: "Demo Client Four",
      },
      {
        clerkUserId: "user_3JUmuhibDZrdW6wZWHPneTAaPba",
        email: "demo.client5+clerk_test@nourishdemo.dev",
        displayName: "Demo Client Five",
      },
    ],
  },
] as const;

type SeedProfile = {
  type: "personal" | "professional" | "client";
  role?: "dietitian" | "coach";
  age: number;
  gender: "female" | "male" | "nonbinary" | "prefer_not_to_say";
  language: string;
};

async function upsertUser(
  ctx: MutationCtx,
  account: { clerkUserId: string; email: string; displayName: string },
  profile: SeedProfile,
) {
  const existing = await ctx.db
    .query("users")
    .withIndex("by_clerk_user", (q) => q.eq("clerkUserId", account.clerkUserId))
    .unique();
  const now = Date.now();
  if (existing) {
    await ctx.db.patch(existing._id, { ...account, profile, updatedAt: now });
    return existing._id;
  }
  return await ctx.db.insert("users", {
    ...account,
    profile,
    status: "active",
    createdAt: now,
    updatedAt: now,
  });
}

async function upsertWorkspace(
  ctx: MutationCtx,
  workspace: { slug: string; name: string },
  ownerId: Id<"users">,
) {
  const now = Date.now();
  const existing = await ctx.db
    .query("workspaces")
    .withIndex("by_slug", (q) => q.eq("slug", workspace.slug))
    .unique();
  const workspaceId =
    existing?._id ??
    (await ctx.db.insert("workspaces", {
      ...workspace,
      status: "active",
      createdBy: ownerId,
      createdAt: now,
      updatedAt: now,
    }));
  const member = await ctx.db
    .query("workspaceMembers")
    .withIndex("by_workspace_user", (q) => q.eq("workspaceId", workspaceId).eq("userId", ownerId))
    .unique();
  if (!member)
    await ctx.db.insert("workspaceMembers", {
      workspaceId,
      userId: ownerId,
      role: "owner",
      createdAt: now,
    });
  return workspaceId;
}

async function upsertClient(
  ctx: MutationCtx,
  account: { clerkUserId: string; email: string; displayName: string },
) {
  const now = Date.now();
  const existing = await ctx.db
    .query("clients")
    .withIndex("by_clerk_user", (q) => q.eq("clerkUserId", account.clerkUserId))
    .unique();
  if (existing) {
    await ctx.db.patch(existing._id, { ...account, status: "active", updatedAt: now });
    return existing._id;
  }
  return await ctx.db.insert("clients", {
    ...account,
    status: "active",
    createdAt: now,
    updatedAt: now,
  });
}

async function upsertRelationship(
  ctx: MutationCtx,
  workspaceId: Id<"workspaces">,
  clientId: Id<"clients">,
  professionalUserId: Id<"users">,
) {
  const now = Date.now();
  const existing = await ctx.db
    .query("relationships")
    .withIndex("by_workspace_client", (q) =>
      q.eq("workspaceId", workspaceId).eq("clientId", clientId),
    )
    .collect();
  const match = existing.find((r) => r.professionalUserId === professionalUserId);
  if (match) {
    await ctx.db.patch(match._id, {
      status: "active",
      consentStatus: "granted",
      updatedAt: now,
    });
    return match._id;
  }
  return await ctx.db.insert("relationships", {
    workspaceId,
    clientId,
    professionalUserId,
    consentStatus: "granted",
    status: "active",
    startedAt: now,
    createdAt: now,
    updatedAt: now,
  });
}

export const demoRoster = internalMutation({
  args: {},
  handler: async (ctx) => {
    await upsertUser(ctx, personal, personal.profile);
    const landing: Record<string, string> = {};
    for (const practice of practices) {
      const professionalId = await upsertUser(
        ctx,
        practice.professional,
        practice.professional.profile,
      );
      const workspaceId = await upsertWorkspace(ctx, practice.workspace, professionalId);
      for (const account of practice.clients) {
        await upsertUser(ctx, account, {
          type: "client",
          age: 31,
          gender: "prefer_not_to_say",
          language: "en",
        });
        const clientId = await upsertClient(ctx, account);
        const relationshipId = await upsertRelationship(ctx, workspaceId, clientId, professionalId);
        landing[account.displayName] = `/client/${relationshipId}`;
      }
    }
    // Relationship ids differ per preview deployment, so the client landing
    // paths are printed rather than documented.
    console.log(`Demo roster ready. Client landing paths: ${JSON.stringify(landing)}`);
    return landing;
  },
});
