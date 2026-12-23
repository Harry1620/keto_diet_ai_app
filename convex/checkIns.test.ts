import { beforeEach, describe, expect, it, vi } from "vitest";
import { activeUser } from "./accounts";
import { submit } from "./checkIns";

vi.mock("./accounts", () => ({ activeUser: vi.fn() }));

// Invoke the registered handler with a small database boundary mock, as the
// nutrition tests do, so access rules are checked without a deployment.
type Handler = { _handler: (ctx: unknown, args: unknown) => Promise<unknown> };
const write = (submit as unknown as Handler)._handler;

const relationship = {
  _id: "rel-1",
  clientId: "client-1",
  workspaceId: "ws-1",
  status: "active",
  consentStatus: "granted",
};
const input = {
  relationshipId: "rel-1",
  wins: " Cooked lunch three days ",
  blockers: "Late dinners",
  supportRequest: "feedback",
};

function database({
  client = { _id: "client-1", status: "active" } as unknown,
  rel = relationship as unknown,
  workspace = { _id: "ws-1", status: "active" } as unknown,
} = {}) {
  const unique = vi.fn().mockResolvedValue(client);
  const withIndex = vi.fn(() => ({ unique }));
  const docs: Record<string, unknown> = { "rel-1": rel, "ws-1": workspace };
  return {
    db: {
      query: vi.fn(() => ({ withIndex })),
      get: vi.fn(async (id: string) => docs[id] ?? null),
      insert: vi.fn(),
    },
  };
}

describe("client check-ins", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(activeUser).mockResolvedValue({
      identity: { subject: "clerk-client" },
      user: { _id: "user-1" },
    } as never);
  });
  it("stores a trimmed check-in against the caller's relationship", async () => {
    const ctx = database();
    await write(ctx, input);
    expect(ctx.db.insert).toHaveBeenCalledWith(
      "checkIns",
      expect.objectContaining({
        workspaceId: "ws-1",
        clientId: "client-1",
        relationshipId: "rel-1",
        submittedBy: "user-1",
        wins: "Cooked lunch three days",
        supportRequest: "feedback",
      }),
    );
  });
  it("refuses a relationship that belongs to another client", async () => {
    const ctx = database({ rel: { ...relationship, clientId: "client-2" } });
    await expect(write(ctx, input)).rejects.toThrow();
    expect(ctx.db.insert).not.toHaveBeenCalled();
  });
  it("refuses a relationship without granted consent", async () => {
    const ctx = database({ rel: { ...relationship, consentStatus: "withdrawn" } });
    await expect(write(ctx, input)).rejects.toThrow();
    expect(ctx.db.insert).not.toHaveBeenCalled();
  });
  it("rejects blank answers and unknown support requests", async () => {
    const ctx = database();
    await expect(write(ctx, { ...input, wins: "   " })).rejects.toThrow();
    await expect(write(ctx, { ...input, supportRequest: "call" })).rejects.toThrow();
    expect(ctx.db.insert).not.toHaveBeenCalled();
  });
  it("rejects unauthenticated callers before touching records", async () => {
    vi.mocked(activeUser).mockRejectedValue(new Error("Sign in"));
    const ctx = database();
    await expect(write(ctx, input)).rejects.toThrow("Sign in");
    expect(ctx.db.get).not.toHaveBeenCalled();
  });
});
