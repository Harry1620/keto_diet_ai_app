import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { applyClerkEvent, clerkUserFields, secretMatches } from "./clerk";

const SECRET = "whsec_test_secret";

type Handler = { _handler: (ctx: unknown, args: unknown) => Promise<unknown> };
const apply = (applyClerkEvent as unknown as Handler)._handler;

// A small database boundary mock, matching the shape the handler walks: one indexed
// unique lookup per table, plus inserts and patches.
function database({
  webhookEvent = null,
  user = null,
}: {
  webhookEvent?: unknown;
  user?: unknown;
} = {}) {
  const rows: Record<string, unknown> = { webhookEvents: webhookEvent, users: user };
  const inserts: [string, Record<string, unknown>][] = [];
  const patches: [unknown, Record<string, unknown>][] = [];
  const chain = { eq: () => chain };
  const db = {
    query: (table: string) => ({
      withIndex: (_index: string, scope: (q: typeof chain) => unknown) => {
        scope(chain);
        return { unique: async () => rows[table] ?? null };
      },
    }),
    insert: async (table: string, document: Record<string, unknown>) => {
      inserts.push([table, document]);
      return `${table}-id`;
    },
    patch: async (id: unknown, document: Record<string, unknown>) => {
      patches.push([id, document]);
    },
  };
  return { ctx: { db }, inserts, patches };
}

const userPayload = {
  id: "user_clerk_1",
  first_name: "Ada",
  last_name: "Lovelace",
  image_url: "https://img.example/a.png",
  primary_email_address_id: "idn_2",
  email_addresses: [
    { id: "idn_1", email_address: "old@example.com" },
    { id: "idn_2", email_address: "ada@example.com" },
  ],
};

function event(type: string, data: Record<string, unknown> = userPayload) {
  return { secret: SECRET, eventId: "evt_1", eventType: type, dataJson: JSON.stringify(data) };
}

describe("clerk payload mapping", () => {
  it("selects the primary address and joins the name", () => {
    expect(clerkUserFields(userPayload)).toEqual({
      clerkUserId: "user_clerk_1",
      email: "ada@example.com",
      displayName: "Ada Lovelace",
      avatarUrl: "https://img.example/a.png",
    });
  });

  it("falls back to the email when no name is set", () => {
    const fields = clerkUserFields({ ...userPayload, first_name: null, last_name: null });
    expect(fields?.displayName).toBe("ada@example.com");
  });

  it("refuses a payload with no readable email", () => {
    expect(clerkUserFields({ ...userPayload, email_addresses: [] })).toBeNull();
  });

  it("rejects a secret of a different value and of a different length", () => {
    expect(secretMatches(SECRET, SECRET)).toBe(true);
    expect(secretMatches("whsec_test_secres", SECRET)).toBe(false);
    expect(secretMatches("short", SECRET)).toBe(false);
  });
});

describe("clerk event application", () => {
  beforeEach(() => {
    process.env.CLERK_WEBHOOK_SIGNING_SECRET = SECRET;
  });
  afterEach(() => {
    process.env.CLERK_WEBHOOK_SIGNING_SECRET = undefined;
  });

  it("rejects a wrong secret before reading any record", async () => {
    const { ctx, inserts, patches } = database();
    await expect(apply(ctx, { ...event("user.created"), secret: "wrong" })).rejects.toThrow(
      "Invalid webhook credentials",
    );
    expect(inserts).toHaveLength(0);
    expect(patches).toHaveLength(0);
  });

  it("drops an event Clerk has already delivered", async () => {
    const { ctx, inserts } = database({
      webhookEvent: { _id: "event-row", status: "processed" },
    });
    await expect(apply(ctx, event("user.created"))).resolves.toEqual({ status: "duplicate" });
    expect(inserts).toHaveLength(0);
  });

  it("creates a user with no profile so onboarding still runs", async () => {
    const { ctx, inserts, patches } = database();
    await expect(apply(ctx, event("user.created"))).resolves.toEqual({
      status: "applied",
      action: "created",
    });
    const inserted = inserts.find(([table]) => table === "users")?.[1];
    expect(inserted).toMatchObject({
      clerkUserId: "user_clerk_1",
      email: "ada@example.com",
      displayName: "Ada Lovelace",
      status: "active",
    });
    expect(inserted).not.toHaveProperty("profile");
    expect(patches.at(-1)?.[1]).toMatchObject({ status: "processed" });
  });

  it("updates the email without overwriting the chosen display name", async () => {
    const { ctx, patches } = database({ user: { _id: "user-row", displayName: "Ada L." } });
    await apply(ctx, event("user.updated"));
    const [, update] = patches[0];
    expect(update).toMatchObject({ email: "ada@example.com" });
    expect(update).not.toHaveProperty("displayName");
  });

  it("marks a deleted account rather than removing the record", async () => {
    const { ctx, patches } = database({ user: { _id: "user-row" } });
    await apply(ctx, event("user.deleted", { id: "user_clerk_1", deleted: true }));
    expect(patches[0][1]).toMatchObject({ status: "deleted" });
  });

  it("acknowledges an event type it does not map", async () => {
    const { ctx } = database();
    await expect(apply(ctx, event("session.created", { id: "sess_1" }))).resolves.toEqual({
      status: "ignored",
    });
  });

  it("records a payload with no primary email as failed", async () => {
    const { ctx, patches } = database();
    const result = (await apply(
      ctx,
      event("user.created", { ...userPayload, email_addresses: [] }),
    )) as { status: string };
    expect(result.status).toBe("failed");
    expect(patches.at(-1)?.[1]).toMatchObject({ status: "failed" });
  });
});
