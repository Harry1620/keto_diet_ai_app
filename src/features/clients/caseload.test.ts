import { describe, expect, it } from "vitest";
import { caseloadSummary } from "./caseload";
import type { RelationshipState } from "./relationships";

const rows = (...statuses: RelationshipState[]) => statuses.map((status) => ({ status }));

describe("caseloadSummary", () => {
  it("counts invitations apart from connected clients", () =>
    expect(
      caseloadSummary(rows("active", "paused", "invited", "invited", "invited", "invited")),
    ).toBe("2 clients · 4 invitations outstanding"));

  it("uses the singular for one of each", () =>
    expect(caseloadSummary(rows("active", "invited"))).toBe("1 client · 1 invitation outstanding"));

  it("leaves out invitations when none are outstanding", () =>
    expect(caseloadSummary(rows("active", "active"))).toBe("2 clients"));

  it("does not claim clients when every row is an invitation", () =>
    expect(caseloadSummary(rows("invited", "invited"))).toBe("2 invitations outstanding"));
});
