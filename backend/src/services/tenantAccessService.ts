import { supabaseAdmin } from '../config/supabase';
import type {
  MembershipStatus,
  OrganizationRole,
  TenantContext,
  TenantPermission,
} from '../types/tenant';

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
  assistant: ['patients:read', 'patients:schedule', 'meal_plans:read'],
  viewer: ['patients:read', 'meal_plans:read', 'recipes:read', 'reports:read'],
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
  client: ['meal_plans:read', 'reports:read'],
} satisfies Record<OrganizationRole, TenantPermission[]>;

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
  return Boolean(
    role &&
      ['dietitian', 'nutritionist', 'practitioner'].includes(role),
  );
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

  const role = data.role as OrganizationRole;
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
  const tenant = await getTenantContext(organizationId, userId);
  if (!tenant) return false;
  if (tenant.permissions.includes('members:manage')) return true;

  const { data: client, error: clientError } = await supabaseAdmin
    .from('clients')
    .select('user_id, assigned_practitioner_id')
    .eq('id', clientId)
    .eq('organization_id', organizationId)
    .eq('workspace_id', workspaceId)
    .maybeSingle();

  if (clientError) throw clientError;
  if (!client) return false;
  if (client.user_id === userId) return true;
  if (!tenant.permissions.includes('patients:read')) return false;

  return client.assigned_practitioner_id === userId;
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
