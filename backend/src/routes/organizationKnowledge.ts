import { createHash } from 'crypto';
import { Router } from 'express';
import multer from 'multer';
import { requireTenant } from '../middleware/tenant';
import {
  createKnowledgeSource,
  detectKnowledgeSourceType,
  KnowledgeSourceType,
  listKnowledgeSources,
  queueKnowledgeSourceRetry,
  softDeleteKnowledgeSource,
  UnsupportedKnowledgeUrlError,
} from '../services/knowledgeSourceService';
import { supabaseAdmin } from '../config/supabase';
import { validateRecipeNote } from '../services/knowledgeGraphService';
import {
  decodeTimestampCursor,
  pageFromRows,
  parsePaginationLimit,
} from '../services/cursorPagination';
import type { CanonicalDietType } from '../types/ketoPlanning';
import { getOrganizationRecipeCoverage } from '../services/recipeCoverageService';
import {
  AiRecipeCoverageJobError,
  queueAiRecipeCoverageJob,
} from '../services/aiRecipeCoverageJobService';
import { VaultUnavailableError } from '../services/recipeRepository';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => {
    const allowed = new Set([
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ]);
    if (allowed.has(file.mimetype)) {
      callback(null, true);
      return;
    }
    callback(new Error('Only PDF and DOCX knowledge files are supported.'));
  },
});

const SOURCE_TYPES = new Set<KnowledgeSourceType>([
  'website',
  'article',
  'youtube_video',
  'youtube_channel',
  'pdf',
  'docx',
  'recipe_book',
]);

const KNOWLEDGE_MODES = new Set([
  'default_only',
  'custom_plus_default',
  'custom_only',
]);
const CANONICAL_DIETS = new Set<CanonicalDietType>([
  'keto_vegetarian',
  'keto_vegan',
  'keto_non_vegetarian',
]);

const AI_RECIPE_EDITABLE_FIELDS = new Set([
  'title', 'meal_type', 'diet', 'supports', 'conditions', 'foods',
  'protein', 'fat', 'net_carbs', 'calories', 'fiber', 'vegetarian',
  'vegan', 'non_veg', 'contains_dairy', 'contains_eggs', 'contains_meat',
  'contains_seafood', 'keto_safe', 'servings', 'ingredients',
  'instructions', 'portion_text',
]);

function recipeValidationCandidate(recipe: Record<string, unknown>) {
  return {
    absolutePath: '',
    relativePath: String(recipe.source_path),
    contentHash: String(recipe.content_hash),
    frontmatter: {
      type: 'recipe',
      title: recipe.title,
      meal_type: recipe.meal_type,
      diet: recipe.diet,
      supports: recipe.supports,
      conditions: recipe.conditions,
      protein: Number(recipe.protein),
      fat: Number(recipe.fat),
      net_carbs: Number(recipe.net_carbs),
      calories: Number(recipe.calories),
      vegetarian: recipe.vegetarian,
      vegan: recipe.vegan,
      non_veg: recipe.non_veg,
      contains_dairy: recipe.contains_dairy,
      contains_eggs: recipe.contains_eggs,
      contains_meat: recipe.contains_meat,
      contains_seafood: recipe.contains_seafood,
      keto_safe: recipe.keto_safe,
    },
    body: `# ${String(recipe.title)}\n\n${JSON.stringify(recipe.ingredients ?? [])}`,
    wikilinks: [],
  };
}

function aiRecipeMarkdown(
  recipe: Record<string, unknown>,
  reviewStatus: 'draft' | 'published' = 'draft',
): string {
  const yamlList = (value: unknown) => {
    const values = Array.isArray(value) ? value.map(String) : [];
    return values.length
      ? `\n${values.map((item) => `  - ${JSON.stringify(item)}`).join('\n')}`
      : ' []';
  };
  const ingredients = Array.isArray(recipe.ingredients)
    ? recipe.ingredients as Array<Record<string, unknown>>
    : [];
  const instructions = Array.isArray(recipe.instructions)
    ? recipe.instructions.map(String)
    : [];
  const provenance =
    recipe.provenance && typeof recipe.provenance === 'object'
      ? recipe.provenance as Record<string, unknown>
      : {};

  return [
    '---',
    'type: recipe',
    `title: ${JSON.stringify(String(recipe.title ?? 'Untitled recipe'))}`,
    `meal_type: ${String(recipe.meal_type ?? '')}`,
    `diet:${yamlList(recipe.diet)}`,
    `supports:${yamlList(recipe.supports)}`,
    `conditions:${yamlList(recipe.conditions)}`,
    `foods:${yamlList(recipe.foods)}`,
    `protein: ${Number(recipe.protein ?? 0)}`,
    `fat: ${Number(recipe.fat ?? 0)}`,
    `net_carbs: ${Number(recipe.net_carbs ?? 0)}`,
    `calories: ${Number(recipe.calories ?? 0)}`,
    `vegetarian: ${Boolean(recipe.vegetarian)}`,
    `vegan: ${Boolean(recipe.vegan)}`,
    `non_veg: ${Boolean(recipe.non_veg)}`,
    `contains_dairy: ${Boolean(recipe.contains_dairy)}`,
    `contains_eggs: ${Boolean(recipe.contains_eggs)}`,
    `contains_meat: ${Boolean(recipe.contains_meat)}`,
    `contains_seafood: ${Boolean(recipe.contains_seafood)}`,
    `keto_safe: ${Boolean(recipe.keto_safe)}`,
    `review_status: ${reviewStatus}`,
    'origin: ai_generated',
    `claude_model: ${JSON.stringify(String(provenance.model ?? 'unknown'))}`,
    `prompt_version: ${String(provenance.prompt_version ?? 'dual-plan-v1')}`,
    `generation_group_id: ${String(recipe.generation_group_id ?? '')}`,
    `plan_id: ${String(provenance.plan_id ?? '')}`,
    `confidence: ${Number(recipe.extraction_confidence ?? 0)}`,
    '---',
    '',
    `# ${String(recipe.title ?? 'Untitled recipe')}`,
    '',
    '## Ingredients',
    ...ingredients.map((item) =>
      `- ${String(item.quantity ?? '').trim()} ${String(item.item ?? '').trim()}`.trim(),
    ),
    '',
    '## Instructions',
    ...instructions.map((step, index) => `${index + 1}. ${step}`),
  ].join('\n');
}

router.get(
  '/organizations/:organizationId/knowledge/settings',
  ...requireTenant({ permission: 'ai_knowledge:manage' }),
  async (req, res) => {
    try {
      const { data, error } = await supabaseAdmin
        .from('organizations')
        .select('id, knowledge_mode')
        .eq('id', req.params.organizationId)
        .single();
      if (error) throw error;
      res.json(data);
    } catch (_error) {
      res.status(500).json({ error: 'Unable to load knowledge settings.' });
    }
  },
);

router.get(
  '/organizations/:organizationId/knowledge/sources',
  ...requireTenant({ permission: 'ai_knowledge:manage' }),
  async (req, res) => {
    try {
      res.json(
        await listKnowledgeSources(req.params.organizationId, {
          limit: req.query.limit,
          cursor: req.query.cursor,
        }),
      );
    } catch (error) {
      console.error('Knowledge source list failed:', error);
      res.status(500).json({ error: 'Unable to load knowledge sources.' });
    }
  },
);

router.post(
  '/organizations/:organizationId/knowledge/sources',
  ...requireTenant({ permission: 'ai_knowledge:manage' }),
  upload.single('file'),
  async (req, res) => {
    try {
      const organizationId = req.params.organizationId;
      const requestedSourceType = String(
        req.body.source_type ?? (req.body.source_url ? 'auto' : ''),
      );
      const sourceType =
        requestedSourceType === 'auto' && req.body.source_url
          ? detectKnowledgeSourceType(String(req.body.source_url))
          : requestedSourceType as KnowledgeSourceType;
      if (!SOURCE_TYPES.has(sourceType)) {
        res.status(400).json({ error: 'Unsupported knowledge source type.' });
        return;
      }
      const name = String(req.body.name ?? req.file?.originalname ?? '').trim();
      if (!name) {
        res.status(400).json({ error: 'Knowledge source name is required.' });
        return;
      }

      const created = await createKnowledgeSource({
        organizationId,
        userId: req.user!.id,
        sourceType,
        name,
        sourceUrl: req.body.source_url,
        file: req.file,
      });
      res.status(202).json({
        source: created.source,
        job_id: created.jobId,
        detected_source_type: sourceType,
      });
    } catch (error) {
      console.error('Knowledge source creation failed:', error);
      res.status(400).json({
        error:
          error instanceof Error
            ? error.message
            : 'Unable to create knowledge source.',
        ...(error instanceof UnsupportedKnowledgeUrlError
          ? { code: error.code }
          : {}),
      });
    }
  },
);

router.get(
  '/organizations/:organizationId/knowledge/sources/:sourceId',
  ...requireTenant({ permission: 'ai_knowledge:manage' }),
  async (req, res) => {
    try {
      const jobsLimit = parsePaginationLimit(req.query.limit);
      const jobsCursor = decodeTimestampCursor(req.query.cursor);
      let jobsQuery = supabaseAdmin
        .from('ingestion_jobs')
        .select('*')
        .eq('source_id', req.params.sourceId)
        .eq('organization_id', req.params.organizationId)
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .limit(jobsLimit + 1);
      if (jobsCursor) {
        jobsQuery = jobsQuery.or(
          `created_at.lt.${jobsCursor.timestamp},and(created_at.eq.${jobsCursor.timestamp},id.lt.${jobsCursor.id})`,
        );
      }

      const [sourceResult, jobsResult] = await Promise.all([
        supabaseAdmin
          .from('knowledge_sources')
          .select('*')
          .eq('id', req.params.sourceId)
          .eq('organization_id', req.params.organizationId)
          .maybeSingle(),
        jobsQuery,
      ]);
      if (sourceResult.error) throw sourceResult.error;
      if (jobsResult.error) throw jobsResult.error;
      if (!sourceResult.data) {
        res.status(404).json({ error: 'Knowledge source not found.' });
        return;
      }
      res.json({
        ...sourceResult.data,
        jobs: pageFromRows(
          (jobsResult.data ?? []) as Record<string, unknown>[],
          jobsLimit,
          'created_at',
        ),
      });
    } catch (error) {
      console.error('Knowledge source lookup failed:', error);
      res.status(500).json({ error: 'Unable to load knowledge source.' });
    }
  },
);

router.post(
  '/organizations/:organizationId/knowledge/sources/:sourceId/retry',
  ...requireTenant({ permission: 'ai_knowledge:manage' }),
  async (req, res) => {
    try {
      const jobId = await queueKnowledgeSourceRetry({
        organizationId: req.params.organizationId,
        sourceId: req.params.sourceId,
        userId: req.user!.id,
      });
      res.status(202).json({ job_id: jobId });
    } catch (error) {
      res.status(400).json({
        error: error instanceof Error ? error.message : 'Unable to retry source.',
      });
    }
  },
);

router.delete(
  '/organizations/:organizationId/knowledge/sources/:sourceId',
  ...requireTenant({ permission: 'ai_knowledge:manage' }),
  async (req, res) => {
    try {
      await softDeleteKnowledgeSource({
        organizationId: req.params.organizationId,
        sourceId: req.params.sourceId,
      });
      res.status(204).send();
    } catch (error) {
      res.status(400).json({
        error: error instanceof Error ? error.message : 'Unable to delete source.',
      });
    }
  },
);

router.get(
  '/organizations/:organizationId/knowledge/jobs/:jobId',
  ...requireTenant({ permission: 'ai_knowledge:manage' }),
  async (req, res) => {
    try {
      const eventsLimit = parsePaginationLimit(req.query.limit);
      const eventsCursor = decodeTimestampCursor(req.query.cursor);
      let eventsQuery = supabaseAdmin
        .from('ingestion_job_events')
        .select('*')
        .eq('job_id', req.params.jobId)
        .eq('organization_id', req.params.organizationId)
        .order('created_at', { ascending: true })
        .order('id', { ascending: true })
        .limit(eventsLimit + 1);
      if (eventsCursor) {
        eventsQuery = eventsQuery.or(
          `created_at.gt.${eventsCursor.timestamp},and(created_at.eq.${eventsCursor.timestamp},id.gt.${eventsCursor.id})`,
        );
      }

      const [jobResult, eventsResult] = await Promise.all([
        supabaseAdmin
          .from('ingestion_jobs')
          .select('*')
          .eq('id', req.params.jobId)
          .eq('organization_id', req.params.organizationId)
          .maybeSingle(),
        eventsQuery,
      ]);
      if (jobResult.error) throw jobResult.error;
      if (eventsResult.error) throw eventsResult.error;
      if (!jobResult.data) {
        res.status(404).json({ error: 'Ingestion job not found.' });
        return;
      }
      res.json({
        ...jobResult.data,
        events: pageFromRows(
          (eventsResult.data ?? []) as Record<string, unknown>[],
          eventsLimit,
          'created_at',
        ),
      });
    } catch (_error) {
      res.status(500).json({ error: 'Unable to load ingestion job.' });
    }
  },
);

router.get(
  '/organizations/:organizationId/knowledge/notes',
  ...requireTenant({ permission: 'ai_knowledge:manage' }),
  async (req, res) => {
    try {
      const limit = parsePaginationLimit(req.query.limit);
      const cursor = decodeTimestampCursor(req.query.cursor);
      let query = supabaseAdmin
        .from('knowledge_notes')
        .select(
          'id, source_id, note_type, title, publication_status, extraction_confidence, validation_errors, updated_at',
        )
        .eq('organization_id', req.params.organizationId)
        .order('updated_at', { ascending: false })
        .order('id', { ascending: false })
        .limit(limit + 1);
      if (typeof req.query.status === 'string') {
        query = query.eq('publication_status', req.query.status);
      }
      if (cursor) {
        query = query.or(
          `updated_at.lt.${cursor.timestamp},and(updated_at.eq.${cursor.timestamp},id.lt.${cursor.id})`,
        );
      }
      const { data, error } = await query;
      if (error) throw error;
      res.json(
        pageFromRows(
          (data ?? []) as Record<string, unknown>[],
          limit,
          'updated_at',
        ),
      );
    } catch (_error) {
      res.status(500).json({ error: 'Unable to load knowledge notes.' });
    }
  },
);

router.get(
  '/organizations/:organizationId/knowledge/recipe-failures',
  ...requireTenant({ permission: 'ai_knowledge:manage' }),
  async (req, res) => {
    try {
      const limit = parsePaginationLimit(req.query.limit);
      const cursor = decodeTimestampCursor(req.query.cursor);
      let query = supabaseAdmin
        .from('recipe_validation_failures')
        .select(
          'id, knowledge_note_id, source_id, source_path, title, errors, candidate, created_at',
        )
        .eq('organization_id', req.params.organizationId)
        .is('resolved_at', null)
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .limit(limit + 1);
      if (cursor) {
        query = query.or(
          `created_at.lt.${cursor.timestamp},and(created_at.eq.${cursor.timestamp},id.lt.${cursor.id})`,
        );
      }
      const { data, error } = await query;
      if (error) throw error;
      res.json(
        pageFromRows(
          (data ?? []) as Record<string, unknown>[],
          limit,
          'created_at',
        ),
      );
    } catch (_error) {
      res.status(500).json({ error: 'Unable to load recipe review queue.' });
    }
  },
);

router.post(
  '/organizations/:organizationId/knowledge/recipe-failures/:failureId/publish',
  ...requireTenant({ permission: 'ai_knowledge:manage' }),
  async (req, res) => {
    try {
      const { data: failure, error: failureError } = await supabaseAdmin
        .from('recipe_validation_failures')
        .select('*')
        .eq('id', req.params.failureId)
        .eq('organization_id', req.params.organizationId)
        .is('resolved_at', null)
        .maybeSingle();
      if (failureError) throw failureError;
      if (!failure) {
        res.status(404).json({ error: 'Recipe candidate not found.' });
        return;
      }

      const candidate = failure.candidate as Record<string, unknown>;
      const validation = validateRecipeNote({
        absolutePath: '',
        relativePath: failure.source_path,
        contentHash: failure.content_hash,
        frontmatter: { type: 'recipe', ...candidate },
        body: JSON.stringify(candidate.ingredients ?? []),
        wikilinks: [],
      });
      if (!validation.valid) {
        res.status(409).json({
          error: 'This recipe still fails keto validation.',
          validation_errors: validation.errors,
        });
        return;
      }

      const { data: recipe, error: recipeError } = await supabaseAdmin
        .from('recipes')
        .upsert(
          {
            knowledge_note_id: failure.knowledge_note_id,
            organization_id: req.params.organizationId,
            source_id: failure.source_id,
            title: candidate.title,
            meal_type: candidate.meal_type,
            diet: candidate.diet,
            supports: candidate.supports,
            conditions: candidate.conditions,
            protein: candidate.protein,
            fat: candidate.fat,
            net_carbs: candidate.net_carbs,
            calories: candidate.calories,
            vegetarian: candidate.vegetarian,
            vegan: candidate.vegan,
            non_veg: candidate.non_veg,
            contains_dairy: candidate.contains_dairy,
            contains_eggs: candidate.contains_eggs,
            contains_meat: candidate.contains_meat,
            contains_seafood: candidate.contains_seafood,
            keto_safe: candidate.keto_safe,
            servings: candidate.servings,
            source_path: failure.source_path,
            content_hash: failure.content_hash,
            publication_status: 'published',
            extraction_confidence: candidate.confidence,
            foods: candidate.foods,
            ingredients: candidate.ingredients,
            instructions: candidate.instructions,
            provenance: {
              manually_published_by: req.user!.id,
              validation_failure_id: failure.id,
            },
          },
          { onConflict: 'organization_id,source_path' },
        )
        .select('id')
        .single();
      if (recipeError) throw recipeError;

      const { data: vaultFile, error: vaultLookupError } = await supabaseAdmin
        .from('organization_vault_files')
        .select('*')
        .eq('organization_id', req.params.organizationId)
        .eq('source_id', failure.source_id)
        .eq('content_hash', failure.content_hash)
        .maybeSingle();
      if (vaultLookupError) throw vaultLookupError;
      if (vaultFile) {
        const mealFolders: Record<string, string> = {
          breakfast: 'Breakfast', lunch: 'Lunch', snack: 'Snacks', dinner: 'Dinner',
        };
        const filename = String(vaultFile.storage_path).split('/').pop();
        const relativePath = `Recipes/${mealFolders[String(candidate.meal_type)]}/${filename}`;
        const destination = `${req.params.organizationId}/${relativePath}`;
        const { data: storedMarkdown, error: downloadError } =
          await supabaseAdmin.storage
            .from('organization-vaults')
            .download(vaultFile.storage_path);
        if (downloadError) throw downloadError;
        const markdown = (await storedMarkdown.text()).replace(
          'review_status: quarantined',
          'review_status: published',
        );
        const contentHash = createHash('sha256').update(markdown).digest('hex');
        const { error: moveError } = await supabaseAdmin.storage
          .from('organization-vaults')
          .move(vaultFile.storage_path, destination);
        if (moveError) throw moveError;
        const { error: uploadError } = await supabaseAdmin.storage
          .from('organization-vaults')
          .upload(destination, Buffer.from(markdown), {
            contentType: 'text/markdown; charset=utf-8',
            upsert: true,
          });
        if (uploadError) throw uploadError;
        const vaultSync = await Promise.all([
          supabaseAdmin
            .from('organization_vault_files')
            .update({
              storage_path: destination,
              category: `Recipes/${mealFolders[String(candidate.meal_type)]}`,
              publication_status: 'published',
              content_hash: contentHash,
              version: Number(vaultFile.version) + 1,
              updated_by: req.user!.id,
            })
            .eq('id', vaultFile.id),
          supabaseAdmin
            .from('recipes')
            .update({ source_path: relativePath, content_hash: contentHash })
            .eq('id', recipe.id),
        ]);
        const vaultSyncError = vaultSync.find((result) => result.error)?.error;
        if (vaultSyncError) throw vaultSyncError;
      }

      await Promise.all([
        supabaseAdmin
          .from('recipe_validation_failures')
          .update({
            resolved_at: new Date().toISOString(),
            resolved_by: req.user!.id,
          })
          .eq('id', failure.id),
        supabaseAdmin
          .from('knowledge_notes')
          .update({ publication_status: 'published' })
          .eq('id', failure.knowledge_note_id),
      ]);
      res.status(201).json({ recipe_id: recipe.id });
    } catch (error) {
      console.error('Recipe candidate publication failed:', error);
      res.status(500).json({ error: 'Unable to publish recipe candidate.' });
    }
  },
);

router.patch(
  '/organizations/:organizationId/knowledge/notes/:noteId',
  ...requireTenant({ permission: 'ai_knowledge:manage' }),
  async (req, res) => {
    try {
      const status = req.body.publication_status;
      if (!['published', 'quarantined', 'archived'].includes(status)) {
        res.status(400).json({ error: 'Invalid publication status.' });
        return;
      }
      const { data, error } = await supabaseAdmin
        .from('knowledge_notes')
        .update({ publication_status: status })
        .eq('id', req.params.noteId)
        .eq('organization_id', req.params.organizationId)
        .select('*')
        .maybeSingle();
      if (error) throw error;
      if (!data) {
        res.status(404).json({ error: 'Knowledge note not found.' });
        return;
      }
      const { error: vaultError } = await supabaseAdmin
        .from('organization_vault_files')
        .update({
          publication_status: status,
          updated_by: req.user!.id,
          updated_at: new Date().toISOString(),
        })
        .eq('knowledge_note_id', data.id)
        .eq('organization_id', req.params.organizationId)
        .not('category', 'like', 'Recipes/%')
        .neq('category', 'Draft Recipes');
      if (vaultError) throw vaultError;
      res.json(data);
    } catch (_error) {
      res.status(500).json({ error: 'Unable to update knowledge note.' });
    }
  },
);

router.get(
  '/organizations/:organizationId/knowledge/recipe-coverage',
  ...requireTenant({ permission: 'ai_knowledge:manage' }),
  async (req, res) => {
    try {
      const dietType = req.query.diet_type as CanonicalDietType;
      if (!CANONICAL_DIETS.has(dietType)) {
        res.status(400).json({ error: 'A valid diet_type is required.' });
        return;
      }
      res.json(await getOrganizationRecipeCoverage({
        organizationId: req.params.organizationId,
        dietType,
        minimumPerMealType: Number(req.query.minimum_per_meal_type) || 4,
      }));
    } catch (error) {
      if (error instanceof VaultUnavailableError) {
        res.status(503).json({ code: error.code, error: error.message });
        return;
      }
      console.error('Recipe coverage lookup failed:', error);
      res.status(500).json({ error: 'Unable to calculate recipe coverage.' });
    }
  },
);

router.post(
  '/organizations/:organizationId/knowledge/ai-recipe-generation-jobs',
  ...requireTenant({ permission: 'ai_knowledge:manage' }),
  async (req, res) => {
    try {
      const dietType = req.body.diet_type as CanonicalDietType;
      if (!CANONICAL_DIETS.has(dietType)) {
        res.status(400).json({ error: 'A valid diet_type is required.' });
        return;
      }
      const queued = await queueAiRecipeCoverageJob({
        organizationId: req.params.organizationId,
        userId: req.user!.id,
        dietType,
        minimumPerMealType: Number(req.body.minimum_per_meal_type) || 4,
      });
      res.status(202).json({
        job_id: queued.jobId,
        status: queued.status,
        coverage: queued.coverage,
      });
    } catch (error) {
      if (error instanceof AiRecipeCoverageJobError) {
        const status = error.code === 'AI_NOT_CONFIGURED' ? 503 : 409;
        res.status(status).json({
          code: error.code,
          error: error.message,
          ...(error.coverage ? { coverage: error.coverage } : {}),
        });
        return;
      }
      if (error instanceof VaultUnavailableError) {
        res.status(503).json({ code: error.code, error: error.message });
        return;
      }
      console.error('AI recipe coverage queue failed:', error);
      res.status(500).json({ error: 'Unable to queue AI recipe generation.' });
    }
  },
);

router.get(
  '/organizations/:organizationId/knowledge/ai-recipe-generation-jobs/:jobId',
  ...requireTenant({ permission: 'ai_knowledge:manage' }),
  async (req, res) => {
    const { data, error } = await supabaseAdmin
      .from('ai_recipe_generation_jobs')
      .select('*')
      .eq('id', req.params.jobId)
      .eq('organization_id', req.params.organizationId)
      .maybeSingle();
    if (error) {
      res.status(500).json({ error: 'Unable to load AI recipe generation job.' });
      return;
    }
    if (!data) {
      res.status(404).json({ error: 'AI recipe generation job not found.' });
      return;
    }
    res.json(data);
  },
);

router.get(
  '/organizations/:organizationId/knowledge/ai-recipe-drafts',
  ...requireTenant({ permission: 'ai_knowledge:manage' }),
  async (req, res) => {
    try {
      const { data, error } = await supabaseAdmin
        .from('recipes')
        .select('*')
        .eq('organization_id', req.params.organizationId)
        .eq('origin', 'ai_generated')
        .eq('publication_status', 'draft')
        .order('created_at', { ascending: false })
        .limit(100);
      if (error) throw error;
      res.json(data ?? []);
    } catch (_error) {
      res.status(500).json({ error: 'Unable to load AI recipe drafts.' });
    }
  },
);

router.get(
  '/organizations/:organizationId/knowledge/ai-recipe-drafts/:recipeId',
  ...requireTenant({ permission: 'ai_knowledge:manage' }),
  async (req, res) => {
    const { data, error } = await supabaseAdmin
      .from('recipes')
      .select('*')
      .eq('id', req.params.recipeId)
      .eq('organization_id', req.params.organizationId)
      .eq('origin', 'ai_generated')
      .maybeSingle();
    if (error) {
      res.status(500).json({ error: 'Unable to load AI recipe draft.' });
      return;
    }
    if (!data) {
      res.status(404).json({ error: 'AI recipe draft not found.' });
      return;
    }
    res.json(data);
  },
);

router.patch(
  '/organizations/:organizationId/knowledge/ai-recipe-drafts/:recipeId',
  ...requireTenant({ permission: 'ai_knowledge:manage' }),
  async (req, res) => {
    try {
      const updates = Object.fromEntries(
        Object.entries(req.body as Record<string, unknown>).filter(([key]) =>
          AI_RECIPE_EDITABLE_FIELDS.has(key),
        ),
      );
      const { data: current, error: lookupError } = await supabaseAdmin
        .from('recipes')
        .select('*')
        .eq('id', req.params.recipeId)
        .eq('organization_id', req.params.organizationId)
        .eq('origin', 'ai_generated')
        .eq('publication_status', 'draft')
        .maybeSingle();
      if (lookupError) throw lookupError;
      if (!current) {
        res.status(404).json({ error: 'AI recipe draft not found.' });
        return;
      }

      const merged = { ...current, ...updates } as Record<string, unknown>;
      const markdown = aiRecipeMarkdown(merged);
      const contentHash = createHash('sha256').update(markdown).digest('hex');
      const storagePath = `${req.params.organizationId}/${String(current.source_path)}`;
      const { error: uploadError } = await supabaseAdmin.storage
        .from('organization-vaults')
        .upload(storagePath, Buffer.from(markdown), {
          contentType: 'text/markdown; charset=utf-8',
          upsert: true,
        });
      if (uploadError) throw uploadError;

      const updatedAt = new Date().toISOString();
      const { data, error } = await supabaseAdmin
        .from('recipes')
        .update({ ...updates, content_hash: contentHash, updated_at: updatedAt })
        .eq('id', req.params.recipeId)
        .eq('organization_id', req.params.organizationId)
        .eq('origin', 'ai_generated')
        .eq('publication_status', 'draft')
        .select('*')
        .maybeSingle();
      if (error) throw error;
      if (!data) {
        res.status(404).json({ error: 'AI recipe draft not found.' });
        return;
      }
      const frontmatter = {
        type: 'recipe',
        origin: 'ai_generated',
        meal_type: data.meal_type,
        supports: data.supports,
        conditions: data.conditions,
      };
      const { data: vaultFile, error: vaultLookupError } = await supabaseAdmin
        .from('organization_vault_files')
        .select('version')
        .eq('knowledge_note_id', data.knowledge_note_id)
        .eq('organization_id', req.params.organizationId)
        .maybeSingle();
      if (vaultLookupError) throw vaultLookupError;
      const syncResults = await Promise.all([
        supabaseAdmin
          .from('knowledge_notes')
          .update({
            title: data.title,
            body: markdown,
            frontmatter,
            content_hash: contentHash,
            updated_at: updatedAt,
          })
          .eq('id', data.knowledge_note_id)
          .eq('organization_id', req.params.organizationId),
        supabaseAdmin
          .from('organization_vault_files')
          .update({
            title: data.title,
            content_hash: contentHash,
            version: Number(vaultFile?.version ?? 1) + 1,
            updated_by: req.user!.id,
            updated_at: updatedAt,
          })
          .eq('knowledge_note_id', data.knowledge_note_id)
          .eq('organization_id', req.params.organizationId),
      ]);
      const syncError = syncResults.find((result) => result.error)?.error;
      if (syncError) throw syncError;
      const { error: auditError } = await supabaseAdmin
        .from('ai_recipe_review_events')
        .insert({
          organization_id: req.params.organizationId,
          recipe_id: data.id,
          actor_user_id: req.user!.id,
          event_type: 'edited',
          details: { fields: Object.keys(updates), content_hash: contentHash },
        });
      if (auditError) throw auditError;
      res.json(data);
    } catch (_error) {
      res.status(400).json({ error: 'Unable to update AI recipe draft.' });
    }
  },
);

router.post(
  '/organizations/:organizationId/knowledge/ai-recipe-drafts/:recipeId/publish',
  ...requireTenant({ permission: 'ai_knowledge:manage' }),
  async (req, res) => {
    try {
      const { data: recipe, error: recipeLookupError } = await supabaseAdmin
        .from('recipes')
        .select('*')
        .eq('id', req.params.recipeId)
        .eq('organization_id', req.params.organizationId)
        .eq('origin', 'ai_generated')
        .eq('publication_status', 'draft')
        .maybeSingle();
      if (recipeLookupError) throw recipeLookupError;
      if (!recipe) {
        res.status(404).json({ error: 'AI recipe draft not found.' });
        return;
      }
      const validation = validateRecipeNote(
        recipeValidationCandidate(recipe as Record<string, unknown>),
      );
      const structuredErrors = [
        ...(['protein', 'fat', 'net_carbs', 'calories'] as const)
          .filter((field) =>
            !Number.isFinite(Number(recipe[field])) || Number(recipe[field]) < 0,
          )
          .map((field) => `${field} must be a non-negative number`),
        ...(Number(recipe.calories) <= 0 ? ['calories must be greater than zero'] : []),
        ...(!Array.isArray(recipe.ingredients) || recipe.ingredients.length === 0
          ? ['ingredients must not be empty']
          : []),
        ...(!Array.isArray(recipe.instructions) || recipe.instructions.length === 0
          ? ['instructions must not be empty']
          : []),
      ];
      const validationErrors = [...validation.errors, ...structuredErrors];
      if (validationErrors.length > 0) {
        res.status(400).json({
          error: 'Recipe validation failed.',
          validation_errors: validationErrors,
        });
        return;
      }
      const mealFolders: Record<string, string> = {
        breakfast: 'Breakfast', lunch: 'Lunch', snack: 'Snacks', dinner: 'Dinner',
      };
      const filename = String(recipe.source_path).split('/').pop();
      const relativePath = `Recipes/${mealFolders[recipe.meal_type]}/${filename}`;
      const publishedMarkdown = aiRecipeMarkdown(
        recipe as Record<string, unknown>,
        'published',
      );
      const publishedHash = createHash('sha256')
        .update(publishedMarkdown)
        .digest('hex');
      const { data: vaultFile, error: vaultLookupError } = await supabaseAdmin
        .from('organization_vault_files')
        .select('*')
        .eq('knowledge_note_id', recipe.knowledge_note_id)
        .eq('organization_id', req.params.organizationId)
        .maybeSingle();
      if (vaultLookupError) throw vaultLookupError;
      if (vaultFile) {
        const destination = `${req.params.organizationId}/${relativePath}`;
        const { error: moveError } = await supabaseAdmin.storage
          .from('organization-vaults')
          .move(vaultFile.storage_path, destination);
        if (moveError) throw moveError;
        const { error: publishUploadError } = await supabaseAdmin.storage
          .from('organization-vaults')
          .upload(destination, Buffer.from(publishedMarkdown), {
            contentType: 'text/markdown; charset=utf-8',
            upsert: true,
          });
        if (publishUploadError) throw publishUploadError;
        await supabaseAdmin
          .from('organization_vault_files')
          .update({
            storage_path: destination,
            category: `Recipes/${mealFolders[recipe.meal_type]}`,
            publication_status: 'published',
            content_hash: publishedHash,
            version: Number(vaultFile.version) + 1,
            updated_by: req.user!.id,
            updated_at: new Date().toISOString(),
          })
          .eq('id', vaultFile.id);
      }
      await Promise.all([
        supabaseAdmin
          .from('recipes')
          .update({
            publication_status: 'published',
            source_path: relativePath,
            content_hash: publishedHash,
          })
          .eq('id', recipe.id),
        supabaseAdmin
          .from('knowledge_notes')
          .update({
            publication_status: 'published',
            source_path: relativePath,
            content_hash: publishedHash,
            body: publishedMarkdown,
          })
          .eq('id', recipe.knowledge_note_id),
      ]);
      const { error: auditError } = await supabaseAdmin
        .from('ai_recipe_review_events')
        .insert({
          organization_id: req.params.organizationId,
          recipe_id: recipe.id,
          actor_user_id: req.user!.id,
          event_type: 'published',
          details: { source_path: relativePath, content_hash: publishedHash },
        });
      if (auditError) throw auditError;
      res.json({ recipe_id: recipe.id, publication_status: 'published' });
    } catch (error) {
      console.error('AI recipe publication failed:', error);
      res.status(500).json({ error: 'Unable to publish AI recipe draft.' });
    }
  },
);

router.post(
  '/organizations/:organizationId/knowledge/ai-recipe-drafts/:recipeId/reject',
  ...requireTenant({ permission: 'ai_knowledge:manage' }),
  async (req, res) => {
    try {
      const { data: recipe, error } = await supabaseAdmin
        .from('recipes')
        .update({ publication_status: 'archived' })
        .eq('id', req.params.recipeId)
        .eq('organization_id', req.params.organizationId)
        .eq('origin', 'ai_generated')
        .eq('publication_status', 'draft')
        .select('id, knowledge_note_id')
        .maybeSingle();
      if (error) throw error;
      if (!recipe) {
        res.status(404).json({ error: 'AI recipe draft not found.' });
        return;
      }
      await Promise.all([
        supabaseAdmin
          .from('knowledge_notes')
          .update({ publication_status: 'archived' })
          .eq('id', recipe.knowledge_note_id),
        supabaseAdmin
          .from('organization_vault_files')
          .update({ publication_status: 'archived', updated_by: req.user!.id })
          .eq('knowledge_note_id', recipe.knowledge_note_id),
      ]);
      const { error: auditError } = await supabaseAdmin
        .from('ai_recipe_review_events')
        .insert({
          organization_id: req.params.organizationId,
          recipe_id: recipe.id,
          actor_user_id: req.user!.id,
          event_type: 'rejected',
          details: {
            reason: typeof req.body.reason === 'string' ? req.body.reason : null,
          },
        });
      if (auditError) throw auditError;
      res.json({ recipe_id: recipe.id, publication_status: 'archived' });
    } catch (_error) {
      res.status(500).json({ error: 'Unable to reject AI recipe draft.' });
    }
  },
);

router.patch(
  '/organizations/:organizationId/knowledge/settings',
  ...requireTenant({ permission: 'ai_knowledge:manage' }),
  async (req, res) => {
    try {
      const mode = req.body.knowledge_mode;
      if (!KNOWLEDGE_MODES.has(mode)) {
        res.status(400).json({ error: 'Invalid knowledge mode.' });
        return;
      }
      const { data, error } = await supabaseAdmin
        .from('organizations')
        .update({ knowledge_mode: mode })
        .eq('id', req.params.organizationId)
        .select('id, knowledge_mode')
        .single();
      if (error) throw error;
      res.json(data);
    } catch (_error) {
      res.status(500).json({ error: 'Unable to update knowledge settings.' });
    }
  },
);

export default router;
