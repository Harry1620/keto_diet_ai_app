import { describe, expect, it } from "vitest";
import {
  clientCareRoleConflict,
  occupiesCareRole,
  professionalCareRoleConflict,
  transitionRelationship,
} from "./relationships";

describe("relationships", () => {
  it("keeps ended relationships terminal", () =>
    expect(() => transitionRelationship("ended", "active")).toThrow());

  it("holds the care role slot while care is paused", () =>
    expect(occupiesCareRole({ status: "paused", consentStatus: "granted" })).toBe(true));

  it.each([
    { status: "ended", consentStatus: "granted" },
    { status: "active", consentStatus: "withdrawn" },
  ] as const)("frees the care role slot for %o", (relationship) =>
    expect(occupiesCareRole(relationship)).toBe(false),
  );

  it("names the role that is already taken", () => {
    expect(clientCareRoleConflict("dietitian")).toContain("dietitian");
    expect(professionalCareRoleConflict("coach")).toContain("coach");
  });
});
