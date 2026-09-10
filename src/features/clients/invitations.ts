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
