import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link2, FileUp, RefreshCw, Trash2, BookOpen, AlertTriangle } from 'lucide-react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAccount } from '../../context';
import { apiFormRequest, apiRequest } from '../../lib/apiClient';
import type {
  KnowledgeNoteSummary,
  RecipeFailure,
  KnowledgeSource,
  KnowledgeSourceType,
  CursorPage,
} from './types';
import './knowledge.css';

const URL_SOURCE_OPTIONS: Array<{ value: KnowledgeSourceType; label: string }> = [
  { value: 'article', label: 'Article URL' },
  { value: 'website', label: 'Website crawl' },
  { value: 'youtube_video', label: 'YouTube video' },
  { value: 'youtube_channel', label: 'YouTube channel' },
];

function pageUrl(path: string, cursor?: string | null) {
  const params = new URLSearchParams({ limit: '25' });
  if (cursor) params.set('cursor', cursor);
  return `${path}?${params.toString()}`;
}

export default function KnowledgeBasePage() {
  const navigate = useNavigate();
  const { activeOrganization } = useAccount();
  const [sources, setSources] = useState<KnowledgeSource[]>([]);
  const [notes, setNotes] = useState<KnowledgeNoteSummary[]>([]);
  const [recipeFailures, setRecipeFailures] = useState<RecipeFailure[]>([]);
  const [sourceCursor, setSourceCursor] = useState<string | null>(null);
  const [noteCursor, setNoteCursor] = useState<string | null>(null);
  const [failureCursor, setFailureCursor] = useState<string | null>(null);
  const [sourceType, setSourceType] = useState<KnowledgeSourceType>('article');
  const [name, setName] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [uploadType, setUploadType] = useState<KnowledgeSourceType>('pdf');
  const [submitting, setSubmitting] = useState(false);
  const [loadingMore, setLoadingMore] = useState('');
  const [knowledgeMode, setKnowledgeMode] = useState('custom_plus_default');
  const [error, setError] = useState('');

  const organizationId = activeOrganization?.organization.id ?? '';
  const canManage =
    activeOrganization?.role === 'owner' ||
    activeOrganization?.role === 'admin' ||
    activeOrganization?.role === 'practitioner';

  const load = useCallback(async () => {
    if (!organizationId) return;
    try {
      const [sourceData, noteData, failureData, settings] = await Promise.all([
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
        apiRequest<{ knowledge_mode: string }>(
          `/api/organizations/${organizationId}/knowledge/settings`,
        ),
      ]);
      setSources(sourceData.items);
      setNotes(noteData.items);
      setRecipeFailures(failureData.items);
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
  }, [organizationId]);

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
    const timer = window.setInterval(() => void load(), 5000);
    return () => window.clearInterval(timer);
  }, [load]);

  const totals = useMemo(
    () => ({
      published: notes.filter((note) => note.publication_status === 'published')
        .length,
      review:
        notes.filter((note) => note.publication_status === 'quarantined')
          .length + recipeFailures.length,
      recipes: sources.reduce(
        (sum, source) =>
          sum + Number(source.extraction_metadata?.publishedRecipes ?? 0),
        0,
      ),
    }),
    [notes, recipeFailures, sources],
  );

  if (!activeOrganization) return <Navigate to="/" replace />;
  if (!canManage) return <Navigate to="/" replace />;

  async function submitUrl(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const formData = new FormData();
      formData.set('source_type', sourceType);
      formData.set('name', name || sourceUrl);
      formData.set('source_url', sourceUrl);
      await apiFormRequest(
        `/api/organizations/${organizationId}/knowledge/sources`,
        formData,
      );
      setName('');
      setSourceUrl('');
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

  async function changeKnowledgeMode(mode: string) {
    setKnowledgeMode(mode);
    await apiRequest(
      `/api/organizations/${organizationId}/knowledge/settings`,
      {
        method: 'PATCH',
        body: JSON.stringify({ knowledge_mode: mode }),
      },
    );
  }

  return (
    <main className="knowledge-page">
      <header className="knowledge-header">
        <button type="button" onClick={() => navigate('/organization/settings')}>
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

      <section className="knowledge-metrics" aria-label="Knowledge summary">
        <div><strong>{sources.length}</strong><span>Sources</span></div>
        <div><strong>{totals.published}</strong><span>Published notes</span></div>
        <div><strong>{totals.recipes}</strong><span>Validated recipes</span></div>
        <div><strong>{totals.review}</strong><span>Needs review</span></div>
      </section>

      {error && <p className="knowledge-alert">{error}</p>}

      <section className="knowledge-import-band">
        <form onSubmit={(event) => void submitUrl(event)}>
          <div className="knowledge-section-heading">
            <Link2 size={19} />
            <div><h2>Import from the web</h2><p>Articles, sites, videos, and channels</p></div>
          </div>
          <select value={sourceType} onChange={(event) => setSourceType(event.target.value as KnowledgeSourceType)}>
            {URL_SOURCE_OPTIONS.map((option) => <option value={option.value} key={option.value}>{option.label}</option>)}
          </select>
          <input value={sourceUrl} onChange={(event) => setSourceUrl(event.target.value)} type="url" placeholder="https://" required />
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
          {sources.length === 0 && <p className="knowledge-empty">No custom sources yet. The default Keto AI library remains active.</p>}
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
                <span>{failure.errors.join(' · ')}</span>
              </div>
              <button
                type="button"
                onClick={() => void publishRecipeFailure(failure.id)}
              >
                Validate & publish
              </button>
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
