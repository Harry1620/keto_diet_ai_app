import { createHash, randomUUID } from 'crypto';
import {
  CanonicalBloodMarkers,
  CanonicalDietType,
  CanonicalGoal,
  GeneratedKetoPlan,
  KetoCondition,
  KetoUserProfile,
  Weekday,
  PlanVariant,
  KetoRecipe,
} from '../types/ketoPlanning';
import type { AiDraftRecipe, AiPlanGenerationResult } from './dualPlanAiService';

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
  status: 'generating' | 'draft' | 'released' | 'superseded';
  version: number;
  parent_plan_id: string | null;
  generation_group_id: string;
  plan_variant: PlanVariant;
  generation_status: 'generating' | 'ready' | 'failed';
  generation_metadata: Record<string, unknown>;
  selected_for_release: boolean;
  recommendations: string;
  recommended_foods: string[];
  foods_to_avoid: string[];
  override_reason: string | null;
  released_at: string | null;
  released_by: string | null;
  created_at: string;
}

export interface PersistDualKetoPlanInput {
  ownership: PlannerOwnership;
  report: { buffer: Buffer; originalFilename: string; mimeType: string };
  reportHash: string;
  markers: CanonicalBloodMarkers;
  markerValidation: Record<string, unknown>;
  profile: KetoUserProfile;
  goal: CanonicalGoal;
  dietType: CanonicalDietType;
  nonVegDays: Weekday[];
  vaultPlan: GeneratedKetoPlan;
  coverageWarnings: string[];
  aiResult: AiPlanGenerationResult;
}

export interface PersistedDualPlanIds {
  generationGroupId: string;
  markerResultId: string;
  bloodReportId: string;
  vaultPlanId: string;
  aiPlanId: string | null;
  draftRecipeIds: string[];
}

export interface PdfExportRecord {
  persisted: boolean;
  exportId: string | null;
  storagePath?: string | null;
  signedUrl?: string | null;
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

function safeFilename(value: string): string {
  return value.replace(/[^a-zA-Z0-9_.-]+/g, '-').slice(0, 120) || 'report.pdf';
}

function recipeMarkdown(recipe: AiDraftRecipe, metadata?: {
  model?: string | null;
  planId?: string | null;
  generationGroupId?: string;
  promptVersion?: string;
  source?: string;
  generationJobId?: string | null;
}): string {
  const aiProvider =
    process.env.AI_PROVIDER?.trim().toLowerCase() === 'openrouter'
      ? 'openrouter'
      : 'anthropic';
  const yamlArray = (values: string[]) =>
    values.length
      ? `\n${values.map((value) => `  - ${JSON.stringify(value)}`).join('\n')}`
      : ' []';
  return [
    '---',
    'type: recipe',
    `title: ${JSON.stringify(recipe.title)}`,
    `meal_type: ${recipe.mealType}`,
    `diet:${yamlArray(recipe.diet)}`,
    `supports:${yamlArray(recipe.supports)}`,
    `conditions:${yamlArray(recipe.conditions)}`,
    `foods:${yamlArray(recipe.foods ?? [])}`,
    `protein: ${recipe.protein}`,
    `fat: ${recipe.fat}`,
    `net_carbs: ${recipe.netCarbs}`,
    `calories: ${recipe.calories}`,
    `vegetarian: ${recipe.vegetarian}`,
    `vegan: ${recipe.vegan}`,
    `non_veg: ${recipe.nonVeg}`,
    `contains_dairy: ${recipe.containsDairy}`,
    `contains_eggs: ${recipe.containsEggs}`,
    `contains_meat: ${recipe.containsMeat}`,
    `contains_seafood: ${recipe.containsSeafood}`,
    `keto_safe: ${recipe.ketoSafe}`,
    'review_status: draft',
    'origin: ai_generated',
    `ai_provider: ${aiProvider}`,
    `ai_model: ${JSON.stringify(metadata?.model ?? 'unknown')}`,
    `prompt_version: ${metadata?.promptVersion ?? 'dual-plan-v1'}`,
    `generation_source: ${metadata?.source ?? 'dual_plan'}`,
    `generation_job_id: ${metadata?.generationJobId ?? ''}`,
    `generation_group_id: ${metadata?.generationGroupId ?? ''}`,
    `plan_id: ${metadata?.planId ?? ''}`,
    `confidence: ${recipe.confidence}`,
    '---',
    '',
    `# ${recipe.title}`,
    '',
    recipe.rationale,
    '',
    '## Ingredients',
    ...(recipe.ingredients ?? []).map((item) => `- ${item.quantity} ${item.item}`),
    '',
    '## Instructions',
    ...(recipe.instructions ?? []).map((step, index) => `${index + 1}. ${step}`),
  ].join('\n');
}

async function persistAiDraftRecipe(input: {
  recipe: AiDraftRecipe;
  organizationId: string;
  userId: string;
  generationGroupId: string;
  planId?: string | null;
  model?: string | null;
  promptVersion?: string;
  source?: string;
  generationJobId?: string | null;
}): Promise<void> {
  const { supabaseAdmin } = await import('../config/supabase');
  const markdown = recipeMarkdown(input.recipe, input);
  const contentHash = createHash('sha256').update(markdown).digest('hex');
  const storagePath = `${input.organizationId}/${input.recipe.sourcePath}`;
  const { error: uploadError } = await supabaseAdmin.storage
    .from('organization-vaults')
    .upload(storagePath, Buffer.from(markdown), {
      contentType: 'text/markdown; charset=utf-8',
      upsert: true,
    });
  if (uploadError) throw uploadError;

  const { data: note, error: noteError } = await supabaseAdmin
    .from('knowledge_notes')
    .insert({
      organization_id: input.organizationId,
      source_path: input.recipe.sourcePath,
      content_hash: contentHash,
      note_type: 'recipe',
      title: input.recipe.title,
      frontmatter: {
        type: 'recipe', origin: 'ai_generated',
        meal_type: input.recipe.mealType,
        supports: input.recipe.supports,
        conditions: input.recipe.conditions,
      },
      body: markdown,
      publication_status: 'draft',
      extraction_confidence: input.recipe.confidence,
      provenance: {
        provider:
          process.env.AI_PROVIDER?.trim().toLowerCase() === 'openrouter'
            ? 'openrouter'
            : 'anthropic',
        model: input.model,
        prompt_version: input.promptVersion ?? 'dual-plan-v1',
        source: input.source ?? 'dual_plan',
        generation_job_id: input.generationJobId ?? null,
        generation_group_id: input.generationGroupId,
        plan_id: input.planId,
      },
    })
    .select('id')
    .single();
  if (noteError) throw noteError;

  const recipe: KetoRecipe = input.recipe;
  const { error: recipeError } = await supabaseAdmin.from('recipes').insert({
    id: recipe.id,
    organization_id: input.organizationId,
    knowledge_note_id: note.id,
    title: recipe.title,
    meal_type: recipe.mealType,
    diet: recipe.diet,
    supports: recipe.supports,
    conditions: recipe.conditions,
    protein: recipe.protein,
    fat: recipe.fat,
    net_carbs: recipe.netCarbs,
    calories: recipe.calories,
    fiber: recipe.fiber,
    vegetarian: recipe.vegetarian,
    vegan: recipe.vegan,
    non_veg: recipe.nonVeg,
    contains_dairy: recipe.containsDairy,
    contains_eggs: recipe.containsEggs,
    contains_meat: recipe.containsMeat,
    contains_seafood: recipe.containsSeafood,
    keto_safe: recipe.ketoSafe,
    servings: 1,
    source_path: recipe.sourcePath,
    content_hash: contentHash,
    publication_status: 'draft',
    extraction_confidence: input.recipe.confidence,
    foods: recipe.foods ?? [],
    ingredients: recipe.ingredients ?? [],
    instructions: recipe.instructions ?? [],
    portion_text: recipe.portionText,
    provenance: {
      provider:
        process.env.AI_PROVIDER?.trim().toLowerCase() === 'openrouter'
          ? 'openrouter'
          : 'anthropic',
      model: input.model,
      prompt_version: input.promptVersion ?? 'dual-plan-v1',
      source: input.source ?? 'dual_plan',
      generation_job_id: input.generationJobId ?? null,
      rationale: input.recipe.rationale,
      plan_id: input.planId,
      generation_group_id: input.generationGroupId,
    },
    origin: 'ai_generated',
    generation_group_id: input.generationGroupId,
    created_by: input.userId,
  });
  if (recipeError) throw recipeError;

  const { error: vaultError } = await supabaseAdmin
    .from('organization_vault_files')
    .insert({
      organization_id: input.organizationId,
      knowledge_note_id: note.id,
      storage_path: storagePath,
      category: 'Draft Recipes',
      title: recipe.title,
      content_hash: contentHash,
      publication_status: 'draft',
      created_by: input.userId,
      updated_by: input.userId,
    });
  if (vaultError) throw vaultError;
}

export async function persistAiDraftRecipes(input: {
  recipes: AiDraftRecipe[];
  organizationId: string;
  userId: string;
  generationGroupId: string;
  planId?: string | null;
  model?: string | null;
  promptVersion?: string;
  source?: string;
  generationJobId?: string | null;
}): Promise<void> {
  for (const recipe of input.recipes) {
    await persistAiDraftRecipe({
      recipe,
      organizationId: input.organizationId,
      userId: input.userId,
      generationGroupId: input.generationGroupId,
      planId: input.planId,
      model: input.model,
      promptVersion: input.promptVersion,
      source: input.source,
      generationJobId: input.generationJobId,
    });
  }
}

export async function persistDualKetoPlanResult(
  input: PersistDualKetoPlanInput,
): Promise<PersistedDualPlanIds> {
  if (!hasSupabaseEnvironment()) {
    throw new Error('Supabase is required for dual plan persistence.');
  }
  const { supabaseAdmin } = await import('../config/supabase');
  const generationGroupId = randomUUID();
  const reportId = randomUUID();
  const vaultPlanId = randomUUID();
  const aiPlanId = randomUUID();
  const organizationId = nullable(input.ownership.organizationId);
  const scope = organizationId ?? input.ownership.userId;
  const reportPath = `${scope}/${input.ownership.clientId ?? input.ownership.userId}/${reportId}-${safeFilename(input.report.originalFilename)}`;
  const { error: reportUploadError } = await supabaseAdmin.storage
    .from('blood-reports')
    .upload(reportPath, input.report.buffer, {
      contentType: input.report.mimeType || 'application/pdf',
      upsert: false,
    });
  if (reportUploadError) throw reportUploadError;

  const ownershipRow = {
    user_id: input.ownership.userId,
    organization_id: organizationId,
    workspace_id: nullable(input.ownership.workspaceId),
    client_id: nullable(input.ownership.clientId),
  };
  const { error: reportError } = await supabaseAdmin.from('blood_reports').insert({
    id: reportId,
    organization_id: organizationId,
    workspace_id: ownershipRow.workspace_id,
    client_id: ownershipRow.client_id,
    uploaded_by: input.ownership.userId,
    storage_path: reportPath,
    original_filename: input.report.originalFilename,
    mime_type: input.report.mimeType || 'application/pdf',
    byte_size: input.report.buffer.byteLength,
    report_hash: input.reportHash,
    extraction_status: 'completed',
    extraction_validation: input.markerValidation,
  });
  if (reportError) throw reportError;

  const { data: marker, error: markerError } = await supabaseAdmin
    .from('blood_marker_results')
    .insert({
      ...ownershipRow,
      blood_report_id: reportId,
      report_hash: input.reportHash,
      markers: input.markers,
      conditions: input.vaultPlan.conditions,
      validation: input.markerValidation,
    })
    .select('id')
    .single();
  if (markerError) throw markerError;

  if (organizationId) {
    await persistAiDraftRecipes({
      recipes: input.aiResult.draftRecipes,
      organizationId,
      userId: input.ownership.userId,
      generationGroupId,
      planId: aiPlanId,
      model: input.aiResult.metadata.model,
    });
  }

  const sharedPlanRow = {
    ...ownershipRow,
    marker_result_id: marker.id,
    profile: input.profile,
    goal: input.goal,
    diet_type: input.dietType,
    non_veg_days: input.nonVegDays,
    generation_group_id: generationGroupId,
    status: 'draft',
    generation_status: 'ready',
    updated_by: input.ownership.userId,
  };
  const { data: vaultPlan, error: vaultError } = await supabaseAdmin
    .from('generated_plans')
    .insert({
      id: vaultPlanId,
      ...sharedPlanRow,
      plan_variant: 'vault',
      targets: input.vaultPlan.targets,
      conditions: input.vaultPlan.conditions,
      plan: input.vaultPlan.plan,
      validation: input.vaultPlan.validation,
      generation_metadata: { coverage_warnings: input.coverageWarnings },
    })
    .select('id')
    .single();
  if (vaultError) throw vaultError;

  const aiGenerated = input.aiResult.plan;
  const { data: aiPlan, error: aiError } = await supabaseAdmin
    .from('generated_plans')
    .insert({
      id: aiPlanId,
      ...sharedPlanRow,
      plan_variant: 'ai',
      generation_status: input.aiResult.status,
      targets: aiGenerated?.targets ?? input.vaultPlan.targets,
      conditions: aiGenerated?.conditions ?? input.vaultPlan.conditions,
      plan: aiGenerated?.plan ?? [],
      validation: aiGenerated?.validation ?? {
        keto_compliant: false,
        daily_net_carbs_range_g: input.vaultPlan.targets.netCarbsRange,
        errors: [input.aiResult.error ?? 'Claude generation failed.'],
        warnings: [],
      },
      recommendations: input.aiResult.guidance.recommendations,
      recommended_foods: input.aiResult.guidance.recommendedFoods,
      foods_to_avoid: input.aiResult.guidance.foodsToAvoid,
      generation_metadata: {
        ...input.aiResult.metadata,
        rationale: input.aiResult.guidance.rationale,
        draft_recipe_ids: input.aiResult.draftRecipes.map((recipe) => recipe.id),
        ...(input.aiResult.error ? { error: input.aiResult.error } : {}),
      },
    })
    .select('id')
    .single();
  if (aiError) throw aiError;
  if (aiPlan.id !== aiPlanId) throw new Error('AI plan persistence failed.');

  await supabaseAdmin.from('plan_events').insert([
    {
      generated_plan_id: vaultPlan.id,
      organization_id: organizationId,
      client_id: ownershipRow.client_id,
      actor_user_id: input.ownership.userId,
      event_type: 'generated',
      details: { generation_group_id: generationGroupId, plan_variant: 'vault' },
    },
    {
      generated_plan_id: aiPlanId,
      organization_id: organizationId,
      client_id: ownershipRow.client_id,
      actor_user_id: input.ownership.userId,
      event_type: 'generated',
      details: {
        generation_group_id: generationGroupId,
        plan_variant: 'ai',
        generation_status: input.aiResult.status,
        ...(input.aiResult.error ? { error: input.aiResult.error } : {}),
      },
    },
  ]);
  return {
    generationGroupId,
    markerResultId: marker.id,
    bloodReportId: reportId,
    vaultPlanId: vaultPlan.id,
    aiPlanId,
    draftRecipeIds: input.aiResult.draftRecipes.map((recipe) => recipe.id),
  };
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
      status: 'draft',
      updated_by: input.ownership.userId,
    })
    .select('id')
    .single();

  if (planError) throw planError;

  await supabaseAdmin.from('plan_events').insert({
    generated_plan_id: generatedPlan.id,
    organization_id: ownershipRow.organization_id,
    client_id: ownershipRow.client_id,
    actor_user_id: input.ownership.userId,
    event_type: 'generated',
    details: { validation: input.generatedPlan.validation },
  });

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
      status,
      version,
      parent_plan_id,
      generation_group_id,
      plan_variant,
      generation_status,
      generation_metadata,
      selected_for_release,
      recommendations,
      recommended_foods,
      foods_to_avoid,
      override_reason,
      released_at,
      released_by,
      created_at
    `,
    )
    .eq('id', planId)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  const organizationId = nullable(data.organization_id);
  const workspaceId = nullable(data.workspace_id);
  if (organizationId && workspaceId) {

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
    const isLinkedClient =
      Boolean(clientResult.data) &&
      data.status === 'released' &&
      data.selected_for_release === true;

    if (!isOrganizationAdmin && !hasWorkspaceAccess && !isLinkedClient) {
      return null;
    }
  } else if (data.user_id !== userId) {
    return null;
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
  pdfBuffer: Buffer;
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
      status: 'pending',
      metadata: input.metadata ?? {},
    })
    .select('id')
    .single();

  if (error) throw error;

  const scope = input.storedPlan.organization_id ?? input.storedPlan.user_id;
  const storagePath = `${scope}/${input.storedPlan.id}/${data.id}.pdf`;
  const { error: uploadError } = await supabaseAdmin.storage
    .from('plan-exports')
    .upload(storagePath, input.pdfBuffer, {
      contentType: 'application/pdf',
      upsert: false,
    });
  if (uploadError) {
    await supabaseAdmin
      .from('pdf_exports')
      .update({ status: 'failed', metadata: { error: uploadError.message } })
      .eq('id', data.id);
    throw uploadError;
  }

  const { error: updateError } = await supabaseAdmin
    .from('pdf_exports')
    .update({
      status: 'generated',
      storage_path: storagePath,
      metadata: input.metadata ?? {},
    })
    .eq('id', data.id);
  if (updateError) throw updateError;

  const { data: signedData, error: signedError } = await supabaseAdmin.storage
    .from('plan-exports')
    .createSignedUrl(storagePath, 60 * 15);
  if (signedError) throw signedError;

  return {
    persisted: true,
    exportId: data.id,
    storagePath,
    signedUrl: signedData.signedUrl,
  };
}

export async function fetchPdfExport(input: {
  planId: string;
  exportId: string;
  userId: string;
}): Promise<{ buffer: Buffer; filename: string } | null> {
  const plan = await fetchGeneratedKetoPlan(input.planId, input.userId);
  if (!plan) return null;
  const { supabaseAdmin } = await import('../config/supabase');

  const { data, error } = await supabaseAdmin
    .from('pdf_exports')
    .select('filename, storage_bucket, storage_path, status')
    .eq('id', input.exportId)
    .eq('generated_plan_id', input.planId)
    .maybeSingle();
  if (error) throw error;
  if (!data?.storage_path || data.status !== 'generated') return null;

  const { data: file, error: downloadError } = await supabaseAdmin.storage
    .from(data.storage_bucket)
    .download(data.storage_path);
  if (downloadError) throw downloadError;
  return {
    buffer: Buffer.from(await file.arrayBuffer()),
    filename: data.filename,
  };
}
