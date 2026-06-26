import { supabaseAdmin } from '../config/supabase';

export type OrganizationRole = 'owner' | 'admin' | 'practitioner' | 'client';

export async function getOrganizationRole(
  organizationId: string,
  userId: string,
): Promise<OrganizationRole | null> {
  const { data, error } = await supabaseAdmin
    .from('organization_memberships')
    .select('role')
    .eq('organization_id', organizationId)
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw error;
  return (data?.role as OrganizationRole | undefined) ?? null;
}

export async function canManageOrganizationKnowledge(
  organizationId: string,
  userId: string,
): Promise<boolean> {
  const role = await getOrganizationRole(organizationId, userId);
  return role === 'owner' || role === 'admin' || role === 'practitioner';
}

export async function canAccessClient(
  organizationId: string,
  workspaceId: string,
  clientId: string,
  userId: string,
): Promise<boolean> {
  const role = await getOrganizationRole(organizationId, userId);
  if (role === 'owner' || role === 'admin') return true;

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
  if (role !== 'practitioner') return false;

  if (client.assigned_practitioner_id === userId) return true;
  return false;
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
