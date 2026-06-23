import { createHash } from 'crypto';
import fs from 'fs/promises';
import path from 'path';

export type KnowledgeNoteType =
  | 'recipe'
  | 'clinical_note'
  | 'research'
  | 'blog'
  | 'youtube_summary'
  | string;

export type RecipeMealType = 'breakfast' | 'lunch' | 'snack' | 'dinner';

export interface ParsedKnowledgeNote {
  absolutePath: string;
  relativePath: string;
  contentHash: string;
  frontmatter: Record<string, unknown>;
  body: string;
  wikilinks: string[];
}

export interface RecipeValidationResult {
  valid: boolean;
  errors: string[];
}

export interface ScannedKnowledgeNote extends ParsedKnowledgeNote {
  noteType: KnowledgeNoteType | null;
  recipeValidation?: RecipeValidationResult;
}

export interface KnowledgeGraphScanResult {
  vaultPath: string;
  totalNotes: number;
  recipeCount: number;
  validRecipeCount: number;
  invalidRecipeCount: number;
  notes: ScannedKnowledgeNote[];
}

const REQUIRED_RECIPE_FIELDS = [
  'type',
  'title',
  'meal_type',
  'diet',
  'supports',
  'protein',
  'fat',
  'net_carbs',
  'calories',
  'vegetarian',
  'vegan',
  'non_veg',
  'keto_safe',
] as const;

const NUMERIC_RECIPE_FIELDS = [
  'protein',
  'fat',
  'net_carbs',
  'calories',
] as const;

const BOOLEAN_RECIPE_FIELDS = [
  'vegetarian',
  'vegan',
  'non_veg',
  'keto_safe',
] as const;

const ALLOWED_MEAL_TYPES = new Set<RecipeMealType>([
  'breakfast',
  'lunch',
  'snack',
  'dinner',
]);

const FORBIDDEN_FOOD_PATTERNS: Array<{ label: string; pattern: RegExp }> = [
  { label: 'rice', pattern: /\brice\b/i },
  { label: 'wheat', pattern: /\bwheat\b/i },
  { label: 'sugar', pattern: /\bsugar\b/i },
  { label: 'jaggery', pattern: /\bjaggery\b/i },
  { label: 'maida', pattern: /\bmaida\b/i },
  { label: 'potato', pattern: /\bpotato(?:es)?\b/i },
  { label: 'banana', pattern: /\bbanana(?:s)?\b/i },
  { label: 'mango', pattern: /\bmango(?:es)?\b/i },
  { label: 'grapes', pattern: /\bgrapes?\b/i },
  { label: 'high-carb flour', pattern: /\bhigh[-\s]?carb\s+flour\b/i },
  {
    label: 'processed sweeteners',
    pattern: /\bprocessed\s+sweeteners?\b/i,
  },
];

function normalizeRelativePath(value: string): string {
  return value.split(path.sep).join('/');
}

function parseScalar(value: string): unknown {
  const trimmed = value.trim();

  if (trimmed === '') return null;
  if (trimmed === '[]') return [];
  if (trimmed === 'true') return true;
  if (trimmed === 'false') return false;
  if (/^-?\d+(?:\.\d+)?$/.test(trimmed)) return Number(trimmed);

  return trimmed.replace(/^['"]|['"]$/g, '');
}

function parseFrontmatterBlock(frontmatter: string): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  const lines = frontmatter.split(/\r?\n/);
  let activeArrayKey: string | null = null;

  for (const line of lines) {
    if (!line.trim()) continue;

    const arrayItem = line.match(/^\s*-\s+(.*)$/);
    if (arrayItem && activeArrayKey) {
      const currentValue = result[activeArrayKey];
      const currentArray = Array.isArray(currentValue) ? currentValue : [];
      currentArray.push(parseScalar(arrayItem[1]));
      result[activeArrayKey] = currentArray;
      continue;
    }

    const keyValue = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (!keyValue) continue;

    const [, key, rawValue] = keyValue;
    if (rawValue.trim() === '') {
      result[key] = null;
      activeArrayKey = key;
      continue;
    }

    result[key] = parseScalar(rawValue);
    activeArrayKey = null;
  }

  return result;
}

export function parseMarkdownNote(
  absolutePath: string,
  vaultPath: string,
  rawContent: string,
): ParsedKnowledgeNote {
  const frontmatterMatch = rawContent.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  const frontmatter = frontmatterMatch
    ? parseFrontmatterBlock(frontmatterMatch[1])
    : {};
  const body = frontmatterMatch
    ? rawContent.slice(frontmatterMatch[0].length)
    : rawContent;
  const wikilinks = [...body.matchAll(/\[\[([^\]|]+)(?:\|[^\]]+)?\]\]/g)].map(
    (match) => match[1].trim(),
  );

  return {
    absolutePath,
    relativePath: normalizeRelativePath(path.relative(vaultPath, absolutePath)),
    contentHash: createHash('sha256').update(rawContent).digest('hex'),
    frontmatter,
    body,
    wikilinks,
  };
}

function getString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function getBoolean(value: unknown): boolean | null {
  return typeof value === 'boolean' ? value : null;
}

function hasForbiddenFoods(note: ParsedKnowledgeNote): string[] {
  if (getBoolean(note.frontmatter.keto_safe_override) === true) {
    return [];
  }

  const searchableText = `${getString(note.frontmatter.title)}\n${note.body}`;
  return FORBIDDEN_FOOD_PATTERNS.filter(({ pattern }) =>
    pattern.test(searchableText),
  ).map(({ label }) => label);
}

export function validateRecipeNote(
  note: ParsedKnowledgeNote,
): RecipeValidationResult {
  const errors: string[] = [];
  const frontmatter = note.frontmatter;

  for (const field of REQUIRED_RECIPE_FIELDS) {
    const value = frontmatter[field];
    if (value === undefined || value === null || value === '') {
      errors.push(`Missing required field: ${field}`);
    }
  }

  if (frontmatter.type !== 'recipe') {
    errors.push('Recipe note must have type: recipe');
  }

  const mealType = getString(frontmatter.meal_type);
  if (mealType && !ALLOWED_MEAL_TYPES.has(mealType as RecipeMealType)) {
    errors.push(
      `meal_type must be one of: ${Array.from(ALLOWED_MEAL_TYPES).join(', ')}`,
    );
  }

  for (const field of NUMERIC_RECIPE_FIELDS) {
    if (typeof frontmatter[field] !== 'number') {
      errors.push(`Field must be numeric: ${field}`);
    }
  }

  for (const field of BOOLEAN_RECIPE_FIELDS) {
    if (typeof frontmatter[field] !== 'boolean') {
      errors.push(`Field must be boolean: ${field}`);
    }
  }

  if (!Array.isArray(frontmatter.diet) || frontmatter.diet.length === 0) {
    errors.push('diet must be a non-empty list');
  }

  if (!Array.isArray(frontmatter.supports) || frontmatter.supports.length === 0) {
    errors.push('supports must be a non-empty list');
  }

  if (frontmatter.keto_safe !== true) {
    errors.push('keto_safe must be true');
  }

  if (
    typeof frontmatter.net_carbs === 'number' &&
    frontmatter.net_carbs > 12
  ) {
    errors.push('net_carbs must be 12g or less per meal');
  }

  const forbiddenFoods = hasForbiddenFoods(note);
  if (forbiddenFoods.length > 0) {
    errors.push(`Forbidden foods detected: ${forbiddenFoods.join(', ')}`);
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

async function listMarkdownFiles(rootPath: string): Promise<string[]> {
  const entries = await fs.readdir(rootPath, { withFileTypes: true });
  const files = await Promise.all(
    entries.map(async (entry) => {
      const entryPath = path.join(rootPath, entry.name);
      if (entry.isDirectory()) return listMarkdownFiles(entryPath);
      if (entry.isFile() && entry.name.toLowerCase().endsWith('.md')) {
        return [entryPath];
      }
      return [];
    }),
  );

  return files.flat();
}

export function getDefaultVaultPath(): string {
  return path.resolve(__dirname, '..', '..', 'fixtures', 'obsidian-vault');
}

export function resolveVaultPath(): string {
  return process.env.OBSIDIAN_VAULT_PATH?.trim() || getDefaultVaultPath();
}

export async function scanKnowledgeVault(
  vaultPath = resolveVaultPath(),
): Promise<KnowledgeGraphScanResult> {
  const resolvedVaultPath = path.resolve(vaultPath);
  const markdownFiles = await listMarkdownFiles(resolvedVaultPath);
  const notes: ScannedKnowledgeNote[] = [];

  for (const filePath of markdownFiles) {
    const rawContent = await fs.readFile(filePath, 'utf8');
    const note = parseMarkdownNote(filePath, resolvedVaultPath, rawContent);
    const noteType =
      typeof note.frontmatter.type === 'string'
        ? note.frontmatter.type
        : null;

    notes.push({
      ...note,
      noteType,
      recipeValidation:
        noteType === 'recipe' ? validateRecipeNote(note) : undefined,
    });
  }

  const recipeNotes = notes.filter((note) => note.noteType === 'recipe');
  const validRecipes = recipeNotes.filter(
    (note) => note.recipeValidation?.valid,
  );

  return {
    vaultPath: resolvedVaultPath,
    totalNotes: notes.length,
    recipeCount: recipeNotes.length,
    validRecipeCount: validRecipes.length,
    invalidRecipeCount: recipeNotes.length - validRecipes.length,
    notes,
  };
}
