import { KetoRecipe } from '../types/ketoPlanning';
import {
  ScannedKnowledgeNote,
  scanKnowledgeVault,
} from './knowledgeGraphService';

function getString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function getNumber(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

function getOptionalNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function getBoolean(value: unknown): boolean {
  return typeof value === 'boolean' ? value : false;
}

function getStringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string')
    : [];
}

function toRecipe(note: ScannedKnowledgeNote): KetoRecipe {
  return {
    id: note.contentHash.slice(0, 16),
    organizationId: null,
    sourcePath: note.relativePath,
    title: getString(note.frontmatter.title),
    mealType: getString(note.frontmatter.meal_type) as KetoRecipe['mealType'],
    diet: getStringArray(note.frontmatter.diet),
    supports: getStringArray(note.frontmatter.supports),
    conditions: getStringArray(note.frontmatter.conditions),
    protein: getNumber(note.frontmatter.protein),
    fat: getNumber(note.frontmatter.fat),
    netCarbs: getNumber(note.frontmatter.net_carbs),
    calories: getNumber(note.frontmatter.calories),
    fiber: getOptionalNumber(note.frontmatter.fiber),
    vegetarian: getBoolean(note.frontmatter.vegetarian),
    vegan: getBoolean(note.frontmatter.vegan),
    nonVeg: getBoolean(note.frontmatter.non_veg),
    containsDairy: getBoolean(note.frontmatter.contains_dairy),
    containsEggs: getBoolean(note.frontmatter.contains_eggs),
    containsMeat: getBoolean(note.frontmatter.contains_meat),
    containsSeafood: getBoolean(note.frontmatter.contains_seafood),
    ketoSafe: getBoolean(note.frontmatter.keto_safe),
    foods: getStringArray(note.frontmatter.foods),
    ingredients: [],
    instructions: [],
    portionText: null,
  };
}

export async function listValidatedVaultRecipes(): Promise<KetoRecipe[]> {
  const scanResult = await scanKnowledgeVault();
  return scanResult.notes
    .filter((note) => note.noteType === 'recipe' && note.recipeValidation?.valid)
    .map(toRecipe);
}

function hasSupabaseEnvironment(): boolean {
  return Boolean(
    process.env.SUPABASE_URL?.trim() &&
      process.env.SUPABASE_SECRET_KEY?.trim(),
  );
}

function toStoredRecipe(row: Record<string, unknown>): KetoRecipe {
  return {
    id: String(row.id),
    organizationId:
      typeof row.organization_id === 'string' ? row.organization_id : null,
    sourcePath: String(row.source_path),
    title: String(row.title),
    mealType: row.meal_type as KetoRecipe['mealType'],
    diet: getStringArray(row.diet),
    supports: getStringArray(row.supports),
    conditions: getStringArray(row.conditions),
    protein: Number(row.protein),
    fat: Number(row.fat),
    netCarbs: Number(row.net_carbs),
    calories: Number(row.calories),
    fiber: getOptionalNumber(
      typeof row.fiber === 'string' ? Number(row.fiber) : row.fiber,
    ),
    vegetarian: getBoolean(row.vegetarian),
    vegan: getBoolean(row.vegan),
    nonVeg: getBoolean(row.non_veg),
    containsDairy: getBoolean(row.contains_dairy),
    containsEggs: getBoolean(row.contains_eggs),
    containsMeat: getBoolean(row.contains_meat),
    containsSeafood: getBoolean(row.contains_seafood),
    ketoSafe: getBoolean(row.keto_safe),
    foods: getStringArray(row.foods),
    ingredients: Array.isArray(row.ingredients)
      ? (row.ingredients as Array<{ item: string; quantity: string }>)
      : [],
    instructions: getStringArray(row.instructions),
    portionText:
      typeof row.portion_text === 'string' ? row.portion_text : null,
  };
}

export async function listValidatedRecipes(
  organizationId?: string | null,
): Promise<KetoRecipe[]> {
  if (!hasSupabaseEnvironment()) return listValidatedVaultRecipes();
  const { supabaseAdmin } = await import('../config/supabase');

  let knowledgeMode:
    | 'default_only'
    | 'custom_plus_default'
    | 'custom_only' = 'default_only';
  if (organizationId) {
    const { data, error } = await supabaseAdmin
      .from('organizations')
      .select('knowledge_mode')
      .eq('id', organizationId)
      .single();
    if (error) throw error;
    knowledgeMode = data.knowledge_mode;
  }

  let query = supabaseAdmin
    .from('recipes')
    .select('*')
    .eq('publication_status', 'published')
    .eq('keto_safe', true);

  if (!organizationId || knowledgeMode === 'default_only') {
    query = query.is('organization_id', null);
  } else if (knowledgeMode === 'custom_only') {
    query = query.eq('organization_id', organizationId);
  } else {
    query = query.or(`organization_id.is.null,organization_id.eq.${organizationId}`);
  }

  const { data, error } = await query.limit(5000);
  if (error) throw error;
  const recipes = (data ?? []).map((row) =>
    toStoredRecipe(row as Record<string, unknown>),
  );
  return recipes.length > 0 ? recipes : listValidatedVaultRecipes();
}
