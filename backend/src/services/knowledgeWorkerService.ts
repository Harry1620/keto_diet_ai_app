import { createHash } from 'crypto';
import { supabaseAdmin } from '../config/supabase';
import { validateRecipeNote } from './knowledgeGraphService';
import { extractKnowledgeSource } from './knowledgeExtractionService';
import {
  structureKnowledgeDocument,
  StructuredKnowledgeDocument,
  StructuredKnowledgeRecipe,
} from './knowledgeAiService';
import { embedKnowledgeChunks } from './knowledgeEmbeddingService';
import {
  getMissingExtractionFields,
  MEAL_PLANNING_EXTRACTION_PROFILE,
} from './knowledgeExtractionParameters';
import type { KnowledgeSourceRecord } from './knowledgeSourceService';

interface IngestionJobRecord {
  id: string;
  organization_id: string;
  source_id: string;
  attempt_count: number;
  max_attempts: number;
}

export function isClaimedJobRecord(value: unknown): value is IngestionJobRecord {
  if (!value || typeof value !== 'object') return false;
  const record = value as Partial<IngestionJobRecord>;
  return (
    typeof record.id === 'string' &&
    typeof record.organization_id === 'string' &&
    typeof record.source_id === 'string'
  );
}

async function updateJob(
  jobId: string,
  values: Record<string, unknown>,
): Promise<void> {
  const { error } = await supabaseAdmin
    .from('ingestion_jobs')
    .update(values)
    .eq('id', jobId);
  if (error) throw error;
}

async function addEvent(
  job: IngestionJobRecord,
  stage: string,
  message: string,
  level: 'info' | 'warning' | 'error' = 'info',
  details: Record<string, unknown> = {},
): Promise<void> {
  const { error } = await supabaseAdmin.from('ingestion_job_events').insert({
    job_id: job.id,
    organization_id: job.organization_id,
    level,
    stage,
    message,
    details,
  });
  if (error) throw error;
}

function slug(value: string): string {
  return value
    .replace(/[^a-z0-9]+/gi, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 70) || 'untitled';
}

function yamlList(values: string[]): string {
  return values.length
    ? `\n${values.map((value) => `  - ${JSON.stringify(value)}`).join('\n')}`
    : ' []';
}

function buildRecipeMarkdown(
  recipe: StructuredKnowledgeRecipe,
  status: 'published' | 'quarantined',
): string {
  return [
    '---',
    'type: recipe',
    `title: ${JSON.stringify(recipe.title)}`,
    `meal_type: ${recipe.meal_type}`,
    `diet:${yamlList(recipe.diet)}`,
    `supports:${yamlList(recipe.supports)}`,
    `conditions:${yamlList(recipe.conditions)}`,
    `foods:${yamlList(recipe.foods)}`,
    `protein: ${recipe.protein}`,
    `fat: ${recipe.fat}`,
    `net_carbs: ${recipe.net_carbs}`,
    `calories: ${recipe.calories}`,
    `vegetarian: ${recipe.vegetarian}`,
    `vegan: ${recipe.vegan}`,
    `non_veg: ${recipe.non_veg}`,
    `contains_dairy: ${recipe.contains_dairy}`,
    `contains_eggs: ${recipe.contains_eggs}`,
    `contains_meat: ${recipe.contains_meat}`,
    `contains_seafood: ${recipe.contains_seafood}`,
    `keto_safe: ${recipe.keto_safe}`,
    `review_status: ${status}`,
    'origin: imported',
    '---',
    '',
    `# ${recipe.title}`,
    '',
    '## Ingredients',
    ...recipe.ingredients.map(
      (ingredient) => `- ${ingredient.quantity} ${ingredient.item}`.trim(),
    ),
    '',
    '## Instructions',
    ...recipe.instructions.map((instruction, index) => `${index + 1}. ${instruction}`),
  ].join('\n');
}

function documentCategory(type: StructuredKnowledgeDocument['type']): string {
  const categories: Record<StructuredKnowledgeDocument['type'], string> = {
    recipe: 'Recipe Notes',
    clinical_note: 'Clinical Nutrition Notes',
    research: 'Research',
    blog: 'Articles',
    youtube_summary: 'YouTube Summaries',
  };
  return categories[type];
}

function buildDocumentMarkdown(document: StructuredKnowledgeDocument): string {
  return [
    '---',
    `type: ${document.type}`,
    `title: ${JSON.stringify(document.title)}`,
    `topics:${yamlList(document.topics)}`,
    `supports:${yamlList(document.supports)}`,
    `confidence: ${document.confidence}`,
    '---',
    '',
    `# ${document.title}`,
    '',
    document.summary,
  ].join('\n');
}

async function upsertVaultMarkdown(input: {
  organizationId: string;
  sourceId: string;
  noteId: string;
  relativePath: string;
  category: string;
  title: string;
  markdown: string;
  status: 'published' | 'quarantined';
  userId: string;
}): Promise<void> {
  const storagePath = `${input.organizationId}/${input.relativePath}`;
  const contentHash = createHash('sha256').update(input.markdown).digest('hex');
  const { error: uploadError } = await supabaseAdmin.storage
    .from('organization-vaults')
    .upload(storagePath, Buffer.from(input.markdown), {
      contentType: 'text/markdown; charset=utf-8',
      upsert: true,
    });
  if (uploadError) throw uploadError;
  const { error } = await supabaseAdmin
    .from('organization_vault_files')
    .upsert(
      {
        organization_id: input.organizationId,
        source_id: input.sourceId,
        knowledge_note_id: input.noteId,
        storage_path: storagePath,
        category: input.category,
        title: input.title,
        content_hash: contentHash,
        publication_status: input.status,
        created_by: input.userId,
        updated_by: input.userId,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'organization_id,storage_path' },
    );
  if (error) throw error;
}

async function persistDocument(input: {
  job: IngestionJobRecord;
  source: KnowledgeSourceRecord;
  documentIndex: number;
  document: Awaited<ReturnType<typeof structureKnowledgeDocument>>['document'];
  sourcePath: string;
  sourceUrl: string | null;
  rawText: string;
}): Promise<{
  recipes: number;
  quarantined: number;
  embeddingTokens: number;
}> {
  const category = documentCategory(input.document.type);
  const notePath = `${category}/${input.source.id}-${input.documentIndex}-${slug(input.document.title)}.md`;
  const noteMarkdown = buildDocumentMarkdown(input.document);
  const contentHash = createHash('sha256').update(noteMarkdown).digest('hex');
  const missingFields = getMissingExtractionFields(
    input.document as unknown as Record<string, unknown>,
    MEAL_PLANNING_EXTRACTION_PROFILE.requiredDocumentFields,
  );
  const extractedFields =
    MEAL_PLANNING_EXTRACTION_PROFILE.requiredDocumentFields.filter(
      (field) => !missingFields.includes(field),
    );
  const noteStatus =
    input.document.confidence >=
    MEAL_PLANNING_EXTRACTION_PROFILE.confidenceThresholds.autoPublishNote
      ? 'published'
      : 'quarantined';
  const { data: note, error: noteError } = await supabaseAdmin
    .from('knowledge_notes')
    .upsert(
      {
        organization_id: input.job.organization_id,
        source_id: input.source.id,
        source_path: notePath,
        content_hash: contentHash,
        note_type: input.document.type,
        title: input.document.title,
        frontmatter: {
          type: input.document.type,
          topics: input.document.topics,
          supports: input.document.supports,
        },
        body: noteMarkdown,
        validation_errors: missingFields.map(
          (field) => `Missing extracted document field: ${field}`,
        ),
        publication_status: noteStatus,
        extraction_confidence: input.document.confidence,
        provenance: {
          sourceUrl: input.sourceUrl,
          source_path: input.sourcePath,
          raw_source_hash: createHash('sha256').update(input.rawText).digest('hex'),
          extraction_profile_version:
            MEAL_PLANNING_EXTRACTION_PROFILE.version,
          extracted_fields: extractedFields,
          missing_fields: missingFields,
          confidence: input.document.confidence,
        },
      },
      { onConflict: 'organization_id,source_path' },
    )
    .select('id')
    .single();
  if (noteError) throw noteError;
  await upsertVaultMarkdown({
    organizationId: input.job.organization_id,
    sourceId: input.source.id,
    noteId: note.id,
    relativePath: notePath,
    category,
    title: input.document.title,
    markdown: noteMarkdown,
    status: noteStatus,
    userId: input.source.created_by,
  });

  const chunkContents =
    input.document.summary
      .match(/[\s\S]{1,1800}(?:\s|$)/g)
      ?.map((content) => content.trim()) ?? [];
  const embeddingResult = await embedKnowledgeChunks(chunkContents);
  await updateJob(input.job.id, { stage: 'embedding' });
  const chunks = chunkContents.map((content, chunkIndex) => ({
      organization_id: input.job.organization_id,
      note_id: note.id,
      chunk_index: chunkIndex,
      content,
      token_count: Math.ceil(content.length / 4),
      embedding: embeddingResult.embeddings[chunkIndex] ?? [],
      metadata: {
        source_id: input.source.id,
        extraction_profile_version:
          MEAL_PLANNING_EXTRACTION_PROFILE.version,
      },
    }));
  if (chunks.length > 0) {
    const { error } = await supabaseAdmin
      .from('knowledge_chunks')
      .upsert(chunks, { onConflict: 'note_id,chunk_index' });
    if (error) throw error;
  }

  let publishedRecipes = 0;
  let quarantinedRecipes = 0;
  await updateJob(input.job.id, { stage: 'persisting' });
  for (const [recipeIndex, recipe] of input.document.recipes.entries()) {
    const mealFolders = {
      breakfast: 'Breakfast',
      lunch: 'Lunch',
      snack: 'Snacks',
      dinner: 'Dinner',
    } as const;
    const baseFilename = `${input.source.id}-${input.documentIndex}-${recipeIndex}-${slug(recipe.title)}.md`;
    const provisionalBody = buildRecipeMarkdown(recipe, 'quarantined');
    const parsed = {
      absolutePath: '',
      relativePath: `${notePath}/recipe-${recipeIndex}`,
      contentHash: createHash('sha256').update(provisionalBody).digest('hex'),
      frontmatter: {
        type: 'recipe',
        ...recipe,
      } as unknown as Record<string, unknown>,
      body: provisionalBody,
      wikilinks: [],
    };
    const validation = validateRecipeNote(parsed);
    const publish =
      validation.valid &&
      recipe.confidence >=
        MEAL_PLANNING_EXTRACTION_PROFILE.confidenceThresholds
          .autoPublishRecipe &&
      recipe.keto_safe;
    const sourcePath = publish
      ? `Recipes/${mealFolders[recipe.meal_type]}/${baseFilename}`
      : `Draft Recipes/${baseFilename}`;
    const recipeBody = buildRecipeMarkdown(
      recipe,
      publish ? 'published' : 'quarantined',
    );
    parsed.relativePath = sourcePath;
    parsed.body = recipeBody;
    parsed.contentHash = createHash('sha256').update(recipeBody).digest('hex');

    if (publish) {
      const { error } = await supabaseAdmin.from('recipes').upsert(
        {
          knowledge_note_id: note.id,
          organization_id: input.job.organization_id,
          source_id: input.source.id,
          title: recipe.title,
          meal_type: recipe.meal_type,
          diet: recipe.diet,
          supports: recipe.supports,
          conditions: recipe.conditions,
          protein: recipe.protein,
          fat: recipe.fat,
          net_carbs: recipe.net_carbs,
          calories: recipe.calories,
          vegetarian: recipe.vegetarian,
          vegan: recipe.vegan,
          non_veg: recipe.non_veg,
          contains_dairy: recipe.contains_dairy,
          contains_eggs: recipe.contains_eggs,
          contains_meat: recipe.contains_meat,
          contains_seafood: recipe.contains_seafood,
          keto_safe: recipe.keto_safe,
          servings: recipe.servings,
          source_path: sourcePath,
          content_hash: parsed.contentHash,
          publication_status: 'published',
          extraction_confidence: recipe.confidence,
          foods: recipe.foods,
          ingredients: recipe.ingredients,
          instructions: recipe.instructions,
          provenance: {
            sourceUrl: input.sourceUrl,
            extraction_profile_version:
              MEAL_PLANNING_EXTRACTION_PROFILE.version,
            extracted_fields:
              MEAL_PLANNING_EXTRACTION_PROFILE.recipeFields,
            missing_fields: [],
            confidence: recipe.confidence,
            validation_errors: [],
          },
        },
        { onConflict: 'organization_id,source_path' },
      );
      if (error) throw error;
      await upsertVaultMarkdown({
        organizationId: input.job.organization_id,
        sourceId: input.source.id,
        noteId: note.id,
        relativePath: sourcePath,
        category: `Recipes/${mealFolders[recipe.meal_type]}`,
        title: recipe.title,
        markdown: recipeBody,
        status: 'published',
        userId: input.source.created_by,
      });
      publishedRecipes += 1;
    } else {
      const errors = validation.errors.length
        ? validation.errors
        : ['Recipe extraction confidence is below 0.85.'];
      const { error } = await supabaseAdmin
        .from('recipe_validation_failures')
        .upsert(
          {
            knowledge_note_id: note.id,
            organization_id: input.job.organization_id,
            source_id: input.source.id,
            source_path: sourcePath,
            title: recipe.title,
            errors,
            content_hash: parsed.contentHash,
            candidate: {
              ...recipe,
              extraction_profile_version:
                MEAL_PLANNING_EXTRACTION_PROFILE.version,
              extracted_fields:
                MEAL_PLANNING_EXTRACTION_PROFILE.recipeFields,
              missing_fields: [],
              confidence: recipe.confidence,
              validation_errors: errors,
            },
          },
          { onConflict: 'organization_id,source_path' },
        );
      if (error) throw error;
      await upsertVaultMarkdown({
        organizationId: input.job.organization_id,
        sourceId: input.source.id,
        noteId: note.id,
        relativePath: sourcePath,
        category: 'Draft Recipes',
        title: recipe.title,
        markdown: recipeBody,
        status: 'quarantined',
        userId: input.source.created_by,
      });
      quarantinedRecipes += 1;
    }
  }
  const edgeTargets = [
    ...input.document.topics,
    ...input.document.supports,
  ].filter(Boolean);
  if (edgeTargets.length > 0) {
    const { error } = await supabaseAdmin.from('knowledge_edges').upsert(
      [...new Set(edgeTargets)].map((targetTitle) => ({
        organization_id: input.job.organization_id,
        source_note_id: note.id,
        target_title: targetTitle,
        edge_type: 'semantic_topic',
      })),
      { onConflict: 'source_note_id,target_title,edge_type' },
    );
    if (error) throw error;
  }

  return {
    recipes: publishedRecipes,
    quarantined: quarantinedRecipes,
    embeddingTokens: embeddingResult.usage.totalTokens,
  };
}

export async function processKnowledgeJob(job: IngestionJobRecord): Promise<void> {
  const { data: source, error: sourceError } = await supabaseAdmin
    .from('knowledge_sources')
    .select('*')
    .eq('id', job.source_id)
    .eq('organization_id', job.organization_id)
    .single();
  if (sourceError) throw sourceError;

  await supabaseAdmin
    .from('knowledge_sources')
    .update({ status: 'processing', error_message: null })
    .eq('id', source.id);
  await addEvent(job, 'extracting', 'Extracting source content.');
  await updateJob(job.id, { stage: 'extracting', progress: 10 });

  const documents = await extractKnowledgeSource(source as KnowledgeSourceRecord);
  if (documents.length === 0) throw new Error('No usable content was extracted.');

  let recipes = 0;
  let quarantined = 0;
  let aiInputTokens = 0;
  let aiOutputTokens = 0;
  let embeddingTokens = 0;
  for (const [index, document] of documents.entries()) {
    await updateJob(job.id, {
      stage: 'structuring',
      progress: 10 + Math.round((index / documents.length) * 80),
    });
    const structured = await structureKnowledgeDocument(document);
    await updateJob(job.id, { stage: 'validating' });
    await addEvent(job, 'validating', 'Validating extracted meal-planning fields.');
    aiInputTokens += structured.usage.inputTokens;
    aiOutputTokens += structured.usage.outputTokens;
    const counts = await persistDocument({
      job,
      source: source as KnowledgeSourceRecord,
      documentIndex: index,
      document: structured.document,
      sourcePath: document.sourcePath,
      sourceUrl: document.sourceUrl,
      rawText: document.text,
    });
    recipes += counts.recipes;
    quarantined += counts.quarantined;
    embeddingTokens += counts.embeddingTokens;
  }

  const status = quarantined > 0 ? 'partial' : 'ready';
  await supabaseAdmin
    .from('knowledge_sources')
    .update({
      status,
      last_ingested_at: new Date().toISOString(),
      extraction_metadata: {
        extraction_profile_version:
          MEAL_PLANNING_EXTRACTION_PROFILE.version,
        extracted_fields:
          MEAL_PLANNING_EXTRACTION_PROFILE.requiredDocumentFields,
        missing_fields: [],
        confidence: null,
        validation_errors: [],
        documents: documents.length,
        publishedRecipes: recipes,
        quarantinedRecipes: quarantined,
        usage: {
          aiInputTokens,
          aiOutputTokens,
          embeddingTokens,
        },
      },
    })
    .eq('id', source.id);
  await updateJob(job.id, {
    status: 'completed',
    stage: 'completed',
    progress: 100,
    completed_at: new Date().toISOString(),
    result: {
      documents: documents.length,
      recipes,
      quarantined,
      extraction_profile_version:
        MEAL_PLANNING_EXTRACTION_PROFILE.version,
    },
    usage_metadata: {
      extraction_profile_version:
        MEAL_PLANNING_EXTRACTION_PROFILE.version,
      aiInputTokens,
      aiOutputTokens,
      embeddingTokens,
    },
  });
  await addEvent(job, 'completed', 'Knowledge source ingestion completed.', 'info', {
    documents: documents.length,
    recipes,
    quarantined,
    aiInputTokens,
    aiOutputTokens,
    embeddingTokens,
  });
}

export async function failKnowledgeJob(
  job: IngestionJobRecord,
  error: unknown,
): Promise<void> {
  const message = error instanceof Error ? error.message : 'Unknown ingestion error';
  const retry = job.attempt_count < job.max_attempts;
  await updateJob(job.id, {
    status: retry ? 'queued' : 'failed',
    stage: retry ? 'retry_scheduled' : 'failed',
    error_message: message,
    available_at: retry
      ? new Date(Date.now() + 30_000 * 2 ** Math.max(0, job.attempt_count - 1)).toISOString()
      : new Date().toISOString(),
    completed_at: retry ? null : new Date().toISOString(),
  });
  await supabaseAdmin
    .from('knowledge_sources')
    .update({ status: retry ? 'queued' : 'failed', error_message: message })
    .eq('id', job.source_id);
  await addEvent(
    job,
    retry ? 'retry_scheduled' : 'failed',
    message,
    'error',
  );
}

export async function claimKnowledgeJob(
  workerName: string,
): Promise<IngestionJobRecord | null> {
  const { data, error } = await supabaseAdmin.rpc('claim_ingestion_job', {
    worker_name: workerName,
  });
  if (error) throw error;
  return isClaimedJobRecord(data) ? data : null;
}
