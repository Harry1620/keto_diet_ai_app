export type ConvexIdentity = { subject: string };

export function requireIdentity(identity: ConvexIdentity | null) {
  if (!identity) throw new Error("Unauthenticated");
  return identity;
}

export function requireRelationshipActor(
  actorUserId: string,
  clientUserId: string,
  professionalUserId: string,
) {
  if (actorUserId !== clientUserId && actorUserId !== professionalUserId)
    throw new Error("Relationship access denied");
}
