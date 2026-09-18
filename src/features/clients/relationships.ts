export const relationshipStates = ["invited", "active", "paused", "ended"] as const;
export type RelationshipState = (typeof relationshipStates)[number];

const allowed: Record<RelationshipState, readonly RelationshipState[]> = {
  invited: ["active", "ended"],
  active: ["paused", "ended"],
  paused: ["active", "ended"],
  ended: [],
};

export function transitionRelationship(from: RelationshipState, to: RelationshipState) {
  if (!allowed[from].includes(to))
    throw new Error(`Cannot transition relationship from ${from} to ${to}`);
  return to;
}

export const careRoles = ["dietitian", "coach"] as const;
export type CareRole = (typeof careRoles)[number];

/**
 * A relationship holds its care role slot until it ends: paused care is resumed,
 * not replaced, so only an ended or withdrawn connection frees the role.
 */
export function occupiesCareRole(relationship: {
  status: RelationshipState;
  consentStatus: "pending" | "granted" | "withdrawn";
}) {
  return relationship.status !== "ended" && relationship.consentStatus !== "withdrawn";
}

/** Second person in the same role means two owners of one plan, so it is refused by name. */
export function clientCareRoleConflict(role: CareRole) {
  return `You already work with a ${role}. End that connection before connecting with another ${role}.`;
}

export function professionalCareRoleConflict(role: CareRole) {
  return `This client already works with another ${role}. They can only have one ${role} at a time.`;
}
