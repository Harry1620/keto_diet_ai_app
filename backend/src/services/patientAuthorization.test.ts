import { describe, expect, it } from 'vitest';
import {
  canAccessClinicalByPolicy,
  canAccessPatientSafeResource,
} from './patientAuthorization';

const now = new Date('2026-07-22T12:00:00.000Z');
const activeAssignment = {
  startsAt: '2026-07-20T00:00:00.000Z',
  endsAt: '2026-07-25T00:00:00.000Z',
  revokedAt: null,
};

describe('patient privacy matrix', () => {
  const cases = [
    ['owner', 'owner', 'active', null, true, true],
    ['primary practitioner', 'practitioner', 'active', activeAssignment, true, true],
    ['covering practitioner', 'practitioner', 'active', activeAssignment, true, true],
    ['covering before start', 'practitioner', 'active', { ...activeAssignment, startsAt: '2026-07-23T00:00:00.000Z' }, true, false],
    ['covering after expiry', 'practitioner', 'active', { ...activeAssignment, endsAt: '2026-07-22T11:59:59.000Z' }, true, false],
    ['unassigned same office', 'practitioner', 'active', null, true, false],
    ['unassigned other office', 'practitioner', 'active', null, true, false],
    ['admin', 'admin', 'active', null, true, false],
    ['viewer', 'viewer', 'active', null, true, false],
    ['outside organization', null, null, null, false, false],
    ['suspended practitioner', 'practitioner', 'suspended', activeAssignment, true, false],
    ['removed practitioner', null, null, activeAssignment, true, false],
    ['revoked coverage', 'practitioner', 'active', { ...activeAssignment, revokedAt: '2026-07-22T10:00:00.000Z' }, true, false],
  ] as const;

  it.each(cases)('%s clinical access is %s', (_name, role, membershipStatus, assignment, sameOrganization, expected) => {
    expect(canAccessClinicalByPolicy({
      role,
      membershipStatus,
      assignment,
      sameOrganization,
      now,
    })).toBe(expected);
  });

  it('allows a patient only their own released resource', () => {
    expect(canAccessPatientSafeResource({ ownsClient: true, released: true })).toBe(true);
    expect(canAccessPatientSafeResource({ ownsClient: true, released: false })).toBe(false);
    expect(canAccessPatientSafeResource({ ownsClient: false, released: true })).toBe(false);
  });

  it('does not grant public access', () => {
    expect(canAccessClinicalByPolicy({ role: null, membershipStatus: null, assignment: null, sameOrganization: false })).toBe(false);
  });
});
