import { createHash, randomUUID } from 'crypto';
import path from 'path';
import { supabaseAdmin } from '../config/supabase';
import {
  CursorPage,
  decodeTimestampCursor,
  pageFromRows,
  parsePaginationLimit,
} from './cursorPagination';

export type KnowledgeSourceType =
  | 'website'
  | 'article'
  | 'youtube_video'
  | 'youtube_channel'
  | 'pdf'
  | 'docx'
  | 'recipe_book';

export type KnowledgeSourceInputType = KnowledgeSourceType | 'auto';

export class UnsupportedKnowledgeUrlError extends Error {
  code = 'UNSUPPORTED_YOUTUBE_URL' as const;

  constructor(message: string) {
    super(message);
    this.name = 'UnsupportedKnowledgeUrlError';
  }
}

export interface KnowledgeSourceRecord {
  id: string;
  organization_id: string;
  created_by: string;
  source_type: KnowledgeSourceType;
  name: string;
  source_url: string | null;
  storage_bucket: string | null;
  storage_path: string | null;
  mime_type: string | null;
  original_filename: string | null;
  byte_size: number | null;
  status: string;
  error_message: string | null;
  created_at: string;
  updated_at: string;
}

function safeFilename(filename: string): string {
  const extension = path.extname(filename).toLowerCase();
  const base = path
    .basename(filename, extension)
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return `${base || 'source'}${extension}`;
}

export function normalizeSourceUrl(value: string): string {
  if (value.length > 2048) throw new Error('Knowledge source URL is too long.');
  const url = new URL(value);
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    throw new Error('Only HTTP and HTTPS knowledge URLs are supported.');
  }
  return url.toString();
}

function isYouTubeHost(hostname: string): boolean {
  const normalized = hostname.toLowerCase().replace(/^www\./, '');
  return normalized === 'youtube.com' || normalized === 'm.youtube.com';
}

export function detectKnowledgeSourceType(value: string): KnowledgeSourceType {
  const url = new URL(normalizeSourceUrl(value));
  const hostname = url.hostname.toLowerCase();
  const parts = url.pathname.split('/').filter(Boolean);

  if (hostname === 'youtu.be') {
    if (!parts[0]) {
      throw new UnsupportedKnowledgeUrlError(
        'A YouTube short link must include a video ID.',
      );
    }
    return 'youtube_video';
  }

  if (isYouTubeHost(hostname)) {
    const first = parts[0] ?? '';
    if (
      (first === 'watch' && Boolean(url.searchParams.get('v'))) ||
      ['shorts', 'live', 'embed'].includes(first) && Boolean(parts[1])
    ) {
      return 'youtube_video';
    }
    if (
      first.startsWith('@') ||
      ['channel', 'c', 'user'].includes(first) && Boolean(parts[1])
    ) {
      return 'youtube_channel';
    }
    throw new UnsupportedKnowledgeUrlError(
      'Use a direct YouTube video or channel URL.',
    );
  }

  const meaningfulPath = parts.length > 0;
  const meaningfulQuery = [...url.searchParams.keys()].length > 0;
  return meaningfulPath || meaningfulQuery ? 'article' : 'website';
}

export async function createKnowledgeSource(input: {
  organizationId: string;
  userId: string;
  sourceType: KnowledgeSourceType;
  name: string;
  sourceUrl?: string | null;
  file?: Express.Multer.File;
}): Promise<{ source: KnowledgeSourceRecord; jobId: string }> {
  let storagePath: string | null = null;
  let storageBucket: string | null = null;

  if (input.file) {
    storageBucket = 'knowledge-sources';
    storagePath = `${input.organizationId}/${randomUUID()}-${safeFilename(
      input.file.originalname,
    )}`;
    const { error: uploadError } = await supabaseAdmin.storage
      .from(storageBucket)
      .upload(storagePath, input.file.buffer, {
        contentType: input.file.mimetype,
        upsert: false,
      });
    if (uploadError) throw uploadError;
  }

  const sourceUrl = input.sourceUrl
    ? normalizeSourceUrl(input.sourceUrl)
    : null;
  if (!sourceUrl && !storagePath) {
    throw new Error('A source URL or uploaded document is required.');
  }

  const { data: source, error: sourceError } = await supabaseAdmin
    .from('knowledge_sources')
    .insert({
      organization_id: input.organizationId,
      created_by: input.userId,
      source_type: input.sourceType,
      name: input.name.trim(),
      source_url: sourceUrl,
      storage_bucket: storageBucket,
      storage_path: storagePath,
      mime_type: input.file?.mimetype ?? null,
      original_filename: input.file?.originalname ?? null,
      byte_size: input.file?.size ?? null,
      extraction_metadata: input.file
        ? {
            sha256: createHash('sha256')
              .update(input.file.buffer)
              .digest('hex'),
          }
        : {},
    })
    .select('*')
    .single();

  if (sourceError) {
    if (storageBucket && storagePath) {
      await supabaseAdmin.storage.from(storageBucket).remove([storagePath]);
    }
    throw sourceError;
  }

  const { data: job, error: jobError } = await supabaseAdmin
    .from('ingestion_jobs')
    .insert({
      organization_id: input.organizationId,
      source_id: source.id,
      requested_by: input.userId,
    })
    .select('id')
    .single();

  if (jobError) throw jobError;
  return { source: source as KnowledgeSourceRecord, jobId: job.id };
}

export async function listKnowledgeSources(
  organizationId: string,
  options: { limit?: unknown; cursor?: unknown } = {},
): Promise<CursorPage<KnowledgeSourceRecord>> {
  const limit = parsePaginationLimit(options.limit);
  const cursor = decodeTimestampCursor(options.cursor);
  let query = supabaseAdmin
    .from('knowledge_sources')
    .select('*')
    .eq('organization_id', organizationId)
    .neq('status', 'deleted')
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
  return pageFromRows(
    ((data ?? []) as KnowledgeSourceRecord[]),
    limit,
    'created_at',
  );
}

export async function queueKnowledgeSourceRetry(input: {
  organizationId: string;
  sourceId: string;
  userId: string;
}): Promise<string> {
  const { data: source, error: sourceError } = await supabaseAdmin
    .from('knowledge_sources')
    .select('id')
    .eq('id', input.sourceId)
    .eq('organization_id', input.organizationId)
    .maybeSingle();
  if (sourceError) throw sourceError;
  if (!source) throw new Error('Knowledge source not found.');

  await supabaseAdmin
    .from('knowledge_sources')
    .update({ status: 'queued', error_message: null })
    .eq('id', input.sourceId);

  const { data, error } = await supabaseAdmin
    .from('ingestion_jobs')
    .insert({
      organization_id: input.organizationId,
      source_id: input.sourceId,
      requested_by: input.userId,
    })
    .select('id')
    .single();
  if (error) throw error;
  return data.id;
}

export async function softDeleteKnowledgeSource(input: {
  organizationId: string;
  sourceId: string;
}): Promise<void> {
  const { data: source, error: sourceLookupError } = await supabaseAdmin
    .from('knowledge_sources')
    .select('id, storage_bucket, storage_path')
    .eq('id', input.sourceId)
    .eq('organization_id', input.organizationId)
    .maybeSingle();
  if (sourceLookupError) throw sourceLookupError;
  if (!source) throw new Error('Knowledge source not found.');

  if (source.storage_bucket && source.storage_path) {
    const { error: removeError } = await supabaseAdmin.storage
      .from(source.storage_bucket)
      .remove([source.storage_path]);
    if (removeError) throw removeError;
  }

  const { data, error } = await supabaseAdmin
    .from('knowledge_sources')
    .update({
      status: 'deleted',
      storage_path: null,
      extraction_metadata: { originalDeleted: true },
    })
    .eq('id', input.sourceId)
    .eq('organization_id', input.organizationId)
    .select('id')
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('Knowledge source not found.');

  await supabaseAdmin
    .from('knowledge_notes')
    .update({ publication_status: 'archived' })
    .eq('source_id', input.sourceId)
    .eq('organization_id', input.organizationId);
  await supabaseAdmin
    .from('recipes')
    .update({ publication_status: 'archived' })
    .eq('source_id', input.sourceId)
    .eq('organization_id', input.organizationId);
}
