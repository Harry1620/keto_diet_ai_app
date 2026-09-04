export type ConvexIdentity = { subject: string; org_id?: string; org_role?: string };

export function requireIdentity(identity: ConvexIdentity | null) {
  if (!identity) throw new Error("Unauthenticated");
  return identity;
}

export function requireOrganization(identity: ConvexIdentity | null, clerkOrganizationId: string) {
  const authenticated = requireIdentity(identity);
  if (authenticated.org_id !== clerkOrganizationId) throw new Error("Workspace access denied");
  return authenticated;
}

export function requireRelationshipActor(
  actorUserId: string,
  clientUserId: string,
  professionalUserId: string,
) {
  if (actorUserId !== clientUserId && actorUserId !== professionalUserId)
    throw new Error("Relationship access denied");
}
