import { supabaseAdmin } from '../config/supabase';
import type {
  CanonicalOrganizationRole,
  MembershipStatus,
  OrganizationRole,
  TenantContext,
  TenantPermission,
} from '../types/tenant';
import { canAccessClinicalByPolicy } from './patientAuthorization';

const ACTIVE_MEMBERSHIP_STATUS: MembershipStatus = 'active';

const ROLE_PERMISSIONS = {
  owner: [
    'organization:delete',
    'organization:billing',
    'organization:transfer',
    'organization:settings:update',
    'members:invite',
    'members:manage',
    'patients:read',
    'patients:create',
    'patients:update',
    'patients:schedule',
    'meal_plans:read',
    'meal_plans:create',
    'meal_plans:edit',
    'meal_plans:approve',
    'meal_plans:release',
    'recipes:read',
    'recipes:upload',
    'reports:read',
    'reports:create',
    'ai:use',
    'ai_knowledge:manage',
  ],
  admin: [
    'organization:billing',
    'organization:settings:update',
    'members:invite',
    'members:manage',
  ],
  dietitian: [
    'patients:read',
    'patients:create',
    'patients:update',
    'meal_plans:read',
    'meal_plans:create',
    'meal_plans:edit',
    'recipes:read',
    'recipes:upload',
    'reports:read',
    'reports:create',
    'ai:use',
  ],
  nutritionist: [
    'patients:read',
    'patients:update',
    'meal_plans:read',
    'meal_plans:edit',
    'reports:read',
    'reports:create',
    'recipes:read',
  ],
  assistant: ['recipes:read'],
  viewer: ['recipes:read'],
  practitioner: [
    'patients:read',
    'patients:create',
    'patients:update',
    'meal_plans:read',
    'meal_plans:create',
    'meal_plans:edit',
    'recipes:read',
    'recipes:upload',
    'reports:read',
    'reports:create',
    'ai:use',
    'ai_knowledge:manage',
  ],
  client: [],
} satisfies Record<OrganizationRole, TenantPermission[]>;

export function normalizeOrganizationRole(
  role: OrganizationRole,
): CanonicalOrganizationRole | 'client' {
  if (role === 'dietitian' || role === 'nutritionist') return 'practitioner';
  if (role === 'assistant') return 'viewer';
  return role;
}

export function permissionsForRole(
  role: OrganizationRole,
): TenantPermission[] {
  return ROLE_PERMISSIONS[role] ?? [];
}

export function hasTenantPermission(
  role: OrganizationRole,
  permission: TenantPermission,
): boolean {
  return permissionsForRole(role).includes(permission);
}

export function isOrganizationStaffRole(role: OrganizationRole | null): boolean {
  return Boolean(role && role !== 'client');
}

export function isClinicalContributorRole(
  role: OrganizationRole | null,
): boolean {
  return Boolean(role && normalizeOrganizationRole(role) === 'practitioner');
}

export async function getTenantContext(
  organizationId: string,
  userId: string,
): Promise<TenantContext | null> {
  const { data, error } = await supabaseAdmin
    .from('organization_memberships')
    .select('id, role, status, joined_at')
    .eq('organization_id', organizationId)
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  const role = normalizeOrganizationRole(data.role as OrganizationRole);
  const status =
    (data.status as MembershipStatus | null) ?? ACTIVE_MEMBERSHIP_STATUS;

  if (status !== ACTIVE_MEMBERSHIP_STATUS) return null;

  return {
    organizationId,
    membershipId: data.id,
    userId,
    role,
    status,
    permissions: permissionsForRole(role),
  };
}

export async function getOrganizationRole(
  organizationId: string,
  userId: string,
): Promise<OrganizationRole | null> {
  const tenant = await getTenantContext(organizationId, userId);
  return tenant?.role ?? null;
}

export async function canManageOrganizationKnowledge(
  organizationId: string,
  userId: string,
): Promise<boolean> {
  const tenant = await getTenantContext(organizationId, userId);
  return Boolean(
    tenant && tenant.permissions.includes('ai_knowledge:manage'),
  );
}

export async function canAccessClient(
  organizationId: string,
  workspaceId: string,
  clientId: string,
  userId: string,
): Promise<boolean> {
  return canAccessClinicalClient(userId, organizationId, clientId);
}

export async function canAccessClinicalClient(
  userId: string,
  organizationId: string,
  clientId: string,
): Promise<boolean> {
  const { data: client, error: clientError } = await supabaseAdmin
    .from('clients')
    .select('id')
    .eq('id', clientId)
    .eq('organization_id', organizationId)
    .maybeSingle();
  if (clientError) throw clientError;
  if (!client) return false;

  const tenant = await getTenantContext(organizationId, userId);
  if (!tenant) return false;
  if (tenant.role === 'owner') {
    return canAccessClinicalByPolicy({
      role: 'owner',
      membershipStatus: tenant.status,
      assignment: null,
      sameOrganization: true,
    });
  }
  if (tenant.role !== 'practitioner') return false;

  const { data, error } = await supabaseAdmin
    .from('client_practitioner_assignments')
    .select('starts_at, ends_at, revoked_at')
    .eq('organization_id', organizationId)
    .eq('client_id', clientId)
    .eq('practitioner_user_id', userId)
    .is('revoked_at', null)
    .maybeSingle();

  if (error) throw error;
  return canAccessClinicalByPolicy({
    role: 'practitioner',
    membershipStatus: tenant.status,
    assignment: data
      ? {
          startsAt: data.starts_at,
          endsAt: data.ends_at,
          revokedAt: data.revoked_at,
        }
      : null,
    sameOrganization: true,
  });
}

export async function canManageClientCareTeam(
  userId: string,
  organizationId: string,
  clientId: string,
): Promise<boolean> {
  const { data: client, error: clientError } = await supabaseAdmin
    .from('clients')
    .select('id')
    .eq('id', clientId)
    .eq('organization_id', organizationId)
    .maybeSingle();
  if (clientError) throw clientError;
  if (!client) return false;

  const tenant = await getTenantContext(organizationId, userId);
  if (!tenant) return false;
  if (tenant.role === 'owner') return true;
  if (tenant.role !== 'practitioner') return false;

  const now = new Date().toISOString();
  const { data, error } = await supabaseAdmin
    .from('client_practitioner_assignments')
    .select('id')
    .eq('organization_id', organizationId)
    .eq('client_id', clientId)
    .eq('practitioner_user_id', userId)
    .eq('assignment_type', 'primary')
    .is('revoked_at', null)
    .lte('starts_at', now)
    .maybeSingle();

  if (error) throw error;
  return Boolean(data);
}

export async function canAccessOwnCareConnection(
  userId: string,
  clientId: string,
): Promise<boolean> {
  const { data, error } = await supabaseAdmin
    .from('clients')
    .select('id')
    .eq('id', clientId)
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw error;
  return Boolean(data);
}

export async function canReadReleasedPatientPlan(
  userId: string,
  clientId: string,
  planId: string,
): Promise<boolean> {
  if (!(await canAccessOwnCareConnection(userId, clientId))) return false;

  const { data, error } = await supabaseAdmin
    .from('generated_plans')
    .select('id')
    .eq('id', planId)
    .eq('client_id', clientId)
    .eq('status', 'released')
    .eq('selected_for_release', true)
    .maybeSingle();

  if (error) throw error;
  return Boolean(data);
}

export async function listAccessibleClinicalClientIds(
  organizationId: string,
  userId: string,
): Promise<string[] | null> {
  const tenant = await getTenantContext(organizationId, userId);
  if (!tenant || !['owner', 'practitioner'].includes(tenant.role)) return null;
  if (tenant.role === 'owner') return [];

  const now = new Date().toISOString();
  const { data, error } = await supabaseAdmin
    .from('client_practitioner_assignments')
    .select('client_id')
    .eq('organization_id', organizationId)
    .eq('practitioner_user_id', userId)
    .is('revoked_at', null)
    .lte('starts_at', now)
    .or(`ends_at.is.null,ends_at.gt.${now}`);

  if (error) throw error;
  return [...new Set((data ?? []).map((item) => item.client_id))];
}

export async function assertPlannerOwnership(input: {
  organizationId: string | null;
  workspaceId: string | null;
  clientId: string | null;
  userId: string;
}): Promise<void> {
  const values = [input.organizationId, input.workspaceId, input.clientId];
  if (values.every((value) => value === null)) return;
  if (values.some((value) => value === null)) {
    throw new Error(
      'organization_id, workspace_id and client_id must be provided together.',
    );
  }

  const allowed = await canAccessClient(
    input.organizationId!,
    input.workspaceId!,
    input.clientId!,
    input.userId,
  );
  if (!allowed) throw new Error('You do not have access to this patient.');
}
