import { supabaseAdmin } from '../config/supabase';
import type { CanonicalDietType } from '../types/ketoPlanning';
import { getClaudeConfiguration, type ClaudeUsage } from './claudeService';
import { generateAiRecipeDraftBatch } from './dualPlanAiService';
import { persistAiDraftRecipes } from './plannerPersistenceService';
import {
  coverageGenerationDeficits,
  getOrganizationRecipeCoverage,
  type RecipeCoverageResponse,
} from './recipeCoverageService';

export interface AiRecipeGenerationJobRecord {
  id: string;
  organization_id: string;
  requested_by: string;
  diet_type: CanonicalDietType;
  minimum_per_meal_type: number;
  coverage_snapshot: RecipeCoverageResponse | Record<string, never>;
  generated_recipe_ids: string[];
  status: 'queued' | 'processing' | 'completed' | 'failed';
  attempt_count: number;
  max_attempts: number;
  claude_model: string | null;
  usage: Record<string, unknown>;
  error_message: string | null;
  created_at: string;
  started_at: string | null;
  completed_at: string | null;
}

export class AiRecipeCoverageJobError extends Error {
  constructor(
    public readonly code:
      | 'AI_NOT_CONFIGURED'
      | 'RECIPE_COVERAGE_SUFFICIENT'
      | 'AI_DRAFTS_AWAITING_REVIEW',
    message: string,
    public readonly coverage?: RecipeCoverageResponse,
  ) {
    super(message);
    this.name = 'AiRecipeCoverageJobError';
  }
}

export function isAiRecipeGenerationJobRecord(
  value: unknown,
): value is AiRecipeGenerationJobRecord {
  if (!value || typeof value !== 'object') return false;
  const record = value as Partial<AiRecipeGenerationJobRecord>;
  return Boolean(
    typeof record.id === 'string' &&
      typeof record.organization_id === 'string' &&
      typeof record.requested_by === 'string' &&
      typeof record.diet_type === 'string',
  );
}

export async function queueAiRecipeCoverageJob(input: {
  organizationId: string;
  userId: string;
  dietType: CanonicalDietType;
  minimumPerMealType?: number;
}): Promise<{
  jobId: string;
  status: 'queued';
  coverage: RecipeCoverageResponse;
}> {
  if (!getClaudeConfiguration().isConfigured) {
    throw new AiRecipeCoverageJobError(
      'AI_NOT_CONFIGURED',
      'The selected AI provider is not configured for recipe generation.',
    );
  }
  const minimumPerMealType = Math.max(
    1,
    Math.min(Math.trunc(input.minimumPerMealType ?? 4), 4),
  );
  const coverage = await getOrganizationRecipeCoverage({
    organizationId: input.organizationId,
    dietType: input.dietType,
    minimumPerMealType,
  });
  if (coverage.sufficient) {
    throw new AiRecipeCoverageJobError(
      'RECIPE_COVERAGE_SUFFICIENT',
      'The published vault already has sufficient recipe coverage.',
      coverage,
    );
  }
  if (coverage.draftsWouldSatisfy) {
    throw new AiRecipeCoverageJobError(
      'AI_DRAFTS_AWAITING_REVIEW',
      'Existing AI drafts can satisfy coverage after review and publication.',
      coverage,
    );
  }

  const { data, error } = await supabaseAdmin
    .from('ai_recipe_generation_jobs')
    .insert({
      organization_id: input.organizationId,
      requested_by: input.userId,
      diet_type: input.dietType,
      minimum_per_meal_type: minimumPerMealType,
      coverage_snapshot: coverage,
    })
    .select('id, status')
    .single();
  if (error) throw error;
  return { jobId: data.id, status: 'queued', coverage };
}

async function updateAiJob(
  jobId: string,
  values: Record<string, unknown>,
): Promise<void> {
  const { error } = await supabaseAdmin
    .from('ai_recipe_generation_jobs')
    .update(values)
    .eq('id', jobId);
  if (error) throw error;
}

function addUsage(left: ClaudeUsage, right: ClaudeUsage): ClaudeUsage {
  return {
    inputTokens: left.inputTokens + right.inputTokens,
    outputTokens: left.outputTokens + right.outputTokens,
    totalTokens: left.totalTokens + right.totalTokens,
  };
}

export async function processAiRecipeCoverageJob(
  job: AiRecipeGenerationJobRecord,
): Promise<void> {
  let coverage = await getOrganizationRecipeCoverage({
    organizationId: job.organization_id,
    dietType: job.diet_type,
    minimumPerMealType: job.minimum_per_meal_type,
  });
  let usage: ClaudeUsage = {
    inputTokens: Number(job.usage?.inputTokens) || 0,
    outputTokens: Number(job.usage?.outputTokens) || 0,
    totalTokens: Number(job.usage?.totalTokens) || 0,
  };
  let model: string | null = job.claude_model;
  const generatedIds = new Set(job.generated_recipe_ids ?? []);
  const { data: existingJobRecipes, error: existingJobRecipesError } =
    await supabaseAdmin
      .from('recipes')
      .select('id')
      .eq('organization_id', job.organization_id)
      .eq('generation_group_id', job.id)
      .eq('origin', 'ai_generated');
  if (existingJobRecipesError) throw existingJobRecipesError;
  (existingJobRecipes ?? []).forEach((recipe) => generatedIds.add(recipe.id));

  for (const deficit of coverageGenerationDeficits(coverage)) {
    const batches = [
      { count: deficit.vegetarianCompatible, vegetarianCompatible: true },
      { count: deficit.nonVeg, vegetarianCompatible: false },
    ].filter((batch) => batch.count > 0);

    for (const batch of batches) {
      const generated = await generateAiRecipeDraftBatch({
        organizationId: job.organization_id,
        dietType: job.diet_type,
        mealType: deficit.mealType,
        count: batch.count,
        vegetarianCompatible: batch.vegetarianCompatible,
      });
      await persistAiDraftRecipes({
        recipes: generated.recipes,
        organizationId: job.organization_id,
        userId: job.requested_by,
        generationGroupId: job.id,
        planId: null,
        model: generated.model,
        promptVersion: 'vault-coverage-v1',
        source: 'ai_recipe_coverage',
        generationJobId: job.id,
      });
      generated.recipes.forEach((recipe) => generatedIds.add(recipe.id));
      usage = addUsage(usage, generated.usage);
      model = generated.model;
      await updateAiJob(job.id, {
        generated_recipe_ids: [...generatedIds],
        claude_model: model,
        usage,
      });
    }
  }

  coverage = await getOrganizationRecipeCoverage({
    organizationId: job.organization_id,
    dietType: job.diet_type,
    minimumPerMealType: job.minimum_per_meal_type,
  });
  if (!coverage.draftsWouldSatisfy) {
    throw new Error(
      'AI generation completed without enough valid drafts to satisfy coverage.',
    );
  }
  await updateAiJob(job.id, {
    status: 'completed',
    coverage_snapshot: coverage,
    generated_recipe_ids: [...generatedIds],
    claude_model: model,
    usage,
    completed_at: new Date().toISOString(),
    error_message: null,
  });
}

export async function failAiRecipeCoverageJob(
  job: AiRecipeGenerationJobRecord,
  error: unknown,
): Promise<void> {
  const message = error instanceof Error ? error.message : 'Unknown AI recipe error';
  const retry = job.attempt_count < job.max_attempts;
  await updateAiJob(job.id, {
    status: retry ? 'queued' : 'failed',
    error_message: message,
    available_at: retry
      ? new Date(
          Date.now() + 30_000 * 2 ** Math.max(0, job.attempt_count - 1),
        ).toISOString()
      : new Date().toISOString(),
    completed_at: retry ? null : new Date().toISOString(),
  });
}

export async function claimAiRecipeCoverageJob(
  workerName: string,
): Promise<AiRecipeGenerationJobRecord | null> {
  const { data, error } = await supabaseAdmin.rpc(
    'claim_ai_recipe_generation_job',
    { worker_name: workerName },
  );
  if (error) throw error;
  return isAiRecipeGenerationJobRecord(data) ? data : null;
}
