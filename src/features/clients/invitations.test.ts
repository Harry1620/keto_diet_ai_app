import { describe, expect, it } from "vitest";
import { inviteDestination, transitionInvitation } from "./invitations";

describe("invitations", () => {
  it("does not merge staff and client entry paths", () =>
    expect(inviteDestination("client", "studio", "abc")).toBe("/client/accept?token=abc"));
  it("makes accepted invitations terminal", () =>
    expect(() => transitionInvitation("accepted", "revoked")).toThrow());
  it("lets a professional revoke an outstanding invitation", () =>
    expect(transitionInvitation("pending", "revoked")).toBe("revoked"));
});
