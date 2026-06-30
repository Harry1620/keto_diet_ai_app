import { createHash, randomUUID } from 'crypto';
import { supabaseAdmin } from '../config/supabase';
import {
  GeneratedKetoPlan,
  PlannedKetoDay,
  PlannedKetoMeal,
} from '../types/ketoPlanning';
import { validateGeneratedKetoPlan } from './ketoValidationService';
import { generateDeterministicKetoPlan } from './mealPlanGenerator';
import {
  fetchGeneratedKetoPlan,
  fetchMarkersForGeneratedPlan,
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

export function validatePlanStructure(plan: PlannedKetoDay[]): string[] {
  const errors: string[] = [];
  if (!Array.isArray(plan) || plan.length !== 7) {
    errors.push('A plan must contain exactly seven days.');
    return errors;
  }
  for (const day of plan) {
    for (const mealType of ['breakfast', 'lunch', 'snack', 'dinner'] as const) {
      const meal = day.meals?.[mealType] as PlannedKetoMeal | undefined;
      if (!meal?.title?.trim()) {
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
}): Promise<StoredGeneratedPlan> {
  const rootPlanId = input.source.parent_plan_id ?? input.source.id;
  const { data: versions, error: versionError } = await supabaseAdmin
    .from('generated_plans')
    .select('version')
    .or(`id.eq.${rootPlanId},parent_plan_id.eq.${rootPlanId}`)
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
      recommendations:
        input.recommendations ?? input.source.recommendations ?? '',
      recommended_foods:
        input.recommendedFoods ?? input.source.recommended_foods ?? [],
      foods_to_avoid: input.foodsToAvoid ?? input.source.foods_to_avoid ?? [],
      updated_by: input.userId,
    })
    .select('id')
    .single();
  if (error) throw error;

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
    details: { source_plan_id: input.source.id, version },
  });

  const created = await fetchGeneratedKetoPlan(data.id, input.userId);
  if (!created) throw new Error('Unable to load the new plan version.');
  return created;
}

export async function editPlanDraft(input: {
  planId: string;
  userId: string;
  plan: PlannedKetoDay[];
  recommendations: string;
  recommendedFoods: string[];
  foodsToAvoid: string[];
}): Promise<StoredGeneratedPlan> {
  const source = await fetchGeneratedKetoPlan(input.planId, input.userId);
  if (!source) throw new Error('Plan not found.');
  await assertCanManagePlan(source, input.userId);

  const structureErrors = validatePlanStructure(input.plan);
  if (structureErrors.length > 0) throw new Error(structureErrors.join(' '));

  const normalizedPlan = input.plan.map(totalDay);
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

  const generated = await generateDeterministicKetoPlan({
    organizationId: source.organization_id,
    profile: source.profile,
    goal: source.goal,
    dietType: source.diet_type,
    nonVegDays: source.non_veg_days,
    markers,
  });
  return createPlanVersion({
    source,
    userId,
    eventType: 'regenerated',
    generated,
  });
}

export async function releasePlan(input: {
  planId: string;
  userId: string;
  overrideReason?: string | null;
}): Promise<StoredGeneratedPlan> {
  const plan = await fetchGeneratedKetoPlan(input.planId, input.userId);
  if (!plan) throw new Error('Plan not found.');
  await assertCanManagePlan(plan, input.userId);
  if (plan.status !== 'draft') throw new Error('Only draft plans can be released.');

  const structureErrors = validatePlanStructure(plan.plan);
  if (structureErrors.length > 0) throw new Error(structureErrors.join(' '));
  const hasValidationErrors = plan.validation.errors.length > 0;
  const overrideReason = input.overrideReason?.trim() || null;
  if (hasValidationErrors && !overrideReason) {
    throw new Error(
      'A clinical override reason is required before releasing this plan.',
    );
  }

  const rootPlanId = plan.parent_plan_id ?? plan.id;
  await supabaseAdmin
    .from('generated_plans')
    .update({ status: 'superseded' })
    .or(`id.eq.${rootPlanId},parent_plan_id.eq.${rootPlanId}`)
    .eq('status', 'released');

  const releasedAt = new Date().toISOString();
  const { error } = await supabaseAdmin
    .from('generated_plans')
    .update({
      status: 'released',
      released_at: releasedAt,
      released_by: input.userId,
      override_reason: overrideReason,
      updated_by: input.userId,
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
            details: { reason: overrideReason },
          },
        ]
      : []),
    {
      generated_plan_id: plan.id,
      organization_id: plan.organization_id,
      client_id: plan.client_id,
      actor_user_id: input.userId,
      event_type: 'released',
      details: { released_at: releasedAt },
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
      query = query.eq('client_id', client.id).eq('status', 'released');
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
