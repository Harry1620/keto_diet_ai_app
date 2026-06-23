import {
  CanonicalBloodMarkers,
  CanonicalDietType,
  CanonicalGoal,
  GeneratedKetoPlan,
  KetoCondition,
  KetoUserProfile,
  Weekday,
} from '../types/ketoPlanning';

export interface PlannerOwnership {
  userId: string;
  organizationId?: string | null;
  workspaceId?: string | null;
  clientId?: string | null;
}

export interface PersistKetoPlanInput {
  ownership: PlannerOwnership;
  reportHash: string;
  markers: CanonicalBloodMarkers;
  markerValidation: Record<string, unknown>;
  profile: KetoUserProfile;
  goal: CanonicalGoal;
  dietType: CanonicalDietType;
  nonVegDays: Weekday[];
  generatedPlan: GeneratedKetoPlan;
}

export interface PersistedKetoPlanIds {
  persisted: boolean;
  markerResultId: string | null;
  generatedPlanId: string | null;
  skippedReason?: string;
}

export interface StoredGeneratedPlan {
  id: string;
  marker_result_id: string | null;
  user_id: string;
  organization_id: string | null;
  workspace_id: string | null;
  client_id: string | null;
  profile: KetoUserProfile;
  goal: CanonicalGoal;
  diet_type: CanonicalDietType;
  non_veg_days: Weekday[];
  targets: GeneratedKetoPlan['targets'];
  conditions: KetoCondition[];
  plan: GeneratedKetoPlan['plan'];
  validation: GeneratedKetoPlan['validation'];
  created_at: string;
}

export interface PdfExportRecord {
  persisted: boolean;
  exportId: string | null;
  skippedReason?: string;
}

function hasSupabaseEnvironment(): boolean {
  return Boolean(
    process.env.SUPABASE_URL?.trim() &&
      process.env.SUPABASE_PUBLISHABLE_KEY?.trim() &&
      process.env.SUPABASE_SECRET_KEY?.trim(),
  );
}

function nullable(value: string | null | undefined): string | null {
  return value?.trim() || null;
}

export async function persistKetoPlanResult(
  input: PersistKetoPlanInput,
): Promise<PersistedKetoPlanIds> {
  if (!hasSupabaseEnvironment()) {
    return {
      persisted: false,
      markerResultId: null,
      generatedPlanId: null,
      skippedReason:
        'Supabase environment variables are missing; generated plan was not persisted.',
    };
  }

  const { supabaseAdmin } = await import('../config/supabase');
  const ownershipRow = {
    user_id: input.ownership.userId,
    organization_id: nullable(input.ownership.organizationId),
    workspace_id: nullable(input.ownership.workspaceId),
    client_id: nullable(input.ownership.clientId),
  };

  const { data: markerResult, error: markerError } = await supabaseAdmin
    .from('blood_marker_results')
    .insert({
      ...ownershipRow,
      report_hash: input.reportHash,
      markers: input.markers,
      conditions: input.generatedPlan.conditions,
      validation: input.markerValidation,
    })
    .select('id')
    .single();

  if (markerError) throw markerError;

  const { data: generatedPlan, error: planError } = await supabaseAdmin
    .from('generated_plans')
    .insert({
      ...ownershipRow,
      marker_result_id: markerResult.id,
      profile: input.profile,
      goal: input.goal,
      diet_type: input.dietType,
      non_veg_days: input.nonVegDays,
      targets: input.generatedPlan.targets,
      conditions: input.generatedPlan.conditions,
      plan: input.generatedPlan.plan,
      validation: input.generatedPlan.validation,
    })
    .select('id')
    .single();

  if (planError) throw planError;

  return {
    persisted: true,
    markerResultId: markerResult.id,
    generatedPlanId: generatedPlan.id,
  };
}

export async function fetchGeneratedKetoPlan(
  planId: string,
  userId: string,
): Promise<StoredGeneratedPlan | null> {
  if (!hasSupabaseEnvironment()) {
    return null;
  }

  const { supabaseAdmin } = await import('../config/supabase');
  const { data, error } = await supabaseAdmin
    .from('generated_plans')
    .select(
      `
      id,
      marker_result_id,
      user_id,
      organization_id,
      workspace_id,
      client_id,
      profile,
      goal,
      diet_type,
      non_veg_days,
      targets,
      conditions,
      plan,
      validation,
      created_at
    `,
    )
    .eq('id', planId)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  if (data.user_id !== userId) {
    const organizationId = nullable(data.organization_id);
    const workspaceId = nullable(data.workspace_id);
    if (!organizationId || !workspaceId) return null;

    const [
      organizationMembershipResult,
      workspaceMembershipResult,
      clientResult,
    ] = await Promise.all([
      supabaseAdmin
        .from('organization_memberships')
        .select('role')
        .eq('organization_id', organizationId)
        .eq('user_id', userId)
        .maybeSingle(),
      supabaseAdmin
        .from('workspace_memberships')
        .select('id')
        .eq('organization_id', organizationId)
        .eq('workspace_id', workspaceId)
        .eq('user_id', userId)
        .maybeSingle(),
      supabaseAdmin
        .from('clients')
        .select('id')
        .eq('organization_id', organizationId)
        .eq('workspace_id', workspaceId)
        .eq('user_id', userId)
        .maybeSingle(),
    ]);

    if (
      organizationMembershipResult.error ||
      workspaceMembershipResult.error ||
      clientResult.error
    ) {
      throw (
        organizationMembershipResult.error ??
        workspaceMembershipResult.error ??
        clientResult.error
      );
    }

    const organizationRole = organizationMembershipResult.data?.role;
    const isOrganizationAdmin =
      organizationRole === 'owner' || organizationRole === 'admin';
    const hasWorkspaceAccess = Boolean(workspaceMembershipResult.data);
    const isLinkedClient = Boolean(clientResult.data);

    if (!isOrganizationAdmin && !hasWorkspaceAccess && !isLinkedClient) {
      return null;
    }
  }

  return data as StoredGeneratedPlan;
}

export async function fetchMarkersForGeneratedPlan(
  markerResultId: string | null,
): Promise<CanonicalBloodMarkers | null> {
  if (!markerResultId || !hasSupabaseEnvironment()) {
    return null;
  }

  const { supabaseAdmin } = await import('../config/supabase');
  const { data, error } = await supabaseAdmin
    .from('blood_marker_results')
    .select('markers')
    .eq('id', markerResultId)
    .maybeSingle();

  if (error) throw error;
  return (data?.markers as CanonicalBloodMarkers | undefined) ?? null;
}

export async function recordPdfExport(input: {
  storedPlan: StoredGeneratedPlan;
  filename: string;
  metadata?: Record<string, unknown>;
}): Promise<PdfExportRecord> {
  if (!hasSupabaseEnvironment()) {
    return {
      persisted: false,
      exportId: null,
      skippedReason:
        'Supabase environment variables are missing; PDF export metadata was not persisted.',
    };
  }

  const { supabaseAdmin } = await import('../config/supabase');
  const { data, error } = await supabaseAdmin
    .from('pdf_exports')
    .insert({
      generated_plan_id: input.storedPlan.id,
      user_id: input.storedPlan.user_id,
      organization_id: nullable(input.storedPlan.organization_id),
      workspace_id: nullable(input.storedPlan.workspace_id),
      client_id: nullable(input.storedPlan.client_id),
      filename: input.filename,
      status: 'generated',
      metadata: input.metadata ?? {},
    })
    .select('id')
    .single();

  if (error) throw error;

  return {
    persisted: true,
    exportId: data.id,
  };
}
