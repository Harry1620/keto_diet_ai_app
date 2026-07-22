import { createHash, randomBytes, randomUUID } from 'crypto';
import { Router } from 'express';
import { supabaseAdmin } from '../config/supabase';
import { requireAuth } from '../middleware/auth';
import {
  buildInvitationUrl,
  sendInvitationEmail,
} from '../services/invitationEmail';
import {
  canAccessClinicalClient,
  canAccessOwnCareConnection,
  canManageClientCareTeam,
  canReadReleasedPatientPlan,
  getOrganizationRole,
  hasTenantPermission,
  isOrganizationStaffRole,
  listAccessibleClinicalClientIds,
  normalizeOrganizationRole,
  permissionsForRole,
} from '../services/tenantAccessService';
import type { OrganizationRole } from '../types/tenant';
import { listPlansForContext } from '../services/planWorkflowService';

const router = Router();

const VALID_PLANS = new Set(['starter', 'professional', 'enterprise']);
const INVITABLE_ORGANIZATION_ROLES = new Set<OrganizationRole>([
  'admin',
  'practitioner',
  'viewer',
]);
const VALID_PRACTITIONER_TYPES = new Set([
  'coach',
  'dietitian',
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

async function requireOrganizationAdmin(
  organizationId: string,
  userId: string,
): Promise<boolean> {
  const role = await getOrganizationRole(organizationId, userId);
  return Boolean(
    role && hasTenantPermission(role, 'organization:settings:update'),
  );
}

function hashInvitationToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function maskEmail(email: string): string {
  const [local = '', domain = ''] = email.split('@');
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}${'*'.repeat(Math.max(3, local.length - visible.length))}@${domain}`;
}

async function getAccessibleWorkspaceIds(
  organizationId: string,
  userId: string,
  role: OrganizationRole,
): Promise<string[]> {
  if (hasTenantPermission(role, 'members:manage')) {
    const { data, error } = await supabaseAdmin
      .from('workspaces')
      .select('id')
      .eq('organization_id', organizationId)
      .is('archived_at', null);
    if (error) throw error;
    return (data ?? []).map((workspace) => workspace.id);
  }

  if (isOrganizationStaffRole(role)) {
    const { data, error } = await supabaseAdmin
      .from('workspace_memberships')
      .select('workspace_id')
      .eq('organization_id', organizationId)
      .eq('user_id', userId);
    if (error) throw error;
    return (data ?? []).map((membership) => membership.workspace_id);
  }

  const { data, error } = await supabaseAdmin
    .from('clients')
    .select('workspace_id')
    .eq('organization_id', organizationId)
    .eq('user_id', userId);
  if (error) throw error;
  return (data ?? []).map((client) => client.workspace_id);
}

async function canAccessWorkspace(
  organizationId: string,
  workspaceId: string,
  userId: string,
): Promise<{ allowed: boolean; role: OrganizationRole | null }> {
  const role = await getOrganizationRole(organizationId, userId);
  if (!role) return { allowed: false, role: null };

  const workspaceIds = await getAccessibleWorkspaceIds(
    organizationId,
    userId,
    role,
  );
  return { allowed: workspaceIds.includes(workspaceId), role };
}

async function isActiveOrganizationWorkspace(
  organizationId: string,
  workspaceId: string,
): Promise<boolean> {
  if (!workspaceId) return false;

  const { data, error } = await supabaseAdmin
    .from('workspaces')
    .select('id')
    .eq('id', workspaceId)
    .eq('organization_id', organizationId)
    .is('archived_at', null)
    .maybeSingle();

  if (error) throw error;
  return Boolean(data);
}

async function enrichClients<T extends {
  workspace_id: string;
  assigned_practitioner_id: string | null;
}>(clients: T[]) {
  const workspaceIds = [...new Set(clients.map((client) => client.workspace_id))];
  const practitionerIds = [
    ...new Set(
      clients
        .map((client) => client.assigned_practitioner_id)
        .filter((id): id is string => Boolean(id)),
    ),
  ];

  const [workspaceResult, practitionerResult] = await Promise.all([
    workspaceIds.length
      ? supabaseAdmin.from('workspaces').select('id, name').in('id', workspaceIds)
      : Promise.resolve({ data: [], error: null }),
    practitionerIds.length
      ? supabaseAdmin
          .from('profiles')
          .select('id, full_name')
          .in('id', practitionerIds)
      : Promise.resolve({ data: [], error: null }),
  ]);

  if (workspaceResult.error || practitionerResult.error) {
    throw workspaceResult.error ?? practitionerResult.error;
  }

  const workspaces = new Map(
    (workspaceResult.data ?? []).map((workspace) => [workspace.id, workspace]),
  );
  const practitioners = new Map(
    (practitionerResult.data ?? []).map((practitioner) => [
      practitioner.id,
      practitioner,
    ]),
  );

  return clients.map((client) => ({
    ...client,
    workspaces: workspaces.get(client.workspace_id) ?? null,
    assigned_practitioner: client.assigned_practitioner_id
      ? practitioners.get(client.assigned_practitioner_id) ?? null
      : null,
  }));
}

function invitationStatus(invitation: {
  accepted_at: string | null;
  revoked_at: string | null;
  expires_at: string;
}): 'pending' | 'accepted' | 'revoked' | 'expired' {
  if (invitation.accepted_at) return 'accepted';
  if (invitation.revoked_at) return 'revoked';
  if (new Date(invitation.expires_at).getTime() <= Date.now()) return 'expired';
  return 'pending';
}

async function recordAudit(input: {
  organizationId: string;
  actorUserId: string;
  action: string;
  targetType: string;
  targetId: string;
  metadata?: Record<string, unknown>;
}) {
  const { error } = await supabaseAdmin.from('audit_logs').insert({
    organization_id: input.organizationId,
    actor_user_id: input.actorUserId,
    action: input.action,
    target_type: input.targetType,
    target_id: input.targetId,
    metadata: input.metadata ?? {},
  });
  if (error) console.error('Audit log write failed:', error);
}

router.get('/me', requireAuth, async (req, res) => {
  const userId = req.user!.id;
  const fallbackFullName =
    getText(req.user?.user_metadata?.full_name) ||
    getText(req.user?.user_metadata?.name) ||
    req.user!.email?.split('@')[0] ||
    'Member';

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
      .maybeSingle(),
    supabaseAdmin
      .from('organization_memberships')
      .select('id, role, organization_id, status')
      .eq('user_id', userId)
      .eq('status', 'active')
      .order('created_at'),
    supabaseAdmin
      .from('workspace_memberships')
      .select('organization_id, workspace_id')
      .eq('user_id', userId),
    supabaseAdmin
      .from('clients')
      .select('id, organization_id, workspace_id, user_id, email')
      .eq('user_id', userId),
  ]);

  if (profileError) {
    res.status(500).json({ error: 'Unable to load profile' });
    return;
  }

  const profileProvisionResult = profile
    ? { data: profile, error: null }
    : await supabaseAdmin
        .from('profiles')
        .upsert(
          {
            id: userId,
            full_name: fallbackFullName,
          },
          { onConflict: 'id' },
        )
        .select('id, full_name, phone, practitioner_type')
        .single();

  if (profileProvisionResult.error) {
    res.status(500).json({ error: 'Unable to provision profile' });
    return;
  }

  const resolvedProfile = profileProvisionResult.data;

  if (!resolvedProfile) {
    res.status(500).json({ error: 'Unable to load profile' });
    return;
  }

  if (membershipsError || assignmentError || clientError) {
    res.status(500).json({ error: 'Unable to load tenant access' });
    return;
  }

  const clientHomesWithUser = clientHomes ?? [];

  const resolvedMemberships = (memberships ?? []).filter(
    (membership) => membership.role !== 'client',
  );

  const organizationIds = [
    ...new Set(
      [
        ...resolvedMemberships.map((membership) => membership.organization_id),
        ...clientHomesWithUser.map((client) => client.organization_id),
      ],
    ),
  ];

  const [organizationResult, workspaceResult] = await Promise.all([
    organizationIds.length
      ? supabaseAdmin
          .from('organizations')
          .select('id, name, slug, plan')
          .in('id', organizationIds)
      : Promise.resolve({ data: [], error: null }),
    organizationIds.length
      ? supabaseAdmin
          .from('workspaces')
          .select('id, organization_id, name, slug, is_default, archived_at')
          .in('organization_id', organizationIds)
          .order('name')
      : Promise.resolve({ data: [], error: null }),
  ]);

  if (organizationResult.error || workspaceResult.error) {
    console.error(
      'Account tenant context loading failed:',
      organizationResult.error ?? workspaceResult.error,
    );
    res.status(500).json({ error: 'Unable to load workspace context' });
    return;
  }

  const organizationById = new Map(
    (organizationResult.data ?? []).map((organization) => [
      organization.id,
      organization,
    ]),
  );
  const workspaces = workspaceResult.data ?? [];

  const organizations = resolvedMemberships.map((membership) => {
    const role = normalizeOrganizationRole(
      membership.role as OrganizationRole,
    );
    const organization = organizationById.get(membership.organization_id);
    const accessibleWorkspaceIds = new Set<string>();

    if (hasTenantPermission(role, 'members:manage')) {
      for (const workspace of workspaces ?? []) {
        if (workspace.organization_id === membership.organization_id) {
          accessibleWorkspaceIds.add(workspace.id);
        }
      }
    } else if (isOrganizationStaffRole(role)) {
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
      permissions: permissionsForRole(role),
      organization,
      defaultOfficeId:
        organizationWorkspaces.find((workspace) => workspace.is_default)?.id ??
        null,
      offices: organizationWorkspaces,
      defaultWorkspaceId:
        organizationWorkspaces.find((workspace) => workspace.is_default)?.id ??
        null,
      workspaces: organizationWorkspaces,
    };
  });

  if (organizations.some((membership) => !membership.organization)) {
    res.status(500).json({ error: 'Organization membership is incomplete' });
    return;
  }

  const careConnections = clientHomesWithUser.map((client) => ({
    clientId: client.id,
    status: 'active',
    organization: organizationById.get(client.organization_id) ?? null,
    office:
      workspaces.find((workspace) => workspace.id === client.workspace_id) ??
      null,
  }));

  res.json({
    user: {
      id: req.user!.id,
      email: req.user!.email,
    },
    profile: {
      ...resolvedProfile,
      practitionerTitle: resolvedProfile.practitioner_type,
    },
    personal: {
      available: true,
      label: 'Personal',
      workspaceLabel: 'Wellness',
    },
    organizations,
    careConnections,
  });
});

router.get('/me/care-connections', requireAuth, async (req, res) => {
  const { data: clients, error } = await supabaseAdmin
    .from('clients')
    .select('id, organization_id, workspace_id, status')
    .eq('user_id', req.user!.id)
    .order('created_at', { ascending: false });
  if (error) {
    res.status(500).json({ error: 'Unable to load care connections' });
    return;
  }

  const organizationIds = [
    ...new Set((clients ?? []).map((client) => client.organization_id)),
  ];
  const officeIds = [
    ...new Set((clients ?? []).map((client) => client.workspace_id)),
  ];
  const [organizationResult, officeResult] = await Promise.all([
    organizationIds.length
      ? supabaseAdmin
          .from('organizations')
          .select('id, name')
          .in('id', organizationIds)
      : Promise.resolve({ data: [], error: null }),
    officeIds.length
      ? supabaseAdmin.from('workspaces').select('id, name').in('id', officeIds)
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (organizationResult.error || officeResult.error) {
    res.status(500).json({ error: 'Unable to load care connection details' });
    return;
  }

  const organizations = new Map(
    (organizationResult.data ?? []).map((item) => [item.id, item]),
  );
  const offices = new Map(
    (officeResult.data ?? []).map((item) => [item.id, item]),
  );
  res.json(
    (clients ?? []).map((client) => ({
      clientId: client.id,
      status: client.status,
      organization: organizations.get(client.organization_id) ?? null,
      office: offices.get(client.workspace_id) ?? null,
    })),
  );
});

router.get('/me/care/:clientId', requireAuth, async (req, res) => {
  if (!(await canAccessOwnCareConnection(req.user!.id, req.params.clientId))) {
    res.status(404).json({ error: 'Care connection not found' });
    return;
  }

  const { data: client, error } = await supabaseAdmin
    .from('clients')
    .select(
      'id, organization_id, workspace_id, full_name, email, phone, health_goal, diet_preference, height_cm, weight_kg, status',
    )
    .eq('id', req.params.clientId)
    .eq('user_id', req.user!.id)
    .single();
  if (error || !client) {
    res.status(404).json({ error: 'Care connection not found' });
    return;
  }

  const [organizationResult, officeResult, assignmentResult] =
    await Promise.all([
      supabaseAdmin
        .from('organizations')
        .select('id, name')
        .eq('id', client.organization_id)
        .single(),
      supabaseAdmin
        .from('workspaces')
        .select('id, name')
        .eq('id', client.workspace_id)
        .single(),
      supabaseAdmin
        .from('client_practitioner_assignments')
        .select('practitioner_user_id, assignment_type, starts_at, ends_at')
        .eq('client_id', client.id)
        .is('revoked_at', null)
        .lte('starts_at', new Date().toISOString())
        .or(`ends_at.is.null,ends_at.gt.${new Date().toISOString()}`),
    ]);

  if (
    organizationResult.error ||
    officeResult.error ||
    assignmentResult.error
  ) {
    res.status(500).json({ error: 'Unable to load care connection details' });
    return;
  }

  const practitionerIds = [
    ...new Set(
      (assignmentResult.data ?? []).map((item) => item.practitioner_user_id),
    ),
  ];
  const profileResult = practitionerIds.length
    ? await supabaseAdmin
        .from('profiles')
        .select('id, full_name, practitioner_type')
        .in('id', practitionerIds)
    : { data: [], error: null };
  if (profileResult.error) {
    res.status(500).json({ error: 'Unable to load care-team contacts' });
    return;
  }
  const profiles = new Map(
    (profileResult.data ?? []).map((item) => [item.id, item]),
  );

  res.json({
    client: {
      id: client.id,
      fullName: client.full_name,
      email: client.email,
      phone: client.phone,
      healthGoal: client.health_goal,
      dietPreference: client.diet_preference,
      heightCm: client.height_cm,
      weightKg: client.weight_kg,
      status: client.status,
    },
    organization: organizationResult.data,
    office: officeResult.data,
    careTeam: (assignmentResult.data ?? []).map((assignment) => ({
      assignmentType: assignment.assignment_type,
      startsAt: assignment.starts_at,
      endsAt: assignment.ends_at,
      practitioner: profiles.get(assignment.practitioner_user_id) ?? null,
    })),
  });
});

router.get('/me/care/:clientId/plans', requireAuth, async (req, res) => {
  if (!(await canAccessOwnCareConnection(req.user!.id, req.params.clientId))) {
    res.status(404).json({ error: 'Care connection not found' });
    return;
  }
  const { data, error } = await supabaseAdmin
    .from('generated_plans')
    .select(
      'id, goal, diet_type, status, recommendations, recommended_foods, foods_to_avoid, released_at, created_at',
    )
    .eq('client_id', req.params.clientId)
    .eq('status', 'released')
    .eq('selected_for_release', true)
    .order('released_at', { ascending: false });
  if (error) {
    res.status(500).json({ error: 'Unable to load released plans' });
    return;
  }
  res.json(data ?? []);
});

router.get('/me/care/:clientId/plans/:planId', requireAuth, async (req, res) => {
  const { clientId, planId } = req.params;
  if (!(await canReadReleasedPatientPlan(req.user!.id, clientId, planId))) {
    res.status(404).json({ error: 'Released plan not found' });
    return;
  }
  const { data, error } = await supabaseAdmin
    .from('generated_plans')
    .select(
      'id, organization_id, goal, diet_type, non_veg_days, targets, conditions, plan, recommendations, recommended_foods, foods_to_avoid, released_at, created_at',
    )
    .eq('id', planId)
    .single();
  if (error || !data) {
    res.status(404).json({ error: 'Released plan not found' });
    return;
  }
  void recordAudit({
    organizationId: data.organization_id,
    actorUserId: req.user!.id,
    action: 'patient_plan_viewed',
    targetType: 'generated_plan',
    targetId: planId,
  });
  res.json(data);
});

router.get('/me/care/:clientId/reports', requireAuth, async (req, res) => {
  if (!(await canAccessOwnCareConnection(req.user!.id, req.params.clientId))) {
    res.status(404).json({ error: 'Care connection not found' });
    return;
  }
  const { data, error } = await supabaseAdmin
    .from('blood_reports')
    .select('id, original_filename, mime_type, created_at, released_to_patient_at')
    .eq('client_id', req.params.clientId)
    .not('released_to_patient_at', 'is', null)
    .order('released_to_patient_at', { ascending: false });
  if (error) {
    res.status(500).json({ error: 'Unable to load released reports' });
    return;
  }
  res.json(
    (data ?? []).map((report) => ({
      id: report.id,
      filename: report.original_filename,
      mimeType: report.mime_type,
      createdAt: report.created_at,
      releasedAt: report.released_to_patient_at,
    })),
  );
});

router.get('/me/care/:clientId/reports/:reportId', requireAuth, async (req, res) => {
  if (!(await canAccessOwnCareConnection(req.user!.id, req.params.clientId))) {
    res.status(404).json({ error: 'Released report not found' });
    return;
  }
  const { data: report, error } = await supabaseAdmin
    .from('blood_reports')
    .select(
      'id, organization_id, client_id, storage_bucket, storage_path, original_filename, mime_type, created_at, released_to_patient_at',
    )
    .eq('id', req.params.reportId)
    .eq('client_id', req.params.clientId)
    .not('released_to_patient_at', 'is', null)
    .maybeSingle();
  if (error || !report) {
    res.status(404).json({ error: 'Released report not found' });
    return;
  }
  const signedResult = await supabaseAdmin.storage
    .from(report.storage_bucket)
    .createSignedUrl(report.storage_path, 60 * 10);
  if (signedResult.error) {
    res.status(500).json({ error: 'Unable to open released report' });
    return;
  }
  void recordAudit({
    organizationId: report.organization_id,
    actorUserId: req.user!.id,
    action: 'patient_report_viewed',
    targetType: 'blood_report',
    targetId: report.id,
  });
  res.json({
    id: report.id,
    filename: report.original_filename,
    mimeType: report.mime_type,
    createdAt: report.created_at,
    signedUrl: signedResult.data.signedUrl,
    expiresInSeconds: 600,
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

  if ((await getOrganizationRole(client.organization_id, req.user!.id)) !== 'owner') {
    res.status(403).json({ error: 'Organization owner access required' });
    return;
  }

  if (
    !(await isActiveOrganizationWorkspace(client.organization_id, workspaceId))
  ) {
    res.status(400).json({ error: 'Invalid destination office' });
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

router.get(
  ['/clients', '/organizations/:organizationId/clients'],
  requireAuth,
  async (req, res) => {
  const pathOrganizationId = getText(req.params.organizationId);
  const queryOrganizationId = getText(req.query.organizationId);
  if (
    pathOrganizationId &&
    queryOrganizationId &&
    pathOrganizationId !== queryOrganizationId
  ) {
    res.status(400).json({ error: 'Conflicting organization context' });
    return;
  }
  const organizationId = pathOrganizationId || queryOrganizationId;
  const workspaceId = getText(req.query.workspaceId);
  const search = getText(req.query.search).replace(/[,%]/g, ' ');

  const role = await getOrganizationRole(organizationId, req.user!.id);
  if (!role || !['owner', 'practitioner'].includes(role)) {
    res.status(403).json({ error: 'Clinical patient access required' });
    return;
  }

  if (
    workspaceId &&
    !(await isActiveOrganizationWorkspace(organizationId, workspaceId))
  ) {
    res.status(400).json({ error: 'Invalid office filter' });
    return;
  }

  const accessibleClientIds = await listAccessibleClinicalClientIds(
    organizationId,
    req.user!.id,
  );
  if (accessibleClientIds === null) {
    res.status(403).json({ error: 'Clinical patient access required' });
    return;
  }
  if (role === 'practitioner' && !accessibleClientIds.length) {
    res.json([]);
    return;
  }

  let query = supabaseAdmin
    .from('clients')
    .select(`
      id,
      organization_id,
      workspace_id,
      user_id,
      assigned_practitioner_id,
      email,
      full_name,
      phone,
      health_goal,
      diet_preference,
      height_cm,
      weight_kg,
      medical_notes,
      status,
      created_at
    `)
    .eq('organization_id', organizationId)
    .order('full_name');

  if (workspaceId) query = query.eq('workspace_id', workspaceId);
  if (role === 'practitioner') query = query.in('id', accessibleClientIds);
  if (search) {
    query = query.or(`full_name.ilike.%${search}%,email.ilike.%${search}%`);
  }

  const { data, error } = await query;
  if (error) {
    console.error('Client list failed:', error);
    res.status(500).json({ error: 'Unable to load clients' });
    return;
  }

  try {
    res.json(await enrichClients(data ?? []));
  } catch (relationError) {
    console.error('Client relationship loading failed:', relationError);
    res.status(500).json({ error: 'Unable to load client details' });
  }
});

router.get(
  ['/clients/:clientId', '/organizations/:organizationId/clients/:clientId'],
  requireAuth,
  async (req, res) => {
  const { data: client, error } = await supabaseAdmin
    .from('clients')
    .select(`
      id,
      organization_id,
      workspace_id,
      user_id,
      assigned_practitioner_id,
      email,
      full_name,
      phone,
      health_goal,
      diet_preference,
      height_cm,
      weight_kg,
      medical_notes,
      status,
      created_at
    `)
    .eq('id', req.params.clientId)
    .single();

  if (error) {
    console.error('Client detail failed:', error);
    res.status(error.code === 'PGRST116' ? 404 : 500).json({
      error:
        error.code === 'PGRST116'
          ? 'Client not found'
          : 'Unable to load client details',
    });
    return;
  }

  if (!client) {
    res.status(404).json({ error: 'Client not found' });
    return;
  }

  if (
    req.params.organizationId &&
    req.params.organizationId !== client.organization_id
  ) {
    res.status(404).json({ error: 'Client not found' });
    return;
  }

  const allowed = await canAccessClinicalClient(
    req.user!.id,
    client.organization_id,
    client.id,
  );
  if (!allowed) {
    res.status(404).json({ error: 'Client not found' });
    return;
  }
  void recordAudit({
    organizationId: client.organization_id,
    actorUserId: req.user!.id,
    action: 'patient_record_viewed',
    targetType: 'client',
    targetId: client.id,
  });
  try {
    const [enrichedClient] = await enrichClients([client]);
    res.json(enrichedClient);
  } catch (relationError) {
    console.error('Client relationship loading failed:', relationError);
    res.status(500).json({ error: 'Unable to load client details' });
  }
});

router.patch(
  ['/clients/:clientId', '/organizations/:organizationId/clients/:clientId'],
  requireAuth,
  async (req, res) => {
  const { data: client, error: clientError } = await supabaseAdmin
    .from('clients')
    .select(
      'id, organization_id, workspace_id, user_id, assigned_practitioner_id',
    )
    .eq('id', req.params.clientId)
    .single();

  if (clientError || !client) {
    res.status(404).json({ error: 'Client not found' });
    return;
  }

  if (
    req.params.organizationId &&
    req.params.organizationId !== client.organization_id
  ) {
    res.status(404).json({ error: 'Client not found' });
    return;
  }

  const allowed = await canAccessClinicalClient(
    req.user!.id,
    client.organization_id,
    client.id,
  );
  if (!allowed) {
    res.status(404).json({ error: 'Client not found' });
    return;
  }
  const role = await getOrganizationRole(client.organization_id, req.user!.id);
  if (!role || !hasTenantPermission(role, 'patients:update')) {
    res.status(403).json({ error: 'Patient update access required' });
    return;
  }

  const commonFields = [
    'full_name',
    'phone',
    'health_goal',
    'diet_preference',
    'height_cm',
    'weight_kg',
  ] as const;
  const updates: Record<string, unknown> = {};
  let destinationWorkspaceId = client.workspace_id;

  if ('workspace_id' in req.body) {
    if (role !== 'owner') {
      res.status(403).json({ error: 'Organization owner access required' });
      return;
    }

    destinationWorkspaceId = getText(req.body.workspace_id);
    if (
      !(await isActiveOrganizationWorkspace(
        client.organization_id,
        destinationWorkspaceId,
      ))
    ) {
      res.status(400).json({ error: 'Invalid destination office' });
      return;
    }
    updates.workspace_id = destinationWorkspaceId;
  }

  for (const field of commonFields) {
    if (field in req.body) {
      const value = req.body[field];
      updates[field] =
        value === '' || value === null
          ? null
          : typeof value === 'string'
            ? value.trim()
            : value;
    }
  }

  if (hasTenantPermission(role, 'patients:update')) {
    if ('medical_notes' in req.body) {
      updates.medical_notes = getText(req.body.medical_notes) || null;
    }
    if (['invited', 'active', 'inactive'].includes(req.body.status)) {
      updates.status = req.body.status;
    }
    if ('assigned_practitioner_id' in req.body) {
      res.status(400).json({
        error: 'Use the care-team endpoint to change the primary practitioner',
      });
      return;
    }
  }

  if (!Object.keys(updates).length) {
    res.status(400).json({ error: 'No valid client fields provided' });
    return;
  }

  const { data, error } = await supabaseAdmin
    .from('clients')
    .update(updates)
    .eq('id', client.id)
    .select()
    .single();

  if (error) {
    res.status(400).json({ error: 'Unable to update client' });
    return;
  }

  res.json(data);
});

router.get(
  '/organizations/:organizationId/clients/:clientId/care-team',
  requireAuth,
  async (req, res) => {
    const { organizationId, clientId } = req.params;
    const allowed = await canAccessClinicalClient(
      req.user!.id,
      organizationId,
      clientId,
    );
    if (!allowed) {
      res.status(404).json({ error: 'Client not found' });
      return;
    }

    const { data: assignments, error } = await supabaseAdmin
      .from('client_practitioner_assignments')
      .select(
        'id, organization_id, client_id, practitioner_user_id, assignment_type, assigned_by, starts_at, ends_at, revoked_at, created_at',
      )
      .eq('organization_id', organizationId)
      .eq('client_id', clientId)
      .is('revoked_at', null)
      .order('assignment_type')
      .order('created_at');

    if (error) {
      res.status(500).json({ error: 'Unable to load care team' });
      return;
    }

    const practitionerIds = [
      ...new Set((assignments ?? []).map((item) => item.practitioner_user_id)),
    ];
    const profileResult = practitionerIds.length
      ? await supabaseAdmin
          .from('profiles')
          .select('id, full_name, practitioner_type')
          .in('id', practitionerIds)
      : { data: [], error: null };

    if (profileResult.error) {
      res.status(500).json({ error: 'Unable to load care team profiles' });
      return;
    }

    const profiles = new Map(
      (profileResult.data ?? []).map((profile) => [profile.id, profile]),
    );
    res.json(
      (assignments ?? []).map((assignment) => ({
        ...assignment,
        practitioner: profiles.get(assignment.practitioner_user_id) ?? null,
      })),
    );
  },
);

router.get(
  '/organizations/:organizationId/clients/:clientId/plans',
  requireAuth,
  async (req, res) => {
    const { organizationId, clientId } = req.params;
    if (!(await canAccessClinicalClient(req.user!.id, organizationId, clientId))) {
      res.status(404).json({ error: 'Client not found' });
      return;
    }
    try {
      res.json(await listPlansForContext({
        userId: req.user!.id,
        organizationId,
        clientId,
      }));
    } catch (error) {
      res.status(403).json({
        error: error instanceof Error ? error.message : 'Unable to load plans',
      });
    }
  },
);

router.get(
  '/organizations/:organizationId/clients/:clientId/reports',
  requireAuth,
  async (req, res) => {
    const { organizationId, clientId } = req.params;
    if (!(await canAccessClinicalClient(req.user!.id, organizationId, clientId))) {
      res.status(404).json({ error: 'Client not found' });
      return;
    }
    const { data, error } = await supabaseAdmin
      .from('blood_reports')
      .select('id, original_filename, mime_type, created_at, released_to_patient_at')
      .eq('organization_id', organizationId)
      .eq('client_id', clientId)
      .order('created_at', { ascending: false });
    if (error) {
      res.status(500).json({ error: 'Unable to load reports' });
      return;
    }
    res.json(data ?? []);
  },
);

router.get(
  '/organizations/:organizationId/clients/:clientId/reports/:reportId',
  requireAuth,
  async (req, res) => {
    const { organizationId, clientId, reportId } = req.params;
    if (!(await canAccessClinicalClient(req.user!.id, organizationId, clientId))) {
      res.status(404).json({ error: 'Report not found' });
      return;
    }
    const { data: report, error } = await supabaseAdmin
      .from('blood_reports')
      .select('id, storage_bucket, storage_path, original_filename, mime_type, created_at')
      .eq('id', reportId)
      .eq('organization_id', organizationId)
      .eq('client_id', clientId)
      .maybeSingle();
    if (error || !report) {
      res.status(404).json({ error: 'Report not found' });
      return;
    }
    const signed = await supabaseAdmin.storage.from(report.storage_bucket).createSignedUrl(report.storage_path, 600);
    if (signed.error) {
      res.status(500).json({ error: 'Unable to open report' });
      return;
    }
    void recordAudit({ organizationId, actorUserId: req.user!.id, action: 'patient_report_viewed', targetType: 'blood_report', targetId: report.id });
    res.json({ id: report.id, filename: report.original_filename, mimeType: report.mime_type, createdAt: report.created_at, signedUrl: signed.data.signedUrl, expiresInSeconds: 600 });
  },
);

router.post(
  '/organizations/:organizationId/clients/:clientId/reports/:reportId/release',
  requireAuth,
  async (req, res) => {
    const { organizationId, clientId, reportId } = req.params;
    if (!(await canAccessClinicalClient(req.user!.id, organizationId, clientId))) {
      res.status(404).json({ error: 'Report not found' });
      return;
    }
    const { data, error } = await supabaseAdmin
      .from('blood_reports')
      .update({ released_to_patient_at: new Date().toISOString(), released_to_patient_by: req.user!.id })
      .eq('id', reportId)
      .eq('organization_id', organizationId)
      .eq('client_id', clientId)
      .select('id, released_to_patient_at')
      .maybeSingle();
    if (error || !data) {
      res.status(404).json({ error: 'Report not found' });
      return;
    }
    res.json(data);
  },
);

router.post(
  '/organizations/:organizationId/clients/:clientId/care-team',
  requireAuth,
  async (req, res) => {
    const { organizationId, clientId } = req.params;
    if (
      !(await canManageClientCareTeam(
        req.user!.id,
        organizationId,
        clientId,
      ))
    ) {
      res.status(403).json({ error: 'Care-team management access required' });
      return;
    }

    const practitionerUserId = getText(req.body.practitionerUserId);
    if (
      !practitionerUserId ||
      req.body.assignmentType !== 'covering' ||
      (await getOrganizationRole(organizationId, practitionerUserId)) !==
        'practitioner'
    ) {
      res.status(400).json({ error: 'An active covering practitioner is required' });
      return;
    }

    const startsAt = req.body.startsAt
      ? new Date(req.body.startsAt)
      : new Date();
    const endsAt = req.body.endsAt ? new Date(req.body.endsAt) : null;
    if (
      Number.isNaN(startsAt.getTime()) ||
      (endsAt &&
        (Number.isNaN(endsAt.getTime()) || endsAt <= startsAt))
    ) {
      res.status(400).json({ error: 'Coverage dates are invalid' });
      return;
    }

    const { data, error } = await supabaseAdmin
      .from('client_practitioner_assignments')
      .insert({
        organization_id: organizationId,
        client_id: clientId,
        practitioner_user_id: practitionerUserId,
        assignment_type: 'covering',
        assigned_by: req.user!.id,
        starts_at: startsAt.toISOString(),
        ends_at: endsAt?.toISOString() ?? null,
      })
      .select()
      .single();

    if (error) {
      res.status(400).json({
        error: 'Unable to add covering practitioner; they may already be assigned',
      });
      return;
    }

    await recordAudit({
      organizationId,
      actorUserId: req.user!.id,
      action: 'patient_access_granted',
      targetType: 'client_practitioner_assignment',
      targetId: data.id,
      metadata: {
        assignmentType: 'covering',
        practitionerUserId,
        startsAt: data.starts_at,
        endsAt: data.ends_at,
      },
    });
    res.status(201).json(data);
  },
);

router.delete(
  '/organizations/:organizationId/clients/:clientId/care-team/:assignmentId',
  requireAuth,
  async (req, res) => {
    const { organizationId, clientId, assignmentId } = req.params;
    if (
      !(await canManageClientCareTeam(
        req.user!.id,
        organizationId,
        clientId,
      ))
    ) {
      res.status(403).json({ error: 'Care-team management access required' });
      return;
    }

    const { data: assignment, error: lookupError } = await supabaseAdmin
      .from('client_practitioner_assignments')
      .select('id, assignment_type, practitioner_user_id')
      .eq('id', assignmentId)
      .eq('organization_id', organizationId)
      .eq('client_id', clientId)
      .is('revoked_at', null)
      .maybeSingle();

    if (lookupError || !assignment) {
      res.status(404).json({ error: 'Care-team assignment not found' });
      return;
    }
    if (assignment.assignment_type === 'primary') {
      res.status(400).json({
        error: 'Use primary-practitioner transfer instead of removing the primary',
      });
      return;
    }

    const { error } = await supabaseAdmin
      .from('client_practitioner_assignments')
      .update({ revoked_at: new Date().toISOString() })
      .eq('id', assignmentId);
    if (error) {
      res.status(400).json({ error: 'Unable to end coverage' });
      return;
    }

    await recordAudit({
      organizationId,
      actorUserId: req.user!.id,
      action: 'patient_access_revoked',
      targetType: 'client_practitioner_assignment',
      targetId: assignmentId,
      metadata: { practitionerUserId: assignment.practitioner_user_id },
    });
    res.status(204).send();
  },
);

router.post(
  '/organizations/:organizationId/clients/:clientId/primary-practitioner',
  requireAuth,
  async (req, res) => {
    const { organizationId, clientId } = req.params;
    const role = await getOrganizationRole(organizationId, req.user!.id);
    if (role !== 'owner') {
      res.status(403).json({ error: 'Organization owner access required' });
      return;
    }

    const practitionerUserId = getText(req.body.practitionerUserId);
    if (
      !practitionerUserId ||
      (await getOrganizationRole(organizationId, practitionerUserId)) !==
        'practitioner'
    ) {
      res.status(400).json({ error: 'An active practitioner is required' });
      return;
    }

    const { data, error } = await supabaseAdmin.rpc(
      'set_client_primary_practitioner',
      {
        target_organization_id: organizationId,
        target_client_id: clientId,
        target_practitioner_user_id: practitionerUserId,
        actor_user_id: req.user!.id,
      },
    );
    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    await recordAudit({
      organizationId,
      actorUserId: req.user!.id,
      action: 'primary_practitioner_changed',
      targetType: 'client',
      targetId: clientId,
      metadata: { practitionerUserId },
    });
    res.json(data);
  },
);

router.get(
  '/organizations/:organizationId/practitioners',
  requireAuth,
  async (req, res) => {
    const role = await getOrganizationRole(
      req.params.organizationId,
      req.user!.id,
    );
    if (!role || !['owner', 'practitioner'].includes(role)) {
      res.status(403).json({ error: 'Organization staff access required' });
      return;
    }

    const { data, error } = await supabaseAdmin
      .from('organization_memberships')
      .select('user_id, profiles (id, full_name)')
      .eq('organization_id', req.params.organizationId)
      .eq('role', 'practitioner')
      .eq('status', 'active')
      .order('created_at');

    if (error) {
      res.status(500).json({ error: 'Unable to load practitioners' });
      return;
    }
    res.json(data ?? []);
  },
);

router.get(
  '/organizations/:organizationId/members',
  requireAuth,
  async (req, res) => {
    const role = await getOrganizationRole(
      req.params.organizationId,
      req.user!.id,
    );
    if (!role || !hasTenantPermission(role, 'members:manage')) {
      res.status(403).json({ error: 'Member management access required' });
      return;
    }

    const { data, error } = await supabaseAdmin
      .from('organization_memberships')
      .select(
        'id, organization_id, user_id, role, status, joined_at, created_at, profiles (id, full_name)',
      )
      .eq('organization_id', req.params.organizationId)
      .neq('role', 'client')
      .order('created_at');

    if (error) {
      res.status(500).json({ error: 'Unable to load members' });
      return;
    }

    res.json(
      (data ?? []).map((membership) => ({
        ...membership,
        role: normalizeOrganizationRole(membership.role as OrganizationRole),
      })),
    );
  },
);

router.get(
  '/organizations/:organizationId/member-invitations',
  requireAuth,
  async (req, res) => {
    const role = await getOrganizationRole(
      req.params.organizationId,
      req.user!.id,
    );
    if (!role || !hasTenantPermission(role, 'members:invite')) {
      res.status(403).json({ error: 'Member invitation access required' });
      return;
    }

    const { data, error } = await supabaseAdmin
      .from('organization_invitations')
      .select(
        'id, organization_id, email, role, expires_at, accepted_at, revoked_at, created_at',
      )
      .eq('organization_id', req.params.organizationId)
      .order('created_at', { ascending: false });

    if (error) {
      res.status(500).json({ error: 'Unable to load member invitations' });
      return;
    }

    res.json(
      (data ?? []).map((invitation) => ({
        ...invitation,
        status: invitationStatus(invitation),
      })),
    );
  },
);

router.post(
  '/organizations/:organizationId/member-invitations',
  requireAuth,
  async (req, res) => {
    const actorRole = await getOrganizationRole(
      req.params.organizationId,
      req.user!.id,
    );
    if (!actorRole || !hasTenantPermission(actorRole, 'members:invite')) {
      res.status(403).json({ error: 'Member invitation access required' });
      return;
    }

    const email = getText(req.body.email).toLowerCase();
    const role = getText(req.body.role) as OrganizationRole;

    if (!email || !email.includes('@')) {
      res.status(400).json({ error: 'A valid email is required' });
      return;
    }
    if (!INVITABLE_ORGANIZATION_ROLES.has(role)) {
      res.status(400).json({ error: 'Invalid organization role' });
      return;
    }

    const { data: duplicateInvitation } = await supabaseAdmin
      .from('organization_invitations')
      .select('id')
      .eq('organization_id', req.params.organizationId)
      .ilike('email', email)
      .is('accepted_at', null)
      .is('revoked_at', null)
      .gt('expires_at', new Date().toISOString())
      .maybeSingle();

    if (duplicateInvitation) {
      res.status(409).json({ error: 'An active invitation already exists' });
      return;
    }

    const token = randomBytes(32).toString('base64url');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const { data, error } = await supabaseAdmin
      .from('organization_invitations')
      .insert({
        organization_id: req.params.organizationId,
        email,
        role,
        token_hash: hashInvitationToken(token),
        invited_by: req.user!.id,
        expires_at: expiresAt.toISOString(),
      })
      .select('id, email, role, expires_at, created_at')
      .single();

    if (error) {
      res.status(500).json({ error: 'Unable to create member invitation' });
      return;
    }

    const acceptancePath = `/team-invite/${token}`;
    res.status(201).json({
      ...data,
      status: 'pending',
      token,
      acceptancePath,
      acceptanceUrl: buildInvitationUrl(acceptancePath),
    });
  },
);

router.get('/member-invitations/:token', async (req, res) => {
  const { data, error } = await supabaseAdmin
    .from('organization_invitations')
    .select(
      'id, email, role, organization_id, expires_at, accepted_at, revoked_at',
    )
    .eq('token_hash', hashInvitationToken(req.params.token))
    .maybeSingle();

  if (error) {
    res.status(500).json({ error: 'Unable to load member invitation' });
    return;
  }
  if (!data) {
    res.status(404).json({ error: 'Invitation not found' });
    return;
  }

  const { data: organization, error: organizationError } = await supabaseAdmin
    .from('organizations')
    .select('id, name')
    .eq('id', data.organization_id)
    .maybeSingle();

  if (organizationError) {
    res.status(500).json({ error: 'Unable to load invitation details' });
    return;
  }

  res.json({
    emailHint: maskEmail(data.email),
    role: normalizeOrganizationRole(data.role),
    expiresAt: data.expires_at,
    organization: organization ? { name: organization.name } : null,
    status: invitationStatus(data),
  });
});

router.post('/member-invitations/:token/accept', requireAuth, async (req, res) => {
  if (!req.user!.email) {
    res.status(400).json({ error: 'Your account does not have an email' });
    return;
  }

  const { data, error } = await supabaseAdmin.rpc(
    'accept_organization_invitation',
    {
      target_token_hash: hashInvitationToken(req.params.token),
      target_user_id: req.user!.id,
      target_email: req.user!.email,
    },
  );

  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }

  res.json(data);
});

router.get(
  ['/invitations', '/organizations/:organizationId/invitations'],
  requireAuth,
  async (req, res) => {
  const organizationId = getText(req.params.organizationId) || getText(req.query.organizationId);
  const workspaceId = getText(req.query.workspaceId);
  const role = await getOrganizationRole(organizationId, req.user!.id);

  if (role !== 'owner' && role !== 'practitioner') {
    res.status(403).json({ error: 'Clinical access required' });
    return;
  }

  const accessibleWorkspaceIds = await getAccessibleWorkspaceIds(
    organizationId,
    req.user!.id,
    role,
  );
  if (workspaceId && !accessibleWorkspaceIds.includes(workspaceId)) {
    res.status(403).json({ error: 'Office access required' });
    return;
  }
  if (!accessibleWorkspaceIds.length) {
    res.json([]);
    return;
  }

  let invitationQuery = supabaseAdmin
    .from('invitations')
    .select(`
      id,
      organization_id,
      workspace_id,
      email,
      full_name,
      expires_at,
      accepted_at,
      revoked_at,
      created_at,
      workspaces (id, name)
    `)
    .eq('organization_id', organizationId)
    .in('workspace_id', workspaceId ? [workspaceId] : accessibleWorkspaceIds)
    .order('created_at', { ascending: false });
  if (role === 'practitioner') {
    invitationQuery = invitationQuery.eq('invited_by', req.user!.id);
  }
  const { data, error } = await invitationQuery;

  if (error) {
    res.status(500).json({ error: 'Unable to load invitations' });
    return;
  }

  res.json(
    (data ?? []).map((invitation) => ({
      ...invitation,
      status: invitationStatus(invitation),
    })),
  );
});

router.post(
  ['/invitations', '/organizations/:organizationId/invitations'],
  requireAuth,
  async (req, res) => {
  const organizationId = getText(req.params.organizationId) || getText(req.body.organizationId);
  const workspaceId = getText(req.body.workspaceId);
  const email = getText(req.body.email).toLowerCase();
  const fullName = getText(req.body.fullName);
  const shouldSendEmail = req.body.sendEmail === true;

  if (!email || !email.includes('@')) {
    res.status(400).json({ error: 'A valid client email is required' });
    return;
  }
  if (fullName.length > 100) {
    res.status(400).json({ error: 'Client name is too long' });
    return;
  }

  const access = await canAccessWorkspace(
    organizationId,
    workspaceId,
    req.user!.id,
  );
  if (
    !access.allowed ||
    !access.role ||
    !['owner', 'practitioner'].includes(access.role)
  ) {
    res.status(403).json({ error: 'Office staff access required' });
    return;
  }

  const primaryPractitionerUserId = access.role === 'practitioner'
    ? req.user!.id
    : getText(req.body.primaryPractitionerUserId);
  if (
    !primaryPractitionerUserId ||
    (await getOrganizationRole(organizationId, primaryPractitionerUserId)) !==
      'practitioner'
  ) {
    res.status(400).json({
      error: 'Choose an active primary practitioner before inviting a patient',
    });
    return;
  }

  const { data: duplicate } = await supabaseAdmin
    .from('invitations')
    .select('id, expires_at, accepted_at, revoked_at')
    .eq('organization_id', organizationId)
    .eq('workspace_id', workspaceId)
    .ilike('email', email)
    .is('accepted_at', null)
    .is('revoked_at', null)
    .gt('expires_at', new Date().toISOString())
    .maybeSingle();

  if (duplicate) {
    res.status(409).json({ error: 'An active invitation already exists' });
    return;
  }

  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const { data, error } = await supabaseAdmin
    .from('invitations')
    .insert({
      organization_id: organizationId,
      workspace_id: workspaceId,
      email,
      full_name: fullName,
      token_hash: hashInvitationToken(token),
      invited_by: req.user!.id,
      primary_practitioner_user_id: primaryPractitionerUserId,
      expires_at: expiresAt.toISOString(),
    })
    .select('id, email, full_name, expires_at, created_at')
    .single();

  if (error) {
    console.error('Invitation creation failed:', error);
    res.status(500).json({ error: 'Unable to create invitation' });
    return;
  }

  const acceptancePath = `/invite/${token}`;
  const acceptanceUrl = buildInvitationUrl(acceptancePath);
  let emailSent = false;
  let emailError: string | undefined;

  if (shouldSendEmail) {
    if (!acceptanceUrl) {
      emailError = 'Invitation email is not configured';
    } else {
      const [organizationResult, workspaceResult] = await Promise.all([
        supabaseAdmin
          .from('organizations')
          .select('name')
          .eq('id', organizationId)
          .single(),
        supabaseAdmin
          .from('workspaces')
          .select('name')
          .eq('id', workspaceId)
          .eq('organization_id', organizationId)
          .single(),
      ]);

      const delivery = await sendInvitationEmail({
        recipientEmail: email,
        recipientName: fullName,
        organizationName: organizationResult.data?.name ?? 'Your care team',
        workspaceName: workspaceResult.data?.name ?? 'your office',
        acceptanceUrl,
        expiresAt,
      });
      emailSent = delivery.sent;
      emailError = delivery.error;
    }
  }

  res.status(201).json({
    ...data,
    status: 'pending',
    token,
    acceptancePath,
    acceptanceUrl,
    emailSent,
    emailError,
  });
});

router.get('/invitations/:token', async (req, res) => {
  const { data, error } = await supabaseAdmin
    .from('invitations')
    .select(
      'id, email, full_name, organization_id, workspace_id, expires_at, accepted_at, revoked_at',
    )
    .eq('token_hash', hashInvitationToken(req.params.token))
    .maybeSingle();

  if (error) {
    console.error('Invitation lookup failed:', error);
    res.status(500).json({ error: 'Unable to load invitation' });
    return;
  }

  if (!data) {
    res.status(404).json({ error: 'Invitation not found' });
    return;
  }

  const [organizationResult, workspaceResult] = await Promise.all([
    supabaseAdmin
      .from('organizations')
      .select('id, name')
      .eq('id', data.organization_id)
      .maybeSingle(),
    supabaseAdmin
      .from('workspaces')
      .select('id, name')
      .eq('id', data.workspace_id)
      .maybeSingle(),
  ]);

  if (organizationResult.error || workspaceResult.error) {
    console.error(
      'Invitation context lookup failed:',
      organizationResult.error ?? workspaceResult.error,
    );
    res.status(500).json({ error: 'Unable to load invitation details' });
    return;
  }

  res.json({
    emailHint: maskEmail(data.email),
    expiresAt: data.expires_at,
    organization: organizationResult.data
      ? { name: organizationResult.data.name }
      : null,
    office: workspaceResult.data ? { name: workspaceResult.data.name } : null,
    status: invitationStatus(data),
  });
});

router.post('/invitations/:token/accept', requireAuth, async (req, res) => {
  if (!req.user!.email) {
    res.status(400).json({ error: 'Your account does not have an email' });
    return;
  }

  const { data, error } = await supabaseAdmin.rpc(
    'accept_client_invitation',
    {
      target_token_hash: hashInvitationToken(req.params.token),
      target_user_id: req.user!.id,
      target_email: req.user!.email,
    },
  );

  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }

  res.json(data);
});

router.delete(
  [
    '/invitations/:invitationId',
    '/organizations/:organizationId/invitations/:invitationId',
  ],
  requireAuth,
  async (req, res) => {
  const { data: invitation, error } = await supabaseAdmin
    .from('invitations')
    .select('id, organization_id, workspace_id, invited_by, accepted_at, revoked_at')
    .eq('id', req.params.invitationId)
    .single();

  if (error || !invitation) {
    res.status(404).json({ error: 'Invitation not found' });
    return;
  }

  const access = await canAccessWorkspace(
    invitation.organization_id,
    invitation.workspace_id,
    req.user!.id,
  );
  if (
    !access.allowed ||
    !access.role ||
    !['owner', 'practitioner'].includes(access.role) ||
    (access.role === 'practitioner' && invitation.invited_by !== req.user!.id)
  ) {
    res.status(403).json({ error: 'Office staff access required' });
    return;
  }
  if (invitation.accepted_at || invitation.revoked_at) {
    res.status(409).json({ error: 'Invitation can no longer be revoked' });
    return;
  }

  const { error: updateError } = await supabaseAdmin
    .from('invitations')
    .update({ revoked_at: new Date().toISOString() })
    .eq('id', invitation.id);
  if (updateError) {
    res.status(500).json({ error: 'Unable to revoke invitation' });
    return;
  }

  res.status(204).send();
});

export default router;
