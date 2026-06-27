import { Router } from 'express';
import multer from 'multer';
import { requireAuth } from '../middleware/auth';
import {
  createKnowledgeSource,
  KnowledgeSourceType,
  listKnowledgeSources,
  queueKnowledgeSourceRetry,
  softDeleteKnowledgeSource,
} from '../services/knowledgeSourceService';
import { canManageOrganizationKnowledge } from '../services/tenantAccessService';
import { supabaseAdmin } from '../config/supabase';
import { validateRecipeNote } from '../services/knowledgeGraphService';
import {
  decodeTimestampCursor,
  pageFromRows,
  parsePaginationLimit,
} from '../services/cursorPagination';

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

router.get(
  '/organizations/:organizationId/knowledge/settings',
  requireAuth,
  async (req, res) => {
    try {
      if (!(await requireKnowledgeAccess(req.params.organizationId, req.user!.id))) {
        res.status(403).json({ error: 'Knowledge management access required.' });
        return;
      }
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

async function requireKnowledgeAccess(
  organizationId: string,
  userId: string,
): Promise<boolean> {
  return canManageOrganizationKnowledge(organizationId, userId);
}

router.get(
  '/organizations/:organizationId/knowledge/sources',
  requireAuth,
  async (req, res) => {
    try {
      if (!(await requireKnowledgeAccess(req.params.organizationId, req.user!.id))) {
        res.status(403).json({ error: 'Knowledge management access required.' });
        return;
      }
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
  requireAuth,
  upload.single('file'),
  async (req, res) => {
    try {
      const organizationId = req.params.organizationId;
      if (!(await requireKnowledgeAccess(organizationId, req.user!.id))) {
        res.status(403).json({ error: 'Knowledge management access required.' });
        return;
      }

      const sourceType = req.body.source_type as KnowledgeSourceType;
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
      });
    } catch (error) {
      console.error('Knowledge source creation failed:', error);
      res.status(400).json({
        error:
          error instanceof Error
            ? error.message
            : 'Unable to create knowledge source.',
      });
    }
  },
);

router.get(
  '/organizations/:organizationId/knowledge/sources/:sourceId',
  requireAuth,
  async (req, res) => {
    try {
      if (!(await requireKnowledgeAccess(req.params.organizationId, req.user!.id))) {
        res.status(403).json({ error: 'Knowledge management access required.' });
        return;
      }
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
  requireAuth,
  async (req, res) => {
    try {
      if (!(await requireKnowledgeAccess(req.params.organizationId, req.user!.id))) {
        res.status(403).json({ error: 'Knowledge management access required.' });
        return;
      }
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
  requireAuth,
  async (req, res) => {
    try {
      if (!(await requireKnowledgeAccess(req.params.organizationId, req.user!.id))) {
        res.status(403).json({ error: 'Knowledge management access required.' });
        return;
      }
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
  requireAuth,
  async (req, res) => {
    try {
      if (!(await requireKnowledgeAccess(req.params.organizationId, req.user!.id))) {
        res.status(403).json({ error: 'Knowledge management access required.' });
        return;
      }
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
  requireAuth,
  async (req, res) => {
    try {
      if (!(await requireKnowledgeAccess(req.params.organizationId, req.user!.id))) {
        res.status(403).json({ error: 'Knowledge management access required.' });
        return;
      }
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
  requireAuth,
  async (req, res) => {
    try {
      if (!(await requireKnowledgeAccess(req.params.organizationId, req.user!.id))) {
        res.status(403).json({ error: 'Knowledge management access required.' });
        return;
      }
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
  requireAuth,
  async (req, res) => {
    try {
      if (!(await requireKnowledgeAccess(req.params.organizationId, req.user!.id))) {
        res.status(403).json({ error: 'Knowledge management access required.' });
        return;
      }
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
  requireAuth,
  async (req, res) => {
    try {
      if (!(await requireKnowledgeAccess(req.params.organizationId, req.user!.id))) {
        res.status(403).json({ error: 'Knowledge management access required.' });
        return;
      }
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
      res.json(data);
    } catch (_error) {
      res.status(500).json({ error: 'Unable to update knowledge note.' });
    }
  },
);

router.patch(
  '/organizations/:organizationId/knowledge/settings',
  requireAuth,
  async (req, res) => {
    try {
      if (!(await requireKnowledgeAccess(req.params.organizationId, req.user!.id))) {
        res.status(403).json({ error: 'Knowledge management access required.' });
        return;
      }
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
