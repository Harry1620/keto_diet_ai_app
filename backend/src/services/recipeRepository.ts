import { createHash } from 'crypto';
import { promises as fs } from 'fs';
import path from 'path';
import type { CanonicalMealType, KetoRecipe } from '../types/ketoPlanning';

const MEAL_TYPES = new Set<CanonicalMealType>([
  'breakfast',
  'lunch',
  'snack',
  'dinner',
]);

function fixtureRoot(): string {
  return path.resolve(__dirname, '../../fixtures/obsidian-vault/Recipes');
}

function scalar(value: string): string | number | boolean {
  const trimmed = value.trim();
  if (trimmed === 'true') return true;
  if (trimmed === 'false') return false;
  const numeric = Number(trimmed);
  return trimmed !== '' && Number.isFinite(numeric) ? numeric : trimmed;
}

function parseFrontmatter(source: string): Record<string, unknown> | null {
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return null;

  const result: Record<string, unknown> = {};
  let activeList: string | null = null;
  for (const line of match[1].split(/\r?\n/)) {
    const listItem = line.match(/^\s+-\s+(.+)$/);
    if (listItem && activeList) {
      (result[activeList] as unknown[]).push(scalar(listItem[1]));
      continue;
    }

    const entry = line.match(/^([a-z_]+):\s*(.*)$/i);
    if (!entry) continue;
    const [, key, rawValue] = entry;
    if (rawValue === '') {
      result[key] = [];
      activeList = key;
    } else {
      result[key] = scalar(rawValue);
      activeList = null;
    }
  }
  return result;
}

function stringValue(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function numberValue(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

function booleanValue(value: unknown): boolean {
  return value === true;
}

function stringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string')
    : [];
}

function bodyList(source: string, heading: string): string[] {
  const match = source.match(new RegExp(`## ${heading}\\r?\\n([\\s\\S]*?)(?=\\r?\\n## |$)`, 'i'));
  if (!match) return [];
  return match[1]
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*(?:- |\d+\.\s*)/, '').trim())
    .filter(Boolean);
}

function toRecipe(source: string, sourcePath: string): KetoRecipe | null {
  const data = parseFrontmatter(source);
  if (!data || data.type !== 'recipe') return null;

  const title = stringValue(data.title);
  const mealType = stringValue(data.meal_type) as CanonicalMealType;
  const protein = numberValue(data.protein);
  const fat = numberValue(data.fat);
  const netCarbs = numberValue(data.net_carbs);
  const calories = numberValue(data.calories);
  if (
    !title || !MEAL_TYPES.has(mealType) ||
    protein <= 0 || fat <= 0 || calories <= 0 ||
    netCarbs < 0 || netCarbs > 12 || data.keto_safe !== true
  ) {
    return null;
  }

  return {
    id: createHash('sha256').update(source).digest('hex').slice(0, 16),
    sourcePath,
    title,
    mealType,
    diet: stringArray(data.diet),
    supports: stringArray(data.supports),
    conditions: stringArray(data.conditions),
    protein,
    fat,
    netCarbs,
    calories,
    fiber: numberValue(data.fiber) || null,
    vegetarian: booleanValue(data.vegetarian),
    vegan: booleanValue(data.vegan),
    nonVeg: booleanValue(data.non_veg),
    containsDairy: booleanValue(data.contains_dairy),
    containsEggs: booleanValue(data.contains_eggs),
    containsMeat: booleanValue(data.contains_meat),
    containsSeafood: booleanValue(data.contains_seafood),
    ketoSafe: true,
    foods: bodyList(source, 'Ingredients'),
    ingredients: bodyList(source, 'Ingredients').map((item) => ({ item, quantity: '' })),
    instructions: bodyList(source, 'Instructions'),
    portionText: typeof data.servings === 'number' ? `${data.servings} serving${data.servings === 1 ? '' : 's'}` : null,
  };
}

async function markdownFiles(directory: string): Promise<string[]> {
  const entries = await fs.readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(entries.map(async (entry) => {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return markdownFiles(fullPath);
    return entry.isFile() && entry.name.endsWith('.md') ? [fullPath] : [];
  }));
  return nested.flat();
}

let recipeCache: KetoRecipe[] | null = null;

export async function listValidatedRecipes(): Promise<KetoRecipe[]> {
  if (recipeCache) return recipeCache;
  const root = fixtureRoot();
  const files = await markdownFiles(root);
  const recipes = await Promise.all(files.map(async (file) => {
    const source = await fs.readFile(file, 'utf8');
    const sourcePath = path.relative(path.dirname(root), file).replace(/\\/g, '/');
    return toRecipe(source, sourcePath);
  }));
  recipeCache = recipes.filter((recipe): recipe is KetoRecipe => recipe !== null);
  return recipeCache;
}

export const listValidatedVaultRecipes = listValidatedRecipes;
