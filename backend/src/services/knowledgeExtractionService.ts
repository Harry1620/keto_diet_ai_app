import dns from 'dns/promises';
import net from 'net';
import { load } from 'cheerio';
import { Readability } from '@mozilla/readability';
import { JSDOM } from 'jsdom';
import mammoth from 'mammoth';
import pdfParse from 'pdf-parse';
import { YoutubeTranscript } from 'youtube-transcript';
import type { KnowledgeSourceRecord } from './knowledgeSourceService';

export interface ExtractedKnowledgeDocument {
  sourcePath: string;
  title: string;
  text: string;
  sourceUrl: string | null;
  metadata: Record<string, unknown>;
}

const PRIVATE_IPV4 = [
  /^10\./,
  /^127\./,
  /^169\.254\./,
  /^172\.(1[6-9]|2\d|3[01])\./,
  /^192\.168\./,
  /^0\./,
];

export function isPrivateAddress(address: string): boolean {
  if (address === '::1' || address.startsWith('fc') || address.startsWith('fd')) {
    return true;
  }
  if (address.startsWith('fe80:')) return true;
  return net.isIPv4(address) && PRIVATE_IPV4.some((pattern) => pattern.test(address));
}

export async function assertPublicUrl(value: string): Promise<URL> {
  const url = new URL(value);
  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new Error('Only HTTP and HTTPS URLs are supported.');
  }
  const addresses = await dns.lookup(url.hostname, { all: true });
  if (addresses.length === 0 || addresses.some(({ address }) => isPrivateAddress(address))) {
    throw new Error('Private or unresolved network addresses are not allowed.');
  }
  return url;
}

async function fetchPublicHtml(urlValue: string): Promise<{
  finalUrl: string;
  html: string;
}> {
  await assertPublicUrl(urlValue);
  const response = await fetch(urlValue, {
    headers: {
      'User-Agent': 'KetoAIKnowledgeBot/1.0',
      Accept: 'text/html,application/xhtml+xml',
    },
    redirect: 'manual',
    signal: AbortSignal.timeout(15_000),
  });

  if (response.status >= 300 && response.status < 400) {
    const location = response.headers.get('location');
    if (!location) throw new Error('Source redirected without a location.');
    const redirected = new URL(location, urlValue).toString();
    await assertPublicUrl(redirected);
    return fetchPublicHtml(redirected);
  }
  if (!response.ok) throw new Error(`Source returned HTTP ${response.status}.`);

  const contentType = response.headers.get('content-type') ?? '';
  if (!contentType.includes('text/html')) {
    throw new Error('URL source did not return HTML content.');
  }
  return { finalUrl: response.url || urlValue, html: await response.text() };
}

function extractHtmlDocument(
  html: string,
  url: string,
): ExtractedKnowledgeDocument {
  const dom = new JSDOM(html, { url });
  const readable = new Readability(dom.window.document).parse();
  if (readable?.textContent?.trim()) {
    return {
      sourcePath: url,
      title: readable.title?.trim() || new URL(url).hostname,
      text: readable.textContent
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 250_000),
      sourceUrl: url,
      metadata: {
        extractor: 'mozilla_readability',
        excerpt: readable.excerpt,
        byline: readable.byline,
      },
    };
  }

  const $ = load(html);
  $('script, style, nav, footer, form, noscript, iframe').remove();
  const title =
    $('meta[property="og:title"]').attr('content')?.trim() ||
    $('title').first().text().trim() ||
    $('h1').first().text().trim() ||
    new URL(url).hostname;
  const root = $('article').first().length
    ? $('article').first()
    : $('main').first().length
      ? $('main').first()
      : $('body');
  const text = root
    .text()
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 250_000);
  return {
    sourcePath: url,
    title,
    text,
    sourceUrl: url,
    metadata: { extractor: 'html_fallback' },
  };
}

function discoverSameOriginLinks(
  html: string,
  currentUrl: string,
  rootOrigin: string,
): string[] {
  const $ = load(html);
  const links = new Set<string>();
  $('a[href]').each((_index, element) => {
    try {
      const candidate = new URL($(element).attr('href')!, currentUrl);
      candidate.hash = '';
      if (
        candidate.origin === rootOrigin &&
        ['http:', 'https:'].includes(candidate.protocol)
      ) {
        links.add(candidate.toString());
      }
    } catch {
      // Ignore malformed links.
    }
  });
  return [...links];
}

async function extractWebsite(
  sourceUrl: string,
): Promise<ExtractedKnowledgeDocument[]> {
  const root = new URL(sourceUrl);
  const queue: Array<{ url: string; depth: number }> = [{ url: sourceUrl, depth: 0 }];
  const visited = new Set<string>();
  const documents: ExtractedKnowledgeDocument[] = [];

  while (queue.length > 0 && documents.length < 50) {
    const next = queue.shift()!;
    if (visited.has(next.url)) continue;
    visited.add(next.url);

    const { finalUrl, html } = await fetchPublicHtml(next.url);
    const document = extractHtmlDocument(html, finalUrl);
    if (document.text.length >= 200) documents.push(document);

    if (next.depth < 2) {
      for (const link of discoverSameOriginLinks(html, finalUrl, root.origin)) {
        if (!visited.has(link)) queue.push({ url: link, depth: next.depth + 1 });
      }
    }
  }
  return documents;
}

function getYouTubeVideoId(value: string): string {
  const url = new URL(value);
  if (url.hostname.includes('youtu.be')) return url.pathname.slice(1);
  return url.searchParams.get('v') ?? url.pathname.split('/').filter(Boolean).pop() ?? '';
}

async function extractYouTubeVideo(
  sourceUrl: string,
): Promise<ExtractedKnowledgeDocument> {
  const videoId = getYouTubeVideoId(sourceUrl);
  if (!videoId) throw new Error('Unable to determine the YouTube video ID.');
  const transcript = await YoutubeTranscript.fetchTranscript(videoId);
  const text = transcript.map((part) => part.text).join(' ').trim();
  if (!text) throw new Error('No transcript is available for this video.');
  return {
    sourcePath: `youtube/${videoId}`,
    title: `YouTube video ${videoId}`,
    text,
    sourceUrl,
    metadata: { extractor: 'youtube_transcript', videoId },
  };
}

async function listChannelVideos(sourceUrl: string): Promise<string[]> {
  const apiKey = process.env.YOUTUBE_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('YOUTUBE_API_KEY is required for channel ingestion.');
  }
  const url = new URL(sourceUrl);
  let channelId =
    url.searchParams.get('channel_id') ||
    (url.pathname.includes('/channel/')
      ? url.pathname.split('/channel/')[1]?.split('/')[0]
      : null);
  const handle = url.pathname
    .split('/')
    .find((part) => part.startsWith('@'))
    ?.slice(1);
  if (!channelId && handle) {
    const channelEndpoint = new URL(
      'https://www.googleapis.com/youtube/v3/channels',
    );
    channelEndpoint.search = new URLSearchParams({
      key: apiKey,
      part: 'id',
      forHandle: handle,
    }).toString();
    const channelResponse = await fetch(channelEndpoint);
    if (!channelResponse.ok) {
      throw new Error(`YouTube API returned ${channelResponse.status}.`);
    }
    const channelBody = (await channelResponse.json()) as {
      items?: Array<{ id?: string }>;
    };
    channelId = channelBody.items?.[0]?.id ?? null;
  }
  if (!channelId) {
    throw new Error(
      'Use a YouTube channel URL containing /channel/{channelId}.',
    );
  }

  const endpoint = new URL('https://www.googleapis.com/youtube/v3/search');
  endpoint.search = new URLSearchParams({
    key: apiKey,
    channelId,
    part: 'snippet',
    order: 'date',
    type: 'video',
    maxResults: '50',
  }).toString();
  const response = await fetch(endpoint);
  if (!response.ok) throw new Error(`YouTube API returned ${response.status}.`);
  const body = (await response.json()) as {
    items?: Array<{ id?: { videoId?: string } }>;
  };
  return (body.items ?? [])
    .map((item) => item.id?.videoId)
    .filter((videoId): videoId is string => Boolean(videoId));
}

async function downloadStoredSource(source: KnowledgeSourceRecord): Promise<Buffer> {
  if (!source.storage_bucket || !source.storage_path) {
    throw new Error('Stored source file is missing.');
  }
  const { supabaseAdmin } = await import('../config/supabase');
  const { data, error } = await supabaseAdmin.storage
    .from(source.storage_bucket)
    .download(source.storage_path);
  if (error) throw error;
  return Buffer.from(await data.arrayBuffer());
}

export async function extractKnowledgeSource(
  source: KnowledgeSourceRecord,
): Promise<ExtractedKnowledgeDocument[]> {
  if (source.source_type === 'website') {
    return extractWebsite(source.source_url!);
  }
  if (source.source_type === 'article') {
    const { finalUrl, html } = await fetchPublicHtml(source.source_url!);
    return [extractHtmlDocument(html, finalUrl)];
  }
  if (source.source_type === 'youtube_video') {
    return [await extractYouTubeVideo(source.source_url!)];
  }
  if (source.source_type === 'youtube_channel') {
    const videoIds = await listChannelVideos(source.source_url!);
    const documents: ExtractedKnowledgeDocument[] = [];
    for (const videoId of videoIds) {
      try {
        documents.push(
          await extractYouTubeVideo(`https://www.youtube.com/watch?v=${videoId}`),
        );
      } catch {
        // Continue when individual videos have no transcript.
      }
    }
    return documents;
  }

  const buffer = await downloadStoredSource(source);
  if (
    source.source_type === 'docx' ||
    source.mime_type ===
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    const result = await mammoth.extractRawText({ buffer });
    return [
      {
        sourcePath: source.original_filename ?? source.id,
        title: source.name,
        text: result.value,
        sourceUrl: null,
        metadata: { extractor: 'docx', messages: result.messages },
      },
    ];
  }

  const result = await pdfParse(buffer);
  if (!result.text.trim()) {
    throw new Error('No digital text was found in this knowledge PDF.');
  }
  return [
    {
      sourcePath: source.original_filename ?? source.id,
      title: source.name,
      text: result.text,
      sourceUrl: null,
      metadata: { extractor: 'pdf', pages: result.numpages },
    },
  ];
}
