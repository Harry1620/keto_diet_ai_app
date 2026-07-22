import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link2, FileUp, RefreshCw, Trash2, BookOpen, AlertTriangle, Sparkles, ShieldCheck } from 'lucide-react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { canManageKnowledge, useAccount } from '../../context';
import { ApiRequestError, apiFormRequest, apiRequest } from '../../lib/apiClient';
import {
  clearPendingKnowledgeSetup,
  getPendingKnowledgeSetup,
  type PendingKnowledgeSetup,
} from '../../lib/pendingKnowledgeSetup';
import type {
  KnowledgeNoteSummary,
  RecipeFailure,
  KnowledgeSource,
  KnowledgeSourceType,
  CursorPage,
  AiRecipeDraft,
  RecipeCoverageResponse,
  CoverageDietType,
  CoverageMealType,
  AiRecipeGenerationJob,
} from './types';
import './knowledge.css';

const COVERAGE_MEAL_TYPES: CoverageMealType[] = ['breakfast', 'lunch', 'snack', 'dinner'];

function stagedSourceLabel(setup: PendingKnowledgeSetup): string {
  if (setup.kind !== 'url') return 'AI recipe coverage';
  const url = new URL(setup.url);
  const host = url.hostname.toLowerCase().replace(/^www\./, '');
  if (host === 'youtu.be') return 'YouTube video';
  if (host === 'youtube.com' || host === 'm.youtube.com') {
    return /^\/(channel\/|c\/|user\/|@)/i.test(url.pathname)
      ? 'YouTube channel'
      : 'YouTube video';
  }
  return url.pathname === '/' ? 'Website' : 'Recipe or article';
}

function pageUrl(path: string, cursor?: string | null) {
  const params = new URLSearchParams({ limit: '25' });
  if (cursor) params.set('cursor', cursor);
  return `${path}?${params.toString()}`;
}

export default function KnowledgeBasePage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { account, activeOrganization, selectOrganization } = useAccount();
  const [sources, setSources] = useState<KnowledgeSource[]>([]);
  const [notes, setNotes] = useState<KnowledgeNoteSummary[]>([]);
  const [recipeFailures, setRecipeFailures] = useState<RecipeFailure[]>([]);
  const [aiDrafts, setAiDrafts] = useState<AiRecipeDraft[]>([]);
  const [sourceCursor, setSourceCursor] = useState<string | null>(null);
  const [noteCursor, setNoteCursor] = useState<string | null>(null);
  const [failureCursor, setFailureCursor] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [uploadType, setUploadType] = useState<KnowledgeSourceType>('pdf');
  const [submitting, setSubmitting] = useState(false);
  const [loadingMore, setLoadingMore] = useState('');
  const [knowledgeMode, setKnowledgeMode] = useState('custom_plus_default');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [pendingSetup, setPendingSetup] = useState<PendingKnowledgeSetup | null>(
    () => getPendingKnowledgeSetup(),
  );
  const requestedDiet = searchParams.get('diet_type');
  const [coverageDiet, setCoverageDiet] = useState<CoverageDietType>(
    requestedDiet === 'keto_vegan' || requestedDiet === 'keto_non_vegetarian'
      ? requestedDiet
      : 'keto_vegetarian',
  );
  const [coverage, setCoverage] = useState<RecipeCoverageResponse | null>(null);
  const [coverageLoading, setCoverageLoading] = useState(false);
  const [generationJob, setGenerationJob] = useState<AiRecipeGenerationJob | null>(null);
  const showRecipeSetupWelcome =
    searchParams.get('setup') === 'recipes' && !pendingSetup;
  const requestedRecipeSource = searchParams.get('source');

  const organizationId = activeOrganization?.organization.id ?? '';
  const canManage = Boolean(
    activeOrganization && canManageKnowledge(activeOrganization.role),
  );

  const load = useCallback(async () => {
    if (!organizationId || !canManage) return;
    try {
      const [sourceData, noteData, failureData, aiDraftData, settings] = await Promise.all([
        apiRequest<CursorPage<KnowledgeSource>>(
          pageUrl(`/api/organizations/${organizationId}/knowledge/sources`),
        ),
        apiRequest<CursorPage<KnowledgeNoteSummary>>(
          pageUrl(`/api/organizations/${organizationId}/knowledge/notes`),
        ),
        apiRequest<CursorPage<RecipeFailure>>(
          pageUrl(
            `/api/organizations/${organizationId}/knowledge/recipe-failures`,
          ),
        ),
        apiRequest<AiRecipeDraft[]>(
          `/api/organizations/${organizationId}/knowledge/ai-recipe-drafts`,
        ),
        apiRequest<{ knowledge_mode: string }>(
          `/api/organizations/${organizationId}/knowledge/settings`,
        ),
      ]);
      setSources(sourceData.items);
      setNotes(noteData.items);
      setRecipeFailures(failureData.items);
      setAiDrafts(aiDraftData);
      setSourceCursor(sourceData.nextCursor);
      setNoteCursor(noteData.nextCursor);
      setFailureCursor(failureData.nextCursor);
      setKnowledgeMode(settings.knowledge_mode);
      setError('');
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : 'Unable to load knowledge base',
      );
    }
  }, [canManage, organizationId]);

  const loadCoverage = useCallback(async () => {
    if (!organizationId || !canManage) return;
    setCoverageLoading(true);
    try {
      const result = await apiRequest<RecipeCoverageResponse>(
        `/api/organizations/${organizationId}/knowledge/recipe-coverage?${new URLSearchParams({
          diet_type: coverageDiet,
        }).toString()}`,
      );
      setCoverage(result);
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : 'Unable to calculate recipe coverage');
    } finally {
      setCoverageLoading(false);
    }
  }, [canManage, coverageDiet, organizationId]);

  async function loadMoreSources() {
    if (!organizationId || !sourceCursor) return;
    setLoadingMore('sources');
    try {
      const page = await apiRequest<CursorPage<KnowledgeSource>>(
        pageUrl(
          `/api/organizations/${organizationId}/knowledge/sources`,
          sourceCursor,
        ),
      );
      setSources((current) => [...current, ...page.items]);
      setSourceCursor(page.nextCursor);
    } finally {
      setLoadingMore('');
    }
  }

  async function loadMoreNotes() {
    if (!organizationId || !noteCursor) return;
    setLoadingMore('notes');
    try {
      const page = await apiRequest<CursorPage<KnowledgeNoteSummary>>(
        pageUrl(
          `/api/organizations/${organizationId}/knowledge/notes`,
          noteCursor,
        ),
      );
      setNotes((current) => [...current, ...page.items]);
      setNoteCursor(page.nextCursor);
    } finally {
      setLoadingMore('');
    }
  }

  async function loadMoreFailures() {
    if (!organizationId || !failureCursor) return;
    setLoadingMore('failures');
    try {
      const page = await apiRequest<CursorPage<RecipeFailure>>(
        pageUrl(
          `/api/organizations/${organizationId}/knowledge/recipe-failures`,
          failureCursor,
        ),
      );
      setRecipeFailures((current) => [...current, ...page.items]);
      setFailureCursor(page.nextCursor);
    } finally {
      setLoadingMore('');
    }
  }

  useEffect(() => {
    void load();
    void loadCoverage();
    const timer = window.setInterval(
      () => void Promise.all([load(), loadCoverage()]),
      5000,
    );
    return () => window.clearInterval(timer);
  }, [load, loadCoverage]);

  useEffect(() => {
    if (!generationJob || !['queued', 'processing'].includes(generationJob.status)) return;
    const timer = window.setInterval(async () => {
      try {
        const job = await apiRequest<AiRecipeGenerationJob>(
          `/api/organizations/${organizationId}/knowledge/ai-recipe-generation-jobs/${generationJob.id}`,
        );
        setGenerationJob(job);
        if (job.status === 'completed') {
          setNotice(`${job.generated_recipe_ids.length} Claude recipe drafts are ready for review.`);
          await Promise.all([load(), loadCoverage()]);
        } else if (job.status === 'failed') {
          setError(job.error_message || 'AI recipe generation failed.');
        }
      } catch (caughtError) {
        setError(caughtError instanceof Error ? caughtError.message : 'Unable to check generation progress');
      }
    }, 3000);
    return () => window.clearInterval(timer);
  }, [generationJob, load, loadCoverage, organizationId]);

  const totals = useMemo(
    () => ({
      published: notes.filter((note) => note.publication_status === 'published')
        .length,
      review:
        notes.filter((note) => note.publication_status === 'quarantined')
          .length + recipeFailures.length + aiDrafts.length,
      recipes: sources.reduce(
        (sum, source) =>
          sum + Number(source.extraction_metadata?.publishedRecipes ?? 0),
        0,
      ),
    }),
    [aiDrafts, notes, recipeFailures, sources],
  );

  if (!activeOrganization) return <Navigate to="/" replace />;
  if (!canManage) {
    return (
      <main className="knowledge-page">
        <section className="knowledge-permission-card">
          <ShieldCheck size={24} />
          <span>Knowledge permissions</span>
          <h1>This vault needs a knowledge manager.</h1>
          <p>Your {activeOrganization.role} role cannot import sources or generate recipes. Ask an owner or practitioner to complete this setup.</p>
          <button type="button" onClick={() => navigate(`/orgs/${activeOrganization.organization.slug}`)}>Return to overview</button>
        </section>
      </main>
    );
  }

  async function submitUrl(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const formData = new FormData();
      formData.set('source_type', 'auto');
      formData.set('name', name || sourceUrl);
      formData.set('source_url', sourceUrl);
      const queued = await apiFormRequest<{ detected_source_type: string }>(
        `/api/organizations/${organizationId}/knowledge/sources`,
        formData,
      );
      setName('');
      setSourceUrl('');
      setNotice(`Import queued as ${queued.detected_source_type.replaceAll('_', ' ')}.`);
      await load();
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : 'Import failed');
    } finally {
      setSubmitting(false);
    }
  }

  async function submitFile(event: FormEvent) {
    event.preventDefault();
    if (!file) return;
    setSubmitting(true);
    setError('');
    try {
      const formData = new FormData();
      formData.set('source_type', uploadType);
      formData.set('name', name || file.name);
      formData.set('file', file);
      await apiFormRequest(
        `/api/organizations/${organizationId}/knowledge/sources`,
        formData,
      );
      setName('');
      setFile(null);
      await load();
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : 'Upload failed');
    } finally {
      setSubmitting(false);
    }
  }

  async function retry(sourceId: string) {
    await apiRequest(
      `/api/organizations/${organizationId}/knowledge/sources/${sourceId}/retry`,
      { method: 'POST', body: '{}' },
    );
    await load();
  }

  async function remove(sourceId: string) {
    await apiRequest(
      `/api/organizations/${organizationId}/knowledge/sources/${sourceId}`,
      { method: 'DELETE' },
    );
    await load();
  }

  async function publishNote(noteId: string) {
    await apiRequest(
      `/api/organizations/${organizationId}/knowledge/notes/${noteId}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ publication_status: 'published' }),
      },
    );
    await load();
  }

  async function publishRecipeFailure(failureId: string) {
    await apiRequest(
      `/api/organizations/${organizationId}/knowledge/recipe-failures/${failureId}/publish`,
      { method: 'POST', body: '{}' },
    );
    await load();
  }

  async function confirmPendingSetup() {
    if (!pendingSetup) return;
    setSubmitting(true);
    setError('');
    setNotice('');
    try {
      if (pendingSetup.kind === 'url') {
        const formData = new FormData();
        formData.set('source_type', 'auto');
        formData.set('name', pendingSetup.url);
        formData.set('source_url', pendingSetup.url);
        const queued = await apiFormRequest<{ detected_source_type: string }>(
          `/api/organizations/${organizationId}/knowledge/sources`,
          formData,
        );
        setNotice(`Import queued as ${queued.detected_source_type.replaceAll('_', ' ')} for ${activeOrganization?.organization.name ?? 'the active organization'}.`);
      } else {
        const queued = await apiRequest<{ job_id: string; status: 'queued'; coverage: RecipeCoverageResponse }>(
          `/api/organizations/${organizationId}/knowledge/ai-recipe-generation-jobs`,
          {
            method: 'POST',
            body: JSON.stringify({ diet_type: coverageDiet, minimum_per_meal_type: 4 }),
          },
        );
        setCoverage(queued.coverage);
        setGenerationJob({
          id: queued.job_id,
          status: queued.status,
          coverage_snapshot: queued.coverage,
          generated_recipe_ids: [],
          error_message: null,
        });
        setNotice('Claude recipe generation is queued. You can leave this page while the worker prepares drafts.');
      }
      clearPendingKnowledgeSetup();
      setPendingSetup(null);
      await load();
    } catch (caughtError) {
      if (caughtError instanceof ApiRequestError && caughtError.body?.code === 'AI_DRAFTS_AWAITING_REVIEW') {
        setError('Existing AI drafts can fill these gaps. Review and publish them before generating more.');
      } else {
        setError(caughtError instanceof Error ? caughtError.message : 'Unable to queue this setup');
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function queueAiCoverage() {
    await confirmAiCoverageImmediately();
  }

  async function confirmAiCoverageImmediately() {
    setSubmitting(true);
    setError('');
    setNotice('');
    try {
      const queued = await apiRequest<{ job_id: string; status: 'queued'; coverage: RecipeCoverageResponse }>(
        `/api/organizations/${organizationId}/knowledge/ai-recipe-generation-jobs`,
        { method: 'POST', body: JSON.stringify({ diet_type: coverageDiet, minimum_per_meal_type: 4 }) },
      );
      setCoverage(queued.coverage);
      setGenerationJob({ id: queued.job_id, status: queued.status, coverage_snapshot: queued.coverage, generated_recipe_ids: [], error_message: null });
      setNotice('Claude recipe generation is queued. Every result will remain a draft until you review and publish it.');
      clearPendingKnowledgeSetup();
      setPendingSetup(null);
    } catch (caughtError) {
      if (caughtError instanceof ApiRequestError && caughtError.body?.code === 'AI_DRAFTS_AWAITING_REVIEW') {
        setError('Existing AI drafts already cover the gaps. Review and publish them instead of generating duplicates.');
      } else if (caughtError instanceof ApiRequestError && caughtError.body?.code === 'RECIPE_COVERAGE_SUFFICIENT') {
        setError('This vault already has sufficient published recipe coverage.');
      } else {
        setError(caughtError instanceof Error ? caughtError.message : 'Unable to queue AI recipes');
      }
    } finally {
      setSubmitting(false);
    }
  }

  function discardPendingSetup() {
    clearPendingKnowledgeSetup();
    setPendingSetup(null);
    setNotice('Recipe vault setup discarded. You can still import or generate recipes below.');
  }

  function updateAiDraft(
    recipeId: string,
    field: keyof AiRecipeDraft,
    value: AiRecipeDraft[keyof AiRecipeDraft],
  ) {
    setAiDrafts((current) =>
      current.map((draft) =>
        draft.id === recipeId ? { ...draft, [field]: value } : draft,
      ),
    );
  }

  async function saveAiDraft(draft: AiRecipeDraft) {
    await apiRequest(
      `/api/organizations/${organizationId}/knowledge/ai-recipe-drafts/${draft.id}`,
      {
        method: 'PATCH',
        body: JSON.stringify({
          title: draft.title,
          protein: Number(draft.protein),
          fat: Number(draft.fat),
          net_carbs: Number(draft.net_carbs),
          calories: Number(draft.calories),
          meal_type: draft.meal_type,
          diet: draft.diet,
          supports: draft.supports,
          conditions: draft.conditions,
          foods: draft.foods,
          vegetarian: draft.vegetarian,
          vegan: draft.vegan,
          non_veg: draft.non_veg,
          contains_dairy: draft.contains_dairy,
          contains_eggs: draft.contains_eggs,
          contains_meat: draft.contains_meat,
          contains_seafood: draft.contains_seafood,
          keto_safe: draft.keto_safe,
          ingredients: draft.ingredients,
          instructions: draft.instructions,
        }),
      },
    );
    await load();
  }

  async function publishAiDraft(recipeId: string) {
    await apiRequest(
      `/api/organizations/${organizationId}/knowledge/ai-recipe-drafts/${recipeId}/publish`,
      { method: 'POST', body: '{}' },
    );
    await Promise.all([load(), loadCoverage()]);
  }

  async function rejectAiDraft(recipeId: string) {
    await apiRequest(
      `/api/organizations/${organizationId}/knowledge/ai-recipe-drafts/${recipeId}/reject`,
      { method: 'POST', body: '{}' },
    );
    await Promise.all([load(), loadCoverage()]);
  }

  async function changeKnowledgeMode(mode: string) {
    setKnowledgeMode(mode);
    await apiRequest(
      `/api/organizations/${organizationId}/knowledge/settings`,
      {
        method: 'PATCH',
        body: JSON.stringify({ knowledge_mode: mode }),
      },
    );
    await Promise.all([load(), loadCoverage()]);
  }

  return (
    <main className="knowledge-page">
      <header className="knowledge-header">
        <button type="button" onClick={() => navigate(`/orgs/${activeOrganization.organization.slug}`)}>
          Back to organization
        </button>
        <div>
          <span>Organization intelligence</span>
          <h1>Knowledge Base</h1>
          <p>{activeOrganization.organization.name}</p>
        </div>
        <div className="knowledge-header-actions">
          <select
            aria-label="Knowledge selection mode"
            value={knowledgeMode}
            onChange={(event) => void changeKnowledgeMode(event.target.value)}
          >
            <option value="custom_plus_default">Custom + default</option>
            <option value="custom_only">Custom only</option>
            <option value="default_only">Default only</option>
          </select>
          <button type="button" className="knowledge-refresh" onClick={() => void load()}>
            <RefreshCw size={17} />
            Refresh
          </button>
        </div>
      </header>

      {pendingSetup && (
        <section className="knowledge-setup-confirmation">
          <div className="knowledge-setup-icon">
            {pendingSetup.kind === 'url' ? <Link2 size={22} /> : <Sparkles size={22} />}
          </div>
          <div className="knowledge-setup-copy">
            <span>Confirm destination</span>
            <h2>{pendingSetup.kind === 'url' ? 'Import into this vault?' : 'Generate missing recipes?'}</h2>
            <p>
              Nothing has been submitted yet. Confirm the organization that should own this knowledge.
            </p>
            <dl>
              <div><dt>Active organization</dt><dd>{activeOrganization.organization.name}</dd></div>
              <div>
                <dt>{pendingSetup.kind === 'url' ? 'Detected source' : 'Setup choice'}</dt>
                <dd>{stagedSourceLabel(pendingSetup)}</dd>
              </div>
              {pendingSetup.kind === 'url' && <div className="knowledge-setup-url"><dt>Staged link</dt><dd>{pendingSetup.url}</dd></div>}
              <div><dt>Published coverage</dt><dd>{coverage ? `${Object.values(coverage.mealTypes).reduce((sum, meal) => sum + meal.published, 0)} eligible recipes` : 'Calculating…'}</dd></div>
              <div><dt>Awaiting review</dt><dd>{aiDrafts.length} AI drafts</dd></div>
            </dl>
          </div>
          <div className="knowledge-setup-actions">
            {(account?.organizations.length ?? 0) > 1 && (
              <label>
                <span>Destination vault</span>
                <select
                  value={organizationId}
                  onChange={(event) => selectOrganization(event.target.value)}
                >
                  {account?.organizations.map((tenant) => (
                    <option key={tenant.organization.id} value={tenant.organization.id}>
                      {tenant.organization.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <button type="button" className="primary" disabled={submitting} onClick={() => void confirmPendingSetup()}>
              {submitting
                ? 'Queueing…'
                : pendingSetup.kind === 'url'
                  ? 'Import into this vault'
                  : 'Generate missing recipes'}
            </button>
            <button type="button" onClick={discardPendingSetup}>Discard</button>
          </div>
        </section>
      )}

      {showRecipeSetupWelcome && (
        <section className="knowledge-setup-confirmation knowledge-setup-welcome">
          <div className="knowledge-setup-icon">
            <Sparkles size={22} />
          </div>
          <div className="knowledge-setup-copy">
            <span>Workspace ready</span>
            <h2>Build your recipe vault</h2>
            <p>
              Add trusted recipe links and documents, or ask AI to prepare only
              the missing recipes as drafts for your review. You can use both
              options and change your choice whenever you return.
            </p>
            <dl>
              <div><dt>Active organization</dt><dd>{activeOrganization.organization.name}</dd></div>
              <div><dt>Published coverage</dt><dd>{coverage ? `${Object.values(coverage.mealTypes).reduce((sum, meal) => sum + meal.published, 0)} eligible recipes` : 'Calculating...'}</dd></div>
              <div><dt>Awaiting review</dt><dd>{aiDrafts.length} AI drafts</dd></div>
            </dl>
          </div>
          <div className="knowledge-setup-actions">
            <a className={`primary ${requestedRecipeSource === 'url' ? 'choice-selected' : ''}`} href="#knowledge-import">Add recipe links</a>
            <button
              className={requestedRecipeSource === 'ai' ? 'choice-selected' : ''}
              type="button"
              disabled={submitting || coverageLoading || coverage?.sufficient || coverage?.draftsWouldSatisfy}
              onClick={() => void queueAiCoverage()}
            >
              Use AI for missing recipes
            </button>
            <button type="button" onClick={() => navigate(`/orgs/${activeOrganization.organization.slug}/knowledge`, { replace: true })}>
              I’ll do this later
            </button>
          </div>
        </section>
      )}

      <section className="knowledge-metrics" aria-label="Knowledge summary">
        <div><strong>{sources.length}</strong><span>Sources</span></div>
        <div><strong>{totals.published}</strong><span>Published notes</span></div>
        <div><strong>{totals.recipes}</strong><span>Validated recipes</span></div>
        <div><strong>{totals.review}</strong><span>Needs review</span></div>
      </section>

      {error && <p className="knowledge-alert">{error}</p>}
      {notice && <p className="knowledge-notice">{notice}</p>}

      <section className="knowledge-coverage-section" aria-labelledby="coverage-title">
        <div className="knowledge-coverage-intro">
          <span>Plan readiness</span>
          <h2 id="coverage-title">Recipe coverage</h2>
          <p>Four published choices per meal type support a full week without over-repeating recipes. Drafts are counted separately until you publish them.</p>
          <label>
            <span>Diet to prepare</span>
            <select value={coverageDiet} onChange={(event) => setCoverageDiet(event.target.value as CoverageDietType)}>
              <option value="keto_vegetarian">Keto vegetarian</option>
              <option value="keto_vegan">Keto vegan</option>
              <option value="keto_non_vegetarian">Keto non-vegetarian</option>
            </select>
          </label>
        </div>
        <div className="knowledge-coverage-grid">
          {COVERAGE_MEAL_TYPES.map((mealType) => {
            const item = coverage?.mealTypes[mealType];
            return (
              <article key={mealType}>
                <span>{mealType}</span>
                <strong>{coverageLoading && !item ? '—' : `${item?.published ?? 0}/${item?.target ?? 4}`}</strong>
                <small>{item?.eligibleDrafts ?? 0} drafts · {item?.missing ?? 0} missing</small>
                <div><i style={{ width: `${item ? Math.min(100, (item.published / item.target) * 100) : 0}%` }} /></div>
              </article>
            );
          })}
        </div>
        <div className="knowledge-coverage-action">
          <div>
            <strong>
              {coverage?.sufficient
                ? 'Published vault ready'
                : coverage?.draftsWouldSatisfy
                  ? 'Drafts awaiting review'
                  : 'Coverage needs recipes'}
            </strong>
            <span>
              {generationJob
                ? `Generation job ${generationJob.status}`
                : 'AI creates reviewable drafts only—never automatically published recipes.'}
            </span>
          </div>
          <button
            type="button"
            disabled={submitting || coverageLoading || coverage?.sufficient || coverage?.draftsWouldSatisfy || ['queued', 'processing'].includes(generationJob?.status ?? '')}
            onClick={() => void queueAiCoverage()}
          >
            <Sparkles size={16} />
            {['queued', 'processing'].includes(generationJob?.status ?? '') ? 'Generating drafts…' : 'Use AI to fill gaps'}
          </button>
        </div>
      </section>

      <section className="knowledge-import-band" id="knowledge-import">
        <form onSubmit={(event) => void submitUrl(event)}>
          <div className="knowledge-section-heading">
            <Link2 size={19} />
            <div><h2>Import from the web</h2><p>Articles, sites, videos, and channels</p></div>
          </div>
          <p className="knowledge-auto-detect">Source type is detected securely from the URL.</p>
          <input value={sourceUrl} onChange={(event) => setSourceUrl(event.target.value)} type="url" maxLength={2048} placeholder="https://" required />
          <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Source name (optional)" />
          <button type="submit" disabled={submitting}>Queue import</button>
        </form>

        <form onSubmit={(event) => void submitFile(event)}>
          <div className="knowledge-section-heading">
            <FileUp size={19} />
            <div><h2>Upload documents</h2><p>PDF, DOCX, and recipe books up to 50 MB</p></div>
          </div>
          <select value={uploadType} onChange={(event) => setUploadType(event.target.value as KnowledgeSourceType)}>
            <option value="pdf">PDF document</option>
            <option value="docx">DOCX document</option>
            <option value="recipe_book">Recipe book</option>
          </select>
          <input type="file" accept=".pdf,.docx" onChange={(event) => setFile(event.target.files?.[0] ?? null)} required />
          <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Source name (optional)" />
          <button type="submit" disabled={submitting || !file}>Queue upload</button>
        </form>
      </section>

      <section className="knowledge-section">
        <div className="knowledge-section-heading">
          <BookOpen size={19} />
          <div><h2>Sources</h2><p>Processing continues in the background</p></div>
        </div>
        <div className="knowledge-source-table">
          {sources.map((source) => (
            <article key={source.id}>
              <div className={`knowledge-status status-${source.status}`}>{source.status}</div>
              <div className="knowledge-source-main">
                <strong>{source.name}</strong>
                <span>{source.source_type.replaceAll('_', ' ')}</span>
                {source.error_message && <small>{source.error_message}</small>}
              </div>
              <div className="knowledge-source-actions">
                {source.status === 'failed' && (
                  <button type="button" title="Retry" onClick={() => void retry(source.id)}><RefreshCw size={16} /></button>
                )}
                <button type="button" title="Archive source" onClick={() => void remove(source.id)}><Trash2 size={16} /></button>
              </div>
            </article>
          ))}
          {sources.length === 0 && <p className="knowledge-empty">No custom sources yet. Import a link or generate reviewable AI drafts to build this vault.</p>}
        </div>
        {sourceCursor && (
          <button
            type="button"
            className="knowledge-load-more"
            disabled={loadingMore === 'sources'}
            onClick={() => void loadMoreSources()}
          >
            {loadingMore === 'sources' ? 'Loading...' : 'Load more sources'}
          </button>
        )}
      </section>

      {totals.review > 0 && (
        <section className="knowledge-section knowledge-review">
          <div className="knowledge-section-heading">
            <AlertTriangle size={19} />
            <div><h2>Review queue</h2><p>Low-confidence notes stay out of meal plans</p></div>
          </div>
          {notes.filter((note) => note.publication_status === 'quarantined').map((note) => (
            <article key={note.id}>
              <div><strong>{note.title || 'Untitled note'}</strong><span>{Math.round((note.extraction_confidence ?? 0) * 100)}% confidence</span></div>
              <button type="button" onClick={() => void publishNote(note.id)}>Publish</button>
            </article>
          ))}
          {recipeFailures.map((failure) => (
            <article key={failure.id}>
              <div>
                <strong>{failure.title || 'Untitled recipe'}</strong>
                <span>{failure.errors.join(' - ')}</span>
              </div>
              <button
                type="button"
                onClick={() => void publishRecipeFailure(failure.id)}
              >
                Validate & publish
              </button>
            </article>
          ))}
          {aiDrafts.map((draft) => (
            <article className="knowledge-ai-draft" key={draft.id}>
              <div className="knowledge-ai-draft-heading">
                <div>
                  <strong>AI recipe draft</strong>
                  <span>{draft.meal_type} · review required before plan release</span>
                </div>
                <small>{Math.round((draft.extraction_confidence ?? 0) * 100)}% confidence</small>
              </div>
              <div className="knowledge-ai-draft-fields">
                <label>Title<input value={draft.title} onChange={(event) => updateAiDraft(draft.id, 'title', event.target.value)} /></label>
                <label>Meal type<select value={draft.meal_type} onChange={(event) => updateAiDraft(draft.id, 'meal_type', event.target.value as AiRecipeDraft['meal_type'])}><option value="breakfast">Breakfast</option><option value="lunch">Lunch</option><option value="snack">Snack</option><option value="dinner">Dinner</option></select></label>
                <label>Protein<input type="number" value={draft.protein} onChange={(event) => updateAiDraft(draft.id, 'protein', Number(event.target.value))} /></label>
                <label>Fat<input type="number" value={draft.fat} onChange={(event) => updateAiDraft(draft.id, 'fat', Number(event.target.value))} /></label>
                <label>Net carbs<input type="number" value={draft.net_carbs} onChange={(event) => updateAiDraft(draft.id, 'net_carbs', Number(event.target.value))} /></label>
                <label>Calories<input type="number" value={draft.calories} onChange={(event) => updateAiDraft(draft.id, 'calories', Number(event.target.value))} /></label>
                <label className="knowledge-ai-wide">Diet tags<input value={draft.diet.join(', ')} onChange={(event) => updateAiDraft(draft.id, 'diet', event.target.value.split(',').map((value) => value.trim()).filter(Boolean))} /></label>
                <label className="knowledge-ai-wide">Health support tags<input value={draft.supports.join(', ')} onChange={(event) => updateAiDraft(draft.id, 'supports', event.target.value.split(',').map((value) => value.trim()).filter(Boolean))} /></label>
                <label className="knowledge-ai-wide">Conditions<input value={draft.conditions.join(', ')} onChange={(event) => updateAiDraft(draft.id, 'conditions', event.target.value.split(',').map((value) => value.trim()).filter(Boolean))} /></label>
                <label className="knowledge-ai-wide">Ingredients <small>one per line: quantity | item</small><textarea value={draft.ingredients.map((ingredient) => `${ingredient.quantity} | ${ingredient.item}`).join('\n')} onChange={(event) => updateAiDraft(draft.id, 'ingredients', event.target.value.split('\n').filter(Boolean).map((line) => { const [quantity, ...item] = line.split('|'); return { quantity: quantity.trim(), item: item.join('|').trim() }; }))} /></label>
                <label className="knowledge-ai-wide">Instructions <small>one step per line</small><textarea value={draft.instructions.join('\n')} onChange={(event) => updateAiDraft(draft.id, 'instructions', event.target.value.split('\n').map((value) => value.trim()).filter(Boolean))} /></label>
                <fieldset className="knowledge-ai-wide knowledge-ai-flags"><legend>Diet and ingredient flags</legend>{([['vegetarian', 'Vegetarian'], ['vegan', 'Vegan'], ['non_veg', 'Non-vegetarian'], ['contains_dairy', 'Dairy'], ['contains_eggs', 'Eggs'], ['contains_meat', 'Meat'], ['contains_seafood', 'Seafood'], ['keto_safe', 'Keto safe']] as const).map(([field, label]) => <label key={field}><input type="checkbox" checked={draft[field]} onChange={(event) => updateAiDraft(draft.id, field, event.target.checked)} />{label}</label>)}</fieldset>
              </div>
              <div className="knowledge-ai-draft-actions">
                <button type="button" onClick={() => void saveAiDraft(draft)}>Save corrections</button>
                <button type="button" className="publish" onClick={() => void publishAiDraft(draft.id)}>Validate & publish</button>
                <button type="button" className="reject" onClick={() => void rejectAiDraft(draft.id)}>Reject</button>
              </div>
            </article>
          ))}
          <div className="knowledge-pagination-actions">
            {noteCursor && (
              <button
                type="button"
                disabled={loadingMore === 'notes'}
                onClick={() => void loadMoreNotes()}
              >
                {loadingMore === 'notes' ? 'Loading...' : 'Load more notes'}
              </button>
            )}
            {failureCursor && (
              <button
                type="button"
                disabled={loadingMore === 'failures'}
                onClick={() => void loadMoreFailures()}
              >
                {loadingMore === 'failures'
                  ? 'Loading...'
                  : 'Load more recipe reviews'}
              </button>
            )}
          </div>
        </section>
      )}
    </main>
  );
}
