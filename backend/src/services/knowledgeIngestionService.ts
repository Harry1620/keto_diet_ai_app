import {
  KnowledgeGraphScanResult,
  ScannedKnowledgeNote,
  scanKnowledgeVault,
} from './knowledgeGraphService';
import {
  getMissingExtractionFields,
  MEAL_PLANNING_EXTRACTION_PROFILE,
} from './knowledgeExtractionParameters';

interface KnowledgeNoteRow {
  id: string;
  source_path: string;
}

export interface KnowledgeIngestionSummary {
  vaultPath: string;
  totalNotes: number;
  recipeCount: number;
  validRecipeCount: number;
  invalidRecipeCount: number;
  persisted: boolean;
  persistedNotes: number;
  persistedRecipes: number;
  persistedFailures: number;
  skippedReason?: string;
}

function hasSupabaseEnvironment(): boolean {
  return Boolean(
    process.env.SUPABASE_URL?.trim() &&
      process.env.SUPABASE_PUBLISHABLE_KEY?.trim() &&
      process.env.SUPABASE_SECRET_KEY?.trim(),
  );
}

function getString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function getNumber(value: unknown): number | null {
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

function toKnowledgeNoteUpsert(
  note: ScannedKnowledgeNote,
  organizationId: string | null,
) {
  const missingFields = getMissingExtractionFields(
    note.frontmatter,
    note.noteType === 'recipe'
      ? MEAL_PLANNING_EXTRACTION_PROFILE.recipeFields
      : ['type', 'title'],
  );
  return {
    organization_id: organizationId,
    source_path: note.relativePath,
    content_hash: note.contentHash,
    note_type: note.noteType,
    title: getString(note.frontmatter.title) || null,
    frontmatter: note.frontmatter,
    body: note.body,
    validation_errors: [
      ...(note.recipeValidation?.errors ?? []),
      ...missingFields.map((field) => `Missing extracted field: ${field}`),
    ],
    publication_status:
      note.noteType === 'recipe' && !note.recipeValidation?.valid
        ? 'quarantined'
        : 'published',
    extraction_confidence: 1,
    provenance: {
      source: 'obsidian_vault',
      extraction_profile_version: MEAL_PLANNING_EXTRACTION_PROFILE.version,
      extracted_fields:
        note.noteType === 'recipe'
          ? MEAL_PLANNING_EXTRACTION_PROFILE.recipeFields.filter(
              (field) => !missingFields.includes(field),
            )
          : Object.keys(note.frontmatter),
      missing_fields: missingFields,
      confidence: 1,
    },
  };
}

function toRecipeUpsert(
  note: ScannedKnowledgeNote,
  noteId: string,
  organizationId: string | null,
) {
  return {
    organization_id: organizationId,
    knowledge_note_id: noteId,
    title: getString(note.frontmatter.title),
    meal_type: getString(note.frontmatter.meal_type),
    diet: getStringArray(note.frontmatter.diet),
    supports: getStringArray(note.frontmatter.supports),
    conditions: getStringArray(note.frontmatter.conditions),
    protein: getNumber(note.frontmatter.protein),
    fat: getNumber(note.frontmatter.fat),
    net_carbs: getNumber(note.frontmatter.net_carbs),
    calories: getNumber(note.frontmatter.calories),
    fiber: getNumber(note.frontmatter.fiber),
    vegetarian: getBoolean(note.frontmatter.vegetarian),
    vegan: getBoolean(note.frontmatter.vegan),
    non_veg: getBoolean(note.frontmatter.non_veg),
    contains_dairy: getBoolean(note.frontmatter.contains_dairy),
    contains_eggs: getBoolean(note.frontmatter.contains_eggs),
    contains_meat: getBoolean(note.frontmatter.contains_meat),
    contains_seafood: getBoolean(note.frontmatter.contains_seafood),
    keto_safe: getBoolean(note.frontmatter.keto_safe),
    servings: getNumber(note.frontmatter.servings),
    prep_minutes: getNumber(note.frontmatter.prep_minutes),
    cook_minutes: getNumber(note.frontmatter.cook_minutes),
    source_path: note.relativePath,
    content_hash: note.contentHash,
    publication_status: 'published',
    extraction_confidence: 1,
    provenance: {
      source: 'obsidian_vault',
      extraction_profile_version: MEAL_PLANNING_EXTRACTION_PROFILE.version,
      extracted_fields: MEAL_PLANNING_EXTRACTION_PROFILE.recipeFields,
      missing_fields: [],
      confidence: 1,
      validation_errors: [],
    },
  };
}

function toValidationFailureUpsert(
  note: ScannedKnowledgeNote,
  organizationId: string | null,
  noteId?: string,
) {
  return {
    organization_id: organizationId,
    knowledge_note_id: noteId ?? null,
    source_path: note.relativePath,
    title: getString(note.frontmatter.title) || null,
    errors: note.recipeValidation?.errors ?? [],
    content_hash: note.contentHash,
    candidate: {
      ...note.frontmatter,
      extraction_profile_version: MEAL_PLANNING_EXTRACTION_PROFILE.version,
      extracted_fields: Object.keys(note.frontmatter),
      missing_fields: getMissingExtractionFields(
        note.frontmatter,
        MEAL_PLANNING_EXTRACTION_PROFILE.recipeFields,
      ),
      confidence: 1,
      validation_errors: note.recipeValidation?.errors ?? [],
    },
  };
}

async function persistScanResult(
  scanResult: KnowledgeGraphScanResult,
  organizationId: string | null,
): Promise<Omit<
  KnowledgeIngestionSummary,
  | 'vaultPath'
  | 'totalNotes'
  | 'recipeCount'
  | 'validRecipeCount'
  | 'invalidRecipeCount'
  | 'persisted'
>> {
  const { supabaseAdmin } = await import('../config/supabase');
  const noteRows = scanResult.notes.map((note) =>
    toKnowledgeNoteUpsert(note, organizationId),
  );
  const { data: persistedNotes, error: noteError } = await supabaseAdmin
    .from('knowledge_notes')
    .upsert(noteRows, { onConflict: 'organization_id,source_path' })
    .select('id, source_path');

  if (noteError) throw noteError;

  const noteIdByPath = new Map(
    ((persistedNotes ?? []) as KnowledgeNoteRow[]).map((note) => [
      note.source_path,
      note.id,
    ]),
  );

  const edgeRows = scanResult.notes.flatMap((note) => {
    const sourceNoteId = noteIdByPath.get(note.relativePath);
    if (!sourceNoteId) return [];

    return note.wikilinks.map((wikilink) => ({
      organization_id: organizationId,
      source_note_id: sourceNoteId,
      target_title: wikilink,
      edge_type: 'wikilink',
    }));
  });

  if (edgeRows.length > 0) {
    const { error: edgeError } = await supabaseAdmin
      .from('knowledge_edges')
      .upsert(edgeRows, { onConflict: 'source_note_id,target_title,edge_type' });
    if (edgeError) throw edgeError;
  }

  const validRecipeRows = scanResult.notes
    .filter((note) => note.noteType === 'recipe' && note.recipeValidation?.valid)
    .map((note) => {
      const noteId = noteIdByPath.get(note.relativePath);
      if (!noteId) return null;
      return toRecipeUpsert(note, noteId, organizationId);
    })
    .filter((row): row is NonNullable<typeof row> => Boolean(row));

  if (validRecipeRows.length > 0) {
    const { error: recipeError } = await supabaseAdmin
      .from('recipes')
      .upsert(validRecipeRows, {
        onConflict: 'organization_id,source_path',
      });
    if (recipeError) throw recipeError;
  }

  const invalidRecipeRows = scanResult.notes
    .filter((note) => note.noteType === 'recipe' && !note.recipeValidation?.valid)
    .map((note) =>
      toValidationFailureUpsert(
        note,
        organizationId,
        noteIdByPath.get(note.relativePath),
      ),
    );

  if (invalidRecipeRows.length > 0) {
    const { error: failureError } = await supabaseAdmin
      .from('recipe_validation_failures')
      .upsert(invalidRecipeRows, {
        onConflict: 'organization_id,source_path',
      });
    if (failureError) throw failureError;
  }

  return {
    persistedNotes: noteRows.length,
    persistedRecipes: validRecipeRows.length,
    persistedFailures: invalidRecipeRows.length,
  };
}

export async function ingestKnowledgeVault(options: {
  persist?: boolean;
  vaultPath?: string;
  organizationId?: string | null;
} = {}): Promise<KnowledgeIngestionSummary> {
  const scanResult = await scanKnowledgeVault(options.vaultPath);
  const baseSummary = {
    vaultPath: scanResult.vaultPath,
    totalNotes: scanResult.totalNotes,
    recipeCount: scanResult.recipeCount,
    validRecipeCount: scanResult.validRecipeCount,
    invalidRecipeCount: scanResult.invalidRecipeCount,
  };

  if (options.persist !== true) {
    return {
      ...baseSummary,
      persisted: false,
      persistedNotes: 0,
      persistedRecipes: 0,
      persistedFailures: 0,
      skippedReason: 'Persistence was not requested.',
    };
  }

  if (!hasSupabaseEnvironment()) {
    return {
      ...baseSummary,
      persisted: false,
      persistedNotes: 0,
      persistedRecipes: 0,
      persistedFailures: 0,
      skippedReason:
        'Supabase environment variables are missing; scan completed without database writes.',
    };
  }

  const persistedCounts = await persistScanResult(
    scanResult,
    options.organizationId?.trim() || null,
  );
  return {
    ...baseSummary,
    persisted: true,
    ...persistedCounts,
  };
}
