import { z } from "zod";

export const clientInvitationSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid client email.").max(254),
});

export const invitationStates = ["pending", "accepted", "revoked", "expired"] as const;
export type InvitationState = (typeof invitationStates)[number];

const transitions: Record<InvitationState, readonly InvitationState[]> = {
  pending: ["accepted", "revoked", "expired"],
  accepted: [],
  revoked: [],
  expired: [],
};

export function transitionInvitation(from: InvitationState, to: InvitationState) {
  if (!transitions[from].includes(to))
    throw new Error(`Cannot transition invitation from ${from} to ${to}`);
  return to;
}

export type InviteKind = "staff" | "client";
export function inviteDestination(kind: InviteKind, workspaceSlug: string, token: string) {
  return kind === "staff"
    ? `/pro/${workspaceSlug}/accept?token=${token}`
    : `/client/accept?token=${token}`;
}

/**
 * A caseload seat as the invite guard sees it: the email it belongs to, and whether
 * that seat is a connected client or an invitation still waiting to be accepted.
 */
export type CaseloadSeat = { email: string | null; kind: "connected" | "pending" };

/**
 * An email that already holds a seat has nothing left to accept. Inviting it again
 * mints a second client record that no sign-in can ever resolve, so the caseload
 * keeps an "Invited" row for someone who is already there. Returns the reason to
 * refuse, or null when the invitation is new work.
 */
export function duplicateInvitationReason(email: string, caseload: readonly CaseloadSeat[]) {
  const seats = caseload.filter((entry) => entry.email?.toLowerCase() === email.toLowerCase());
  if (seats.some((seat) => seat.kind === "connected"))
    return "That client is already on your caseload.";
  if (seats.length) return "An invitation for that email is already outstanding.";
  return null;
}
