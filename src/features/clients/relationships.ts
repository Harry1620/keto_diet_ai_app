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
