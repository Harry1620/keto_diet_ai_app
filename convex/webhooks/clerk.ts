import { ConvexError, v } from "convex/values";
import { mutation } from "../_generated/server";

export type ClerkLifecycleEvent = {
  id: string;
  type: "user.created" | "user.updated" | "user.deleted" | string;
  data: Record<string, unknown>;
};

export function clerkEventOperation(event: ClerkLifecycleEvent) {
  const [entity, action] = event.type.split(".");
  if (!entity || !action) throw new Error("Invalid Clerk event type");
  return { providerEventId: event.id, entity, action, payload: event.data };
}

function stringField(data: Record<string, unknown>, key: string) {
  const value = data[key];
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

/**
 * Clerk sends every address on the account. The primary one is identified by id,
 * and a payload without it falls back to the first readable address.
 */
function primaryEmail(data: Record<string, unknown>) {
  const entries = (Array.isArray(data.email_addresses) ? data.email_addresses : []).filter(
    (entry): entry is Record<string, unknown> => typeof entry === "object" && entry !== null,
  );
  const primaryId = stringField(data, "primary_email_address_id");
  const match = entries.find((entry) => entry.id === primaryId) ?? entries[0];
  const email = match ? match.email_address : null;
  return typeof email === "string" && email.trim() ? email.trim() : null;
}

export type ClerkUserFields = {
  clerkUserId: string;
  email: string;
  displayName: string;
  avatarUrl?: string;
};

/**
 * Returns null when the payload cannot populate a user record. An account with no
 * readable primary email is skipped rather than stored with a placeholder.
 */
export function clerkUserFields(data: Record<string, unknown>): ClerkUserFields | null {
  const clerkUserId = stringField(data, "id");
  const email = primaryEmail(data);
  if (!clerkUserId || !email) return null;
  const name = [stringField(data, "first_name"), stringField(data, "last_name")]
    .filter(Boolean)
    .join(" ");
  const avatarUrl = stringField(data, "image_url");
  return { clerkUserId, email, displayName: name || email, ...(avatarUrl ? { avatarUrl } : {}) };
}

/** FNV-1a. Records that a payload changed; never used as a security check. */
export function payloadHash(input: string) {
  let hash = 0x811c9dc5;
  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}

/** Compares without an early return on the first differing character. */
export function secretMatches(candidate: string, expected: string) {
  if (candidate.length !== expected.length) return false;
  let difference = 0;
  for (let index = 0; index < candidate.length; index += 1)
    difference |= candidate.charCodeAt(index) ^ expected.charCodeAt(index);
  return difference === 0;
}

/**
 * Applies a Clerk user lifecycle event that the Next.js route has already verified
 * against the Svix signature. That route is the only intended caller, so the shared
 * signing secret is re-checked here: this mutation is public and would otherwise let
 * any caller write identity records.
 *
 * Events are recorded in `webhookEvents` before they are applied, so a Clerk retry of
 * an already-processed event is dropped instead of replayed.
 */
export const applyClerkEvent = mutation({
  args: {
    secret: v.string(),
    eventId: v.string(),
    eventType: v.string(),
    dataJson: v.string(),
  },
  handler: async (ctx, args) => {
    const expected = process.env.CLERK_WEBHOOK_SIGNING_SECRET;
    if (!expected)
      throw new ConvexError(
        "Set CLERK_WEBHOOK_SIGNING_SECRET on the Convex deployment to accept Clerk events.",
      );
    if (!secretMatches(args.secret, expected))
      throw new ConvexError("Invalid webhook credentials.");

    const now = Date.now();
    const recorded = await ctx.db
      .query("webhookEvents")
      .withIndex("by_provider_event", (q) =>
        q.eq("provider", "clerk").eq("providerEventId", args.eventId),
      )
      .unique();
    if (recorded?.status === "processed") return { status: "duplicate" as const };

    const eventId =
      recorded?._id ??
      (await ctx.db.insert("webhookEvents", {
        provider: "clerk",
        providerEventId: args.eventId,
        eventType: args.eventType,
        payloadHash: payloadHash(args.dataJson),
        status: "received",
        receivedAt: now,
      }));

    const fail = async (message: string) => {
      await ctx.db.patch(eventId, { status: "failed", processedAt: Date.now(), error: message });
      return { status: "failed" as const, message };
    };

    let data: Record<string, unknown>;
    try {
      const parsed = JSON.parse(args.dataJson) as unknown;
      if (typeof parsed !== "object" || parsed === null) throw new Error("not an object");
      data = parsed as Record<string, unknown>;
    } catch {
      return await fail("Event payload was not readable JSON.");
    }

    const { entity, action } = clerkEventOperation({
      id: args.eventId,
      type: args.eventType,
      data,
    });
    // Only user lifecycle events map onto records today. Anything else is recorded
    // and acknowledged so Clerk stops retrying it.
    if (entity !== "user" || !["created", "updated", "deleted"].includes(action)) {
      await ctx.db.patch(eventId, { status: "processed", processedAt: Date.now() });
      return { status: "ignored" as const };
    }

    const clerkUserId = stringField(data, "id");
    if (!clerkUserId) return await fail("Event payload had no user id.");

    const existing = await ctx.db
      .query("users")
      .withIndex("by_clerk_user", (q) => q.eq("clerkUserId", clerkUserId))
      .unique();

    let userId = existing?._id ?? null;
    if (action === "deleted") {
      // The record is retained so existing workspace and relationship rows keep
      // resolving; `status` is what removes access.
      if (existing) await ctx.db.patch(existing._id, { status: "deleted", updatedAt: now });
    } else {
      const fields = clerkUserFields(data);
      if (!fields) return await fail("Event payload had no primary email address.");
      if (existing) {
        // `displayName` is left alone once the account exists: onboarding writes the
        // name the person chose, and Clerk's copy must not overwrite it.
        await ctx.db.patch(existing._id, {
          email: fields.email,
          ...(fields.avatarUrl ? { avatarUrl: fields.avatarUrl } : {}),
          updatedAt: now,
        });
      } else {
        // No profile yet, so `accounts.current` still routes this account to onboarding.
        userId = await ctx.db.insert("users", {
          clerkUserId: fields.clerkUserId,
          email: fields.email,
          displayName: fields.displayName,
          ...(fields.avatarUrl ? { avatarUrl: fields.avatarUrl } : {}),
          status: "active",
          createdAt: now,
          updatedAt: now,
        });
      }
    }

    if (userId)
      // No email, name, or avatar reaches the audit trail.
      await ctx.db.insert("auditEvents", {
        actorId: userId,
        action: `identity.user.${action}`,
        targetType: "users",
        targetId: userId,
        traceId: args.eventId,
        occurredAt: now,
      });

    await ctx.db.patch(eventId, { status: "processed", processedAt: Date.now() });
    return { status: "applied" as const, action };
  },
});
