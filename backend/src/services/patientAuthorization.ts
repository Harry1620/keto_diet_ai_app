import type { CanonicalOrganizationRole, MembershipStatus } from '../types/tenant';

export interface AssignmentWindow {
  startsAt: string;
  endsAt: string | null;
  revokedAt: string | null;
}

export function isAssignmentActive(
  assignment: AssignmentWindow | null,
  now = new Date(),
): boolean {
  if (!assignment || assignment.revokedAt) return false;
  const startsAt = new Date(assignment.startsAt);
  const endsAt = assignment.endsAt ? new Date(assignment.endsAt) : null;
  return startsAt <= now && (!endsAt || endsAt > now);
}

export function canAccessClinicalByPolicy(input: {
  role: CanonicalOrganizationRole | null;
  membershipStatus: MembershipStatus | null;
  assignment: AssignmentWindow | null;
  sameOrganization: boolean;
  now?: Date;
}): boolean {
  if (!input.sameOrganization || input.membershipStatus !== 'active') return false;
  if (input.role === 'owner') return true;
  return input.role === 'practitioner' && isAssignmentActive(input.assignment, input.now);
}

export function canAccessPatientSafeResource(input: {
  ownsClient: boolean;
  released: boolean;
}): boolean {
  return input.ownsClient && input.released;
}
