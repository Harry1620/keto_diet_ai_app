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
  };
}

export async function listValidatedVaultRecipes(): Promise<KetoRecipe[]> {
  const scanResult = await scanKnowledgeVault();
  return scanResult.notes
    .filter((note) => note.noteType === 'recipe' && note.recipeValidation?.valid)
    .map(toRecipe);
}
