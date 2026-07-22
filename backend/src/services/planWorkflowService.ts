import { createHash, randomUUID } from 'crypto';
import { supabaseAdmin } from '../config/supabase';
import {
  CanonicalMealType,
  GeneratedKetoPlan,
  KetoRecipe,
  PlannedKetoDay,
  PlannedKetoMeal,
  Weekday,
} from '../types/ketoPlanning';
import { validateGeneratedKetoPlan } from './ketoValidationService';
import {
  generateDeterministicKetoPlan,
  isRecipeAllowedForDiet,
} from './mealPlanGenerator';
import {
  analyzeRecipeCoverage,
  generateClaudePlan,
  retrievePlanningKnowledgeContext,
} from './dualPlanAiService';
import {
  listReplacementRecipes,
  listValidatedRecipes,
} from './recipeRepository';
import {
  fetchGeneratedKetoPlan,
  fetchMarkersForGeneratedPlan,
  persistAiDraftRecipes,
  StoredGeneratedPlan,
} from './plannerPersistenceService';
import {
  canAccessClient,
  getOrganizationRole,
  hasTenantPermission,
  isClinicalContributorRole,
} from './tenantAccessService';

function totalDay(day: PlannedKetoDay): PlannedKetoDay {
  const meals = Object.values(day.meals);
  return {
    ...day,
    totals: {
      protein: Math.round(meals.reduce((sum, meal) => sum + meal.protein, 0)),
      fat: Math.round(meals.reduce((sum, meal) => sum + meal.fat, 0)),
      netCarbs: Math.round(
        meals.reduce((sum, meal) => sum + meal.netCarbs, 0),
      ),
      calories: Math.round(
        meals.reduce((sum, meal) => sum + meal.calories, 0),
      ),
    },
  };
}

export class PlanVersionConflictError extends Error {
  code = 'PLAN_VERSION_CONFLICT' as const;
}

export function validatePlanStructure(plan: PlannedKetoDay[]): string[] {
  const errors: string[] = [];
  if (!Array.isArray(plan) || plan.length !== 7) {
    errors.push('A plan must contain exactly seven days.');
    return errors;
  }
  const uniqueDays = new Set(plan.map((day) => day.day));
  if (uniqueDays.size !== 7) {
    errors.push('A plan must contain seven unique days.');
  }
  for (const day of plan) {
    for (const mealType of ['breakfast', 'lunch', 'snack', 'dinner'] as const) {
      const meal = day.meals?.[mealType] as PlannedKetoMeal | undefined;
      if (!meal?.title?.trim() || !meal.recipeId?.trim()) {
        errors.push(`${day.day} ${mealType} requires a meal name.`);
        continue;
      }
      for (const field of ['protein', 'fat', 'netCarbs', 'calories'] as const) {
        if (!Number.isFinite(meal[field]) || meal[field] < 0) {
          errors.push(`${day.day} ${mealType} has an invalid ${field} value.`);
        }
      }
    }
  }
  return errors;
}

async function assertCanManagePlan(
  plan: StoredGeneratedPlan,
  userId: string,
): Promise<void> {
  if (!plan.organization_id) {
    if (plan.user_id !== userId) throw new Error('Plan access denied.');
    return;
  }
  const role = await getOrganizationRole(plan.organization_id, userId);
  if (role && hasTenantPermission(role, 'meal_plans:approve')) return;
  if (
    !isClinicalContributorRole(role) ||
    !plan.workspace_id ||
    !plan.client_id
  ) {
    throw new Error('Dietitian access is required.');
  }
  if (
    !(await canAccessClient(
      plan.organization_id,
      plan.workspace_id,
      plan.client_id,
      userId,
    ))
  ) {
    throw new Error('Plan access denied.');
  }
}

async function createPlanVersion(input: {
  source: StoredGeneratedPlan;
  userId: string;
  eventType: 'edited' | 'regenerated';
  generated: GeneratedKetoPlan;
  recommendations?: string;
  recommendedFoods?: string[];
  foodsToAvoid?: string[];
  eventDetails?: Record<string, unknown>;
}): Promise<StoredGeneratedPlan> {
  const rootPlanId = input.source.parent_plan_id ?? input.source.id;
  const { data: versions, error: versionError } = await supabaseAdmin
    .from('generated_plans')
    .select('version')
    .eq('generation_group_id', input.source.generation_group_id)
    .eq('plan_variant', input.source.plan_variant)
    .order('version', { ascending: false })
    .limit(1);
  if (versionError) throw versionError;
  const version = Number(versions?.[0]?.version ?? 0) + 1;

  const { data, error } = await supabaseAdmin
    .from('generated_plans')
    .insert({
      user_id: input.source.user_id,
      organization_id: input.source.organization_id,
      workspace_id: input.source.workspace_id,
      client_id: input.source.client_id,
      marker_result_id: input.source.marker_result_id,
      profile: input.source.profile,
      goal: input.source.goal,
      diet_type: input.source.diet_type,
      non_veg_days: input.source.non_veg_days,
      targets: input.generated.targets,
      conditions: input.generated.conditions,
      plan: input.generated.plan,
      validation: input.generated.validation,
      status: 'draft',
      version,
      parent_plan_id: rootPlanId,
      generation_group_id: input.source.generation_group_id,
      plan_variant: input.source.plan_variant,
      generation_status: 'ready',
      generation_metadata: input.source.generation_metadata,
      selected_for_release: false,
      recommendations:
        input.recommendations ?? input.source.recommendations ?? '',
      recommended_foods:
        input.recommendedFoods ?? input.source.recommended_foods ?? [],
      foods_to_avoid: input.foodsToAvoid ?? input.source.foods_to_avoid ?? [],
      updated_by: input.userId,
    })
    .select('id')
    .single();
  if (error) {
    if (error.code === '23505') {
      throw new PlanVersionConflictError(
        'Another dietitian saved a newer version of this plan.',
      );
    }
    throw error;
  }

  if (input.source.status === 'draft') {
    await supabaseAdmin
      .from('generated_plans')
      .update({ status: 'superseded' })
      .eq('id', input.source.id);
  }
  await supabaseAdmin.from('plan_events').insert({
    generated_plan_id: data.id,
    organization_id: input.source.organization_id,
    client_id: input.source.client_id,
    actor_user_id: input.userId,
    event_type: input.eventType,
    details: {
      source_plan_id: input.source.id,
      version,
      plan_variant: input.source.plan_variant,
      ...(input.eventDetails ?? {}),
    },
  });

  const created = await fetchGeneratedKetoPlan(data.id, input.userId);
  if (!created) throw new Error('Unable to load the new plan version.');
  return created;
}

function recipeToPlannedMeal(recipe: KetoRecipe): PlannedKetoMeal {
  return {
    recipeId: recipe.id,
    sourcePath: recipe.sourcePath,
    title: recipe.title,
    vegetarian: recipe.vegetarian,
    vegan: recipe.vegan,
    nonVeg: recipe.nonVeg,
    containsDairy: recipe.containsDairy,
    containsEggs: recipe.containsEggs,
    containsMeat: recipe.containsMeat,
    containsSeafood: recipe.containsSeafood,
    protein: recipe.protein,
    fat: recipe.fat,
    netCarbs: recipe.netCarbs,
    calories: recipe.calories,
    portionMultiplier: 1,
    recipeOrigin: recipe.origin ?? 'vault',
    publicationStatus: recipe.publicationStatus ?? 'published',
    supports: recipe.supports,
    conditions: recipe.conditions,
    foods: recipe.foods ?? [],
    ingredients: recipe.ingredients ?? [],
    instructions: recipe.instructions ?? [],
    portionText: recipe.portionText ?? null,
  };
}

function scaleMeal(meal: PlannedKetoMeal, multiplier: number): PlannedKetoMeal {
  const current = meal.portionMultiplier ?? 1;
  const scale = multiplier / current;
  return {
    ...meal,
    portionMultiplier: multiplier,
    protein: Math.round(meal.protein * scale * 10) / 10,
    fat: Math.round(meal.fat * scale * 10) / 10,
    netCarbs: Math.round(meal.netCarbs * scale * 10) / 10,
    calories: Math.round(meal.calories * scale),
  };
}

export async function editPlanDraftOperations(input: {
  planId: string;
  userId: string;
  expectedVersion: number;
  mealChanges: Array<{
    day: Weekday;
    mealType: CanonicalMealType;
    recipeId?: string;
    portionMultiplier?: number;
  }>;
  recommendations?: string;
  recommendedFoods?: string[];
  foodsToAvoid?: string[];
}): Promise<StoredGeneratedPlan> {
  if (!Number.isInteger(input.expectedVersion) || input.expectedVersion < 1) {
    throw new Error('A valid expectedVersion is required.');
  }
  if (input.mealChanges.length > 28) {
    throw new Error('A draft update may contain at most 28 meal changes.');
  }
  const operationKeys = new Set<string>();
  for (const change of input.mealChanges) {
    if (!change || typeof change !== 'object') {
      throw new Error('Each meal change must be an object.');
    }
    const key = `${change.day}:${change.mealType}`;
    if (operationKeys.has(key)) {
      throw new Error('A draft update may change each meal only once.');
    }
    operationKeys.add(key);
    if (change.recipeId !== undefined && typeof change.recipeId !== 'string') {
      throw new Error('recipeId must be a string.');
    }
    if (
      change.portionMultiplier !== undefined &&
      (!Number.isFinite(change.portionMultiplier) ||
        change.portionMultiplier < 0.5 ||
        change.portionMultiplier > 2)
    ) {
      throw new Error('Portion multiplier must be between 0.5 and 2.0.');
    }
  }
  const source = await fetchGeneratedKetoPlan(input.planId, input.userId);
  if (!source) throw new Error('Plan not found.');
  await assertCanManagePlan(source, input.userId);
  if (source.status !== 'draft') throw new Error('Only draft plans can be edited.');
  if (source.version !== input.expectedVersion) {
    throw new PlanVersionConflictError(
      `Plan version ${input.expectedVersion} is stale; current version is ${source.version}.`,
    );
  }

  const plan = structuredClone(source.plan);
  const eligibleRecipes = new Map(
    (await listReplacementRecipes({
      organizationId: source.organization_id,
      includeDrafts: source.plan_variant === 'ai',
    })).map((recipe) => [recipe.id, recipe]),
  );
  for (const change of input.mealChanges) {
    const day = plan.find((candidate) => candidate.day === change.day);
    if (!day || !['breakfast', 'lunch', 'snack', 'dinner'].includes(change.mealType)) {
      throw new Error('A meal change contains an invalid day or meal type.');
    }
    let meal = day.meals[change.mealType];
    if (change.recipeId) {
      const recipe = eligibleRecipes.get(change.recipeId);
      if (!recipe) {
        throw new Error(
          'Replacement recipe is not visible or eligible for this organization.',
        );
      }
      if (recipe.mealType !== change.mealType || !recipe.ketoSafe) {
        throw new Error('Replacement recipe is not eligible for this meal.');
      }
      if (
        !isRecipeAllowedForDiet(
          recipe,
          source.diet_type,
          change.day,
          source.non_veg_days,
        )
      ) {
        throw new Error(
          'Replacement recipe conflicts with the diet or day restrictions.',
        );
      }
      meal = recipeToPlannedMeal(recipe);
    }
    if (change.portionMultiplier !== undefined) {
      meal = scaleMeal(meal, change.portionMultiplier);
    }
    day.meals[change.mealType] = meal;
  }

  const normalizedPlan = plan.map(totalDay);
  const validation = validateGeneratedKetoPlan({
    plan: normalizedPlan,
    dietType: source.diet_type,
    nonVegDays: source.non_veg_days,
    netCarbsRange: source.targets.netCarbsRange,
    maxRecipeRepeats: 2,
  });
  return createPlanVersion({
    source,
    userId: input.userId,
    eventType: 'edited',
    generated: {
      conditions: source.conditions,
      targets: source.targets,
      plan: normalizedPlan,
      validation,
    },
    recommendations: input.recommendations,
    recommendedFoods: input.recommendedFoods,
    foodsToAvoid: input.foodsToAvoid,
    eventDetails: { meal_changes: input.mealChanges },
  });
}

export async function regeneratePlanDraft(
  planId: string,
  userId: string,
): Promise<StoredGeneratedPlan> {
  const source = await fetchGeneratedKetoPlan(planId, userId);
  if (!source) throw new Error('Plan not found.');
  await assertCanManagePlan(source, userId);
  const markers = await fetchMarkersForGeneratedPlan(source.marker_result_id);
  if (!markers) throw new Error('Blood markers are unavailable for regeneration.');

  const request = {
    organizationId: source.organization_id,
    profile: source.profile,
    goal: source.goal,
    dietType: source.diet_type,
    nonVegDays: source.non_veg_days,
    markers,
  };
  const recipes = await listValidatedRecipes(source.organization_id);
  const vaultPlan = await generateDeterministicKetoPlan(request, recipes);
  let generated = vaultPlan;
  let recommendations: string | undefined;
  let recommendedFoods: string[] | undefined;
  let foodsToAvoid: string[] | undefined;
  let generationMetadata = source.generation_metadata;
  if (source.plan_variant === 'ai') {
    const coverage = analyzeRecipeCoverage({ recipes, request });
    const knowledgeContext = await retrievePlanningKnowledgeContext({
      organizationId: source.organization_id,
      terms: [source.goal, source.diet_type, ...vaultPlan.conditions],
    });
    const aiResult = await generateClaudePlan({
      request,
      vaultPlan,
      publishedRecipes: recipes,
      coverageWarnings: coverage.warnings,
      knowledgeContext,
    });
    if (aiResult.status !== 'ready' || !aiResult.plan) {
      throw new Error(aiResult.error || 'Unable to regenerate the AI plan.');
    }
    if (source.organization_id && aiResult.draftRecipes.length > 0) {
      await persistAiDraftRecipes({
        recipes: aiResult.draftRecipes,
        organizationId: source.organization_id,
        userId,
        generationGroupId: source.generation_group_id,
        planId: source.id,
        model: aiResult.metadata.model,
      });
    }
    generated = aiResult.plan;
    recommendations = aiResult.guidance.recommendations;
    recommendedFoods = aiResult.guidance.recommendedFoods;
    foodsToAvoid = aiResult.guidance.foodsToAvoid;
    generationMetadata = {
      ...aiResult.metadata,
      rationale: aiResult.guidance.rationale,
      draft_recipe_ids: aiResult.draftRecipes.map((recipe) => recipe.id),
    };
  }
  source.generation_metadata = generationMetadata;
  return createPlanVersion({
    source,
    userId,
    eventType: 'regenerated',
    generated,
    recommendations,
    recommendedFoods,
    foodsToAvoid,
  });
}

export async function regeneratePlanMeal(input: {
  planId: string;
  userId: string;
  day: Weekday;
  mealType: CanonicalMealType;
  expectedVersion: number;
}): Promise<StoredGeneratedPlan> {
  const source = await fetchGeneratedKetoPlan(input.planId, input.userId);
  if (!source) throw new Error('Plan not found.');
  const day = source.plan.find((candidate) => candidate.day === input.day);
  if (!day) throw new Error('Plan day not found.');
  if (source.plan_variant === 'ai') {
    const markers = await fetchMarkersForGeneratedPlan(source.marker_result_id);
    if (!markers) throw new Error('Blood markers are unavailable for regeneration.');
    const request = {
      organizationId: source.organization_id,
      profile: source.profile,
      goal: source.goal,
      dietType: source.diet_type,
      nonVegDays: source.non_veg_days,
      markers,
    };
    const publishedRecipes = await listValidatedRecipes(source.organization_id);
    const vaultPlan = await generateDeterministicKetoPlan(request, publishedRecipes);
    const knowledgeContext = await retrievePlanningKnowledgeContext({
      organizationId: source.organization_id,
      terms: [source.goal, input.mealType, ...source.conditions],
    });
    const aiResult = await generateClaudePlan({
      request,
      vaultPlan,
      publishedRecipes,
      coverageWarnings: [
        `The dietitian requested a new ${input.mealType} suggestion for ${input.day}.`,
      ],
      knowledgeContext,
    });
    if (aiResult.status !== 'ready' || !aiResult.plan) {
      throw new Error(aiResult.error || 'Unable to generate another AI suggestion.');
    }
    if (source.organization_id && aiResult.draftRecipes.length > 0) {
      await persistAiDraftRecipes({
        recipes: aiResult.draftRecipes,
        organizationId: source.organization_id,
        userId: input.userId,
        generationGroupId: source.generation_group_id,
        planId: source.id,
        model: aiResult.metadata.model,
      });
    }
    const suggestedMeal = aiResult.plan.plan
      .find((candidate) => candidate.day === input.day)
      ?.meals[input.mealType];
    if (!suggestedMeal) throw new Error('Claude did not return a usable meal suggestion.');
    return editPlanDraftOperations({
      planId: input.planId,
      userId: input.userId,
      expectedVersion: input.expectedVersion,
      mealChanges: [{
        day: input.day,
        mealType: input.mealType,
        recipeId: suggestedMeal.recipeId,
      }],
    });
  }
  const recipes = (await listValidatedRecipes(source.organization_id))
    .filter((recipe) => recipe.mealType === input.mealType)
    .filter((recipe) =>
      isRecipeAllowedForDiet(
        recipe,
        source.diet_type,
        input.day,
        source.non_veg_days,
      ),
    )
    .filter((recipe) => recipe.id !== day.meals[input.mealType].recipeId)
    .sort((left, right) => {
      const leftScore = left.supports.filter((value) =>
        source.conditions.some((condition) => value.includes(condition.replace(/_low|_high|_range/g, ''))),
      ).length;
      const rightScore = right.supports.filter((value) =>
        source.conditions.some((condition) => value.includes(condition.replace(/_low|_high|_range/g, ''))),
      ).length;
      return rightScore - leftScore || left.netCarbs - right.netCarbs;
    });
  if (!recipes[0]) throw new Error('No alternative published recipe is available.');
  return editPlanDraftOperations({
    planId: input.planId,
    userId: input.userId,
    expectedVersion: input.expectedVersion,
    mealChanges: [{
      day: input.day,
      mealType: input.mealType,
      recipeId: recipes[0].id,
    }],
  });
}

export async function releasePlan(input: {
  planId: string;
  userId: string;
  overrideReason?: string | null;
  warningsAcknowledged?: boolean;
}): Promise<StoredGeneratedPlan> {
  const plan = await fetchGeneratedKetoPlan(input.planId, input.userId);
  if (!plan) throw new Error('Plan not found.');
  await assertCanManagePlan(plan, input.userId);
  if (plan.status !== 'draft') throw new Error('Only draft plans can be released.');

  const structureErrors = validatePlanStructure(plan.plan);
  if (structureErrors.length > 0) throw new Error(structureErrors.join(' '));
  const liveRecipes = new Map(
    (await listReplacementRecipes({
      organizationId: plan.organization_id,
      includeDrafts: plan.plan_variant === 'ai',
    })).map((recipe) => [recipe.id, recipe]),
  );
  const trustedPlan = plan.plan.map((day) => {
    const meals = {} as Record<CanonicalMealType, PlannedKetoMeal>;
    for (const mealType of [
      'breakfast', 'lunch', 'snack', 'dinner',
    ] as CanonicalMealType[]) {
      const savedMeal = day.meals[mealType];
      const recipe = liveRecipes.get(savedMeal.recipeId);
      if (!recipe || recipe.mealType !== mealType) {
        throw new Error(
          `${day.day} ${mealType} references a missing or ineligible recipe.`,
        );
      }
      if (recipe.publicationStatus !== 'published') {
        throw new Error(
          'Publish or replace every AI draft recipe before releasing this plan.',
        );
      }
      if (!isRecipeAllowedForDiet(
        recipe,
        plan.diet_type,
        day.day,
        plan.non_veg_days,
      )) {
        throw new Error(
          `${day.day} ${mealType} conflicts with diet or day restrictions.`,
        );
      }
      meals[mealType] = scaleMeal(
        recipeToPlannedMeal(recipe),
        savedMeal.portionMultiplier ?? 1,
      );
    }
    return totalDay({ ...day, meals });
  });
  const latestValidation = validateGeneratedKetoPlan({
    plan: trustedPlan,
    dietType: plan.diet_type,
    nonVegDays: plan.non_veg_days,
    netCarbsRange: plan.targets.netCarbsRange,
    maxRecipeRepeats: 2,
  });
  const hasValidationErrors = latestValidation.errors.length > 0;
  const overrideReason = input.overrideReason?.trim() || null;
  if (latestValidation.warnings.length > 0 && !input.warningsAcknowledged) {
    throw new Error('Acknowledge validation warnings before release.');
  }
  if (hasValidationErrors && (!overrideReason || overrideReason.length < 20)) {
    throw new Error(
      'A clinical override reason of at least 20 characters is required before releasing this plan.',
    );
  }

  await supabaseAdmin
    .from('generated_plans')
    .update({ status: 'superseded', selected_for_release: false })
    .eq('generation_group_id', plan.generation_group_id)
    .neq('id', plan.id)
    .in('status', ['draft', 'released']);

  const releasedAt = new Date().toISOString();
  const { error } = await supabaseAdmin
    .from('generated_plans')
    .update({
      status: 'released',
      released_at: releasedAt,
      released_by: input.userId,
      override_reason: overrideReason,
      updated_by: input.userId,
      selected_for_release: true,
      plan: trustedPlan,
      validation: latestValidation,
    })
    .eq('id', plan.id);
  if (error) throw error;

  await supabaseAdmin.from('plan_events').insert([
    ...(overrideReason
      ? [
          {
            generated_plan_id: plan.id,
            organization_id: plan.organization_id,
            client_id: plan.client_id,
            actor_user_id: input.userId,
            event_type: 'override_recorded',
            details: {
              reason: overrideReason,
              plan_version: plan.version,
              validation_errors: latestValidation.errors,
              timestamp: releasedAt,
            },
          },
        ]
      : []),
    {
      generated_plan_id: plan.id,
      organization_id: plan.organization_id,
      client_id: plan.client_id,
      actor_user_id: input.userId,
      event_type: 'released',
      details: {
        released_at: releasedAt,
        generation_group_id: plan.generation_group_id,
        selected_variant: plan.plan_variant,
        plan_version: plan.version,
      },
    },
  ]);

  const released = await fetchGeneratedKetoPlan(plan.id, input.userId);
  if (!released) throw new Error('Unable to load released plan.');
  return released;
}

export async function listPlansForContext(input: {
  userId: string;
  organizationId?: string | null;
  clientId?: string | null;
}): Promise<StoredGeneratedPlan[]> {
  let query = supabaseAdmin
    .from('generated_plans')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100);

  if (input.organizationId) {
    const role = await getOrganizationRole(input.organizationId, input.userId);
    if (!role) throw new Error('Organization access denied.');
    query = query.eq('organization_id', input.organizationId);
    if (input.clientId) query = query.eq('client_id', input.clientId);
    if (
      !hasTenantPermission(role, 'meal_plans:approve') &&
      isClinicalContributorRole(role)
    ) {
      if (!input.clientId) {
        throw new Error('A patient is required for care team plan access.');
      }
      const { data: client, error: clientError } = await supabaseAdmin
        .from('clients')
        .select('workspace_id')
        .eq('id', input.clientId)
        .eq('organization_id', input.organizationId)
        .maybeSingle();
      if (clientError) throw clientError;
      if (
        !client ||
        !(await canAccessClient(
          input.organizationId,
          client.workspace_id,
          input.clientId,
          input.userId,
        ))
      ) {
        throw new Error('Patient access denied.');
      }
    }
    if (role === 'client') {
      const { data: client } = await supabaseAdmin
        .from('clients')
        .select('id')
        .eq('organization_id', input.organizationId)
        .eq('user_id', input.userId)
        .maybeSingle();
      if (!client) return [];
      query = query
        .eq('client_id', client.id)
        .eq('status', 'released')
        .eq('selected_for_release', true);
    }
  } else {
    query = query.eq('user_id', input.userId).is('organization_id', null);
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as StoredGeneratedPlan[];
}

export async function savePlanMealAsRecipe(input: {
  planId: string;
  userId: string;
  day: string;
  mealType: 'breakfast' | 'lunch' | 'snack' | 'dinner';
}): Promise<string> {
  const plan = await fetchGeneratedKetoPlan(input.planId, input.userId);
  if (!plan || !plan.organization_id) {
    throw new Error('An organization plan is required.');
  }
  await assertCanManagePlan(plan, input.userId);
  const day = plan.plan.find((candidate) => candidate.day === input.day);
  const meal = day?.meals[input.mealType];
  if (!meal) throw new Error('Meal not found.');
  if (meal.publicationStatus && meal.publicationStatus !== 'published') {
    throw new Error(
      'AI draft recipes must use the review and validation workflow before publication.',
    );
  }

  const id = randomUUID();
  const sourcePath = `manual/${id}`;
  const body = [
    `# ${meal.title}`,
    '',
    '## Ingredients',
    ...(meal.ingredients ?? []).map(
      (ingredient) => `- ${ingredient.quantity} ${ingredient.item}`.trim(),
    ),
    '',
    '## Instructions',
    ...(meal.instructions ?? []).map(
      (instruction, index) => `${index + 1}. ${instruction}`,
    ),
  ].join('\n');
  const contentHash = createHash('sha256').update(body).digest('hex');
  const { data: note, error: noteError } = await supabaseAdmin
    .from('knowledge_notes')
    .insert({
      organization_id: plan.organization_id,
      source_path: sourcePath,
      content_hash: contentHash,
      note_type: 'recipe',
      title: meal.title,
      frontmatter: { type: 'recipe', meal_type: input.mealType },
      body,
      publication_status: 'published',
      extraction_confidence: 1,
      provenance: { plan_id: plan.id, created_by: input.userId },
    })
    .select('id')
    .single();
  if (noteError) throw noteError;

  const { data: recipe, error: recipeError } = await supabaseAdmin
    .from('recipes')
    .insert({
      knowledge_note_id: note.id,
      organization_id: plan.organization_id,
      title: meal.title,
      meal_type: input.mealType,
      diet: ['keto'],
      supports: meal.supports,
      conditions: meal.conditions,
      protein: meal.protein,
      fat: meal.fat,
      net_carbs: meal.netCarbs,
      calories: meal.calories,
      vegetarian: meal.vegetarian,
      vegan: meal.vegan,
      non_veg: meal.nonVeg,
      contains_dairy: meal.containsDairy,
      contains_eggs: meal.containsEggs,
      contains_meat: meal.containsMeat,
      contains_seafood: meal.containsSeafood,
      keto_safe: plan.validation.keto_compliant,
      source_path: sourcePath,
      content_hash: contentHash,
      publication_status: 'published',
      extraction_confidence: 1,
      foods: meal.foods ?? [],
      ingredients: meal.ingredients ?? [],
      instructions: meal.instructions ?? [],
      portion_text: meal.portionText ?? null,
      provenance: { plan_id: plan.id, created_by: input.userId },
    })
    .select('id')
    .single();
  if (recipeError) throw recipeError;

  await supabaseAdmin.from('plan_events').insert({
    generated_plan_id: plan.id,
    organization_id: plan.organization_id,
    client_id: plan.client_id,
    actor_user_id: input.userId,
    event_type: 'saved_as_recipe',
    details: { recipe_id: recipe.id, day: input.day, meal_type: input.mealType },
  });
  return recipe.id;
}
