import { beforeEach, describe, expect, it, vi } from "vitest";
import { emptyWeek } from "../src/features/nutrition/model";
import { activeUser } from "./accounts";
import { getWeek, saveWeek } from "./nutrition";

vi.mock("./accounts", () => ({ activeUser: vi.fn() }));

// Invoke the registered handlers with a small database boundary mock. This checks
// identity scoping and conflict rejection without contacting a deployment.
type Handler = { _handler: (ctx: unknown, args: unknown) => Promise<unknown> };
const read = (getWeek as unknown as Handler)._handler;
const write = (saveWeek as unknown as Handler)._handler;
function database(existing: unknown = null) {
  const eq = vi.fn().mockReturnThis();
  const unique = vi.fn().mockResolvedValue(existing);
  const withIndex = vi.fn((_index, scope) => {
    scope({ eq });
    return { unique };
  });
  return { db: { query: vi.fn(() => ({ withIndex })), insert: vi.fn(), patch: vi.fn() }, eq };
}

describe("private nutrition persistence", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(activeUser).mockResolvedValue({ user: { _id: "verified-user" } } as never);
  });
  it("derives both reads and writes from the verified owner", async () => {
    const ctx = database();
    await read(ctx, { week: "2026-09-07", ownerId: "other-user" });
    expect(ctx.eq).toHaveBeenCalledWith("ownerId", "verified-user");
    await write(ctx, { week: "2026-09-07", revision: 0, contentJson: JSON.stringify(emptyWeek()) });
    expect(ctx.db.insert).toHaveBeenCalledWith(
      "nutritionWeeks",
      expect.objectContaining({ ownerId: "verified-user", week: "2026-09-07", revision: 1 }),
    );
  });
  it("rejects unauthenticated access before touching records", async () => {
    vi.mocked(activeUser).mockRejectedValue(new Error("Sign in"));
    const ctx = database();
    await expect(read(ctx, { week: "2026-09-07" })).rejects.toThrow("Sign in");
    await expect(
      write(ctx, { week: "2026-09-07", revision: 0, contentJson: "{}" }),
    ).rejects.toThrow("Sign in");
    expect(ctx.db.query).not.toHaveBeenCalled();
  });
  it("does not overwrite another session's newer revision", async () => {
    const ctx = database({ _id: "week-id", revision: 2 });
    await expect(
      write(ctx, { week: "2026-09-07", revision: 1, contentJson: JSON.stringify(emptyWeek()) }),
    ).rejects.toThrow("another session");
    expect(ctx.db.patch).not.toHaveBeenCalled();
    expect(ctx.db.insert).not.toHaveBeenCalled();
  });
  it("rejects invalid stored content before writing", async () => {
    const ctx = database();
    await expect(
      write(ctx, { week: "2026-09-07", revision: 0, contentJson: JSON.stringify({ days: [] }) }),
    ).rejects.toThrow();
    expect(ctx.db.insert).not.toHaveBeenCalled();
  });
});
