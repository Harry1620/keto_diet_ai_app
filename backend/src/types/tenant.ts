export type CanonicalOrganizationRole =
  | 'owner'
  | 'admin'
  | 'practitioner'
  | 'viewer';

export type OrganizationRole =
  | CanonicalOrganizationRole
  | 'dietitian'
  | 'nutritionist'
  | 'assistant'
  | 'client';

export type MembershipStatus = 'active' | 'pending' | 'suspended';

export type TenantPermission =
  | 'organization:delete'
  | 'organization:billing'
  | 'organization:transfer'
  | 'organization:settings:update'
  | 'members:invite'
  | 'members:manage'
  | 'patients:read'
  | 'patients:create'
  | 'patients:update'
  | 'patients:schedule'
  | 'meal_plans:read'
  | 'meal_plans:create'
  | 'meal_plans:edit'
  | 'meal_plans:approve'
  | 'meal_plans:release'
  | 'recipes:read'
  | 'recipes:upload'
  | 'reports:read'
  | 'reports:create'
  | 'ai:use'
  | 'ai_knowledge:manage';

export interface TenantContext {
  organizationId: string;
  membershipId: string;
  userId: string;
  role: OrganizationRole;
  status: MembershipStatus;
  permissions: TenantPermission[];
}

export type CareAssignmentType = 'primary' | 'covering';
