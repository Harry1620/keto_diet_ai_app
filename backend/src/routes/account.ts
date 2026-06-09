import { randomUUID } from 'crypto';
import { Router } from 'express';
import { supabaseAdmin } from '../config/supabase';
import { requireAuth } from '../middleware/auth';

const router = Router();

type OrganizationRole = 'owner' | 'admin' | 'practitioner' | 'client';

const VALID_PLANS = new Set(['starter', 'professional', 'enterprise']);
const VALID_PRACTITIONER_TYPES = new Set([
  'coach',
  'doctor',
  'nutritionist',
  'other',
]);

function getText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function makeSlug(value: string): string {
  const slug = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  return slug || 'office';
}

async function getOrganizationRole(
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

async function requireOrganizationAdmin(
  organizationId: string,
  userId: string,
): Promise<boolean> {
  const role = await getOrganizationRole(organizationId, userId);
  return role === 'owner' || role === 'admin';
}

router.get('/me', requireAuth, async (req, res) => {
  const userId = req.user!.id;

  const [
    { data: profile, error: profileError },
    { data: memberships, error: membershipsError },
    { data: workspaceAssignments, error: assignmentError },
    { data: clientHomes, error: clientError },
  ] = await Promise.all([
    supabaseAdmin
      .from('profiles')
      .select('id, full_name, phone, practitioner_type')
      .eq('id', userId)
      .single(),
    supabaseAdmin
      .from('organization_memberships')
      .select(`
        id,
        role,
        organization_id,
        organizations (id, name, slug, plan)
      `)
      .eq('user_id', userId)
      .order('created_at'),
    supabaseAdmin
      .from('workspace_memberships')
      .select('organization_id, workspace_id')
      .eq('user_id', userId),
    supabaseAdmin
      .from('clients')
      .select('organization_id, workspace_id')
      .eq('user_id', userId),
  ]);

  if (profileError) {
    res.status(500).json({ error: 'Unable to load profile' });
    return;
  }

  if (membershipsError || assignmentError || clientError) {
    res.status(500).json({ error: 'Unable to load tenant access' });
    return;
  }

  const organizationIds = (memberships ?? []).map(
    (membership) => membership.organization_id,
  );

  const { data: workspaces, error: workspaceError } = organizationIds.length
    ? await supabaseAdmin
        .from('workspaces')
        .select('id, organization_id, name, slug, is_default, archived_at')
        .in('organization_id', organizationIds)
        .order('name')
    : { data: [], error: null };

  if (workspaceError) {
    res.status(500).json({ error: 'Unable to load offices' });
    return;
  }

  const organizations = (memberships ?? []).map((membership) => {
    const role = membership.role as OrganizationRole;
    const accessibleWorkspaceIds = new Set<string>();

    if (role === 'owner' || role === 'admin') {
      for (const workspace of workspaces ?? []) {
        if (workspace.organization_id === membership.organization_id) {
          accessibleWorkspaceIds.add(workspace.id);
        }
      }
    } else if (role === 'practitioner') {
      for (const assignment of workspaceAssignments ?? []) {
        if (assignment.organization_id === membership.organization_id) {
          accessibleWorkspaceIds.add(assignment.workspace_id);
        }
      }
    } else {
      for (const client of clientHomes ?? []) {
        if (client.organization_id === membership.organization_id) {
          accessibleWorkspaceIds.add(client.workspace_id);
        }
      }
    }

    const organizationWorkspaces = (workspaces ?? []).filter(
      (workspace) =>
        workspace.organization_id === membership.organization_id &&
        accessibleWorkspaceIds.has(workspace.id),
    );

    return {
      membershipId: membership.id,
      role,
      organization: membership.organizations,
      defaultWorkspaceId:
        organizationWorkspaces.find((workspace) => workspace.is_default)?.id ??
        null,
      workspaces: organizationWorkspaces,
    };
  });

  res.json({
    user: {
      id: req.user!.id,
      email: req.user!.email,
    },
    profile,
    organizations,
  });
});

router.post('/organizations', requireAuth, async (req, res) => {
  const organizationName = getText(req.body.organizationName);
  const buyerName = getText(req.body.buyerName);
  const practitionerType = getText(req.body.practitionerType);
  const plan = getText(req.body.plan);

  if (organizationName.length < 2 || organizationName.length > 120) {
    res
      .status(400)
      .json({ error: 'Organization name must be between 2 and 120 characters' });
    return;
  }

  if (buyerName.length < 2 || buyerName.length > 100) {
    res
      .status(400)
      .json({ error: 'Your name must be between 2 and 100 characters' });
    return;
  }

  if (!VALID_PRACTITIONER_TYPES.has(practitionerType)) {
    res.status(400).json({ error: 'Invalid practitioner type' });
    return;
  }

  if (!VALID_PLANS.has(plan)) {
    res.status(400).json({ error: 'Invalid subscription plan' });
    return;
  }

  const { data, error } = await supabaseAdmin.rpc(
    'create_organization_for_user',
    {
      target_user_id: req.user!.id,
      organization_name: organizationName,
      buyer_name: buyerName,
      buyer_practitioner_type: practitionerType,
      selected_plan: plan,
    },
  );

  if (error) {
    console.error('Organization creation failed:', error);
    res.status(500).json({ error: 'Unable to create organization' });
    return;
  }

  res.status(201).json(data);
});

router.post(
  '/organizations/:organizationId/workspaces',
  requireAuth,
  async (req, res) => {
    const { organizationId } = req.params;
    const name = getText(req.body.name);

    if (name.length < 2 || name.length > 100) {
      res
        .status(400)
        .json({ error: 'Office name must be between 2 and 100 characters' });
      return;
    }

    if (!(await requireOrganizationAdmin(organizationId, req.user!.id))) {
      res.status(403).json({ error: 'Organization admin access required' });
      return;
    }

    const baseSlug = makeSlug(name);
    const { data: existing } = await supabaseAdmin
      .from('workspaces')
      .select('id')
      .eq('organization_id', organizationId)
      .eq('slug', baseSlug)
      .maybeSingle();
    const slug = existing
      ? `${baseSlug}-${randomUUID().slice(0, 8)}`
      : baseSlug;

    const { data, error } = await supabaseAdmin
      .from('workspaces')
      .insert({
        organization_id: organizationId,
        name,
        slug,
        is_default: false,
      })
      .select('id, organization_id, name, slug, is_default, archived_at')
      .single();

    if (error) {
      res.status(500).json({ error: 'Unable to create office' });
      return;
    }

    res.status(201).json(data);
  },
);

router.patch(
  '/organizations/:organizationId/workspaces/:workspaceId',
  requireAuth,
  async (req, res) => {
    const { organizationId, workspaceId } = req.params;

    if (!(await requireOrganizationAdmin(organizationId, req.user!.id))) {
      res.status(403).json({ error: 'Organization admin access required' });
      return;
    }

    if (req.body.archived === true) {
      const { data: workspace, error: workspaceError } = await supabaseAdmin
        .from('workspaces')
        .select('is_default')
        .eq('id', workspaceId)
        .eq('organization_id', organizationId)
        .single();

      if (workspaceError) {
        res.status(404).json({ error: 'Office not found' });
        return;
      }

      if (workspace.is_default) {
        res.status(409).json({
          error: 'Choose another default office before archiving this office',
        });
        return;
      }
    }

    if (req.body.setDefault === true) {
      const { error } = await supabaseAdmin.rpc('set_default_workspace', {
        target_organization_id: organizationId,
        target_workspace_id: workspaceId,
      });
      if (error) {
        res.status(400).json({ error: error.message });
        return;
      }
    }

    const updates: Record<string, unknown> = {};
    const name = getText(req.body.name);
    if (name) {
      if (name.length > 100) {
        res.status(400).json({ error: 'Office name is too long' });
        return;
      }
      updates.name = name;
    }
    if (req.body.archived === true) updates.archived_at = new Date().toISOString();
    if (req.body.archived === false) updates.archived_at = null;

    if (Object.keys(updates).length) {
      const { error } = await supabaseAdmin
        .from('workspaces')
        .update(updates)
        .eq('id', workspaceId)
        .eq('organization_id', organizationId);
      if (error) {
        res.status(500).json({ error: 'Unable to update office' });
        return;
      }
    }

    const { data, error } = await supabaseAdmin
      .from('workspaces')
      .select('id, organization_id, name, slug, is_default, archived_at')
      .eq('id', workspaceId)
      .eq('organization_id', organizationId)
      .single();

    if (error) {
      res.status(404).json({ error: 'Office not found' });
      return;
    }

    res.json(data);
  },
);

router.delete(
  '/organizations/:organizationId/workspaces/:workspaceId',
  requireAuth,
  async (req, res) => {
    const { organizationId, workspaceId } = req.params;

    if (!(await requireOrganizationAdmin(organizationId, req.user!.id))) {
      res.status(403).json({ error: 'Organization admin access required' });
      return;
    }

    const { error } = await supabaseAdmin.rpc(
      'delete_empty_archived_workspace',
      {
        target_organization_id: organizationId,
        target_workspace_id: workspaceId,
      },
    );

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    res.status(204).send();
  },
);

router.post(
  '/organizations/:organizationId/workspaces/:workspaceId/practitioners/:userId',
  requireAuth,
  async (req, res) => {
    const { organizationId, workspaceId, userId } = req.params;

    if (!(await requireOrganizationAdmin(organizationId, req.user!.id))) {
      res.status(403).json({ error: 'Organization admin access required' });
      return;
    }

    const role = await getOrganizationRole(organizationId, userId);
    if (role !== 'practitioner') {
      res.status(400).json({ error: 'User is not an organization practitioner' });
      return;
    }

    const { data, error } = await supabaseAdmin
      .from('workspace_memberships')
      .upsert(
        {
          organization_id: organizationId,
          workspace_id: workspaceId,
          user_id: userId,
          role: 'practitioner',
        },
        { onConflict: 'workspace_id,user_id' },
      )
      .select()
      .single();

    if (error) {
      res.status(400).json({ error: 'Unable to assign practitioner' });
      return;
    }

    res.status(201).json(data);
  },
);

router.delete(
  '/organizations/:organizationId/workspaces/:workspaceId/practitioners/:userId',
  requireAuth,
  async (req, res) => {
    const { organizationId, workspaceId, userId } = req.params;

    if (!(await requireOrganizationAdmin(organizationId, req.user!.id))) {
      res.status(403).json({ error: 'Organization admin access required' });
      return;
    }

    const { error } = await supabaseAdmin
      .from('workspace_memberships')
      .delete()
      .eq('organization_id', organizationId)
      .eq('workspace_id', workspaceId)
      .eq('user_id', userId);

    if (error) {
      res.status(500).json({ error: 'Unable to remove practitioner assignment' });
      return;
    }

    res.status(204).send();
  },
);

router.patch('/clients/:clientId/workspace', requireAuth, async (req, res) => {
  const { clientId } = req.params;
  const workspaceId = getText(req.body.workspaceId);

  const { data: client, error: clientError } = await supabaseAdmin
    .from('clients')
    .select('id, organization_id')
    .eq('id', clientId)
    .single();

  if (clientError || !client) {
    res.status(404).json({ error: 'Client not found' });
    return;
  }

  if (!(await requireOrganizationAdmin(client.organization_id, req.user!.id))) {
    res.status(403).json({ error: 'Organization admin access required' });
    return;
  }

  const { data, error } = await supabaseAdmin
    .from('clients')
    .update({ workspace_id: workspaceId })
    .eq('id', clientId)
    .eq('organization_id', client.organization_id)
    .select()
    .single();

  if (error) {
    res.status(400).json({ error: 'Unable to transfer client' });
    return;
  }

  res.json(data);
});

export default router;
