import { describe, expect, it } from "vitest";
import {
  type CaseloadSeat,
  duplicateInvitationReason,
  inviteDestination,
  transitionInvitation,
} from "./invitations";

const connected: CaseloadSeat = { email: "client@example.com", kind: "connected" };
const pending: CaseloadSeat = { email: "invited@example.com", kind: "pending" };

describe("invitations", () => {
  it("does not merge staff and client entry paths", () =>
    expect(inviteDestination("client", "studio", "abc")).toBe("/client/accept?token=abc"));
  it("makes accepted invitations terminal", () =>
    expect(() => transitionInvitation("accepted", "revoked")).toThrow());
  it("lets a professional revoke an outstanding invitation", () =>
    expect(transitionInvitation("pending", "revoked")).toBe("revoked"));
  it("lets a new email through", () =>
    expect(duplicateInvitationReason("new@example.com", [connected, pending])).toBeNull());
  it("refuses an email that is already connected", () =>
    expect(duplicateInvitationReason("CLIENT@example.com", [connected])).toBe(
      "That client is already on your caseload.",
    ));
  it("refuses an email that already has an invitation outstanding", () =>
    expect(duplicateInvitationReason("invited@example.com", [pending])).toBe(
      "An invitation for that email is already outstanding.",
    ));
  it("reports the relationship rather than a leftover invitation", () =>
    expect(
      duplicateInvitationReason("client@example.com", [
        { email: "client@example.com", kind: "pending" },
        connected,
      ]),
    ).toBe("That client is already on your caseload."));
  it("ignores seats with no email on record", () =>
    expect(
      duplicateInvitationReason("new@example.com", [{ email: null, kind: "connected" }]),
    ).toBeNull());
});
