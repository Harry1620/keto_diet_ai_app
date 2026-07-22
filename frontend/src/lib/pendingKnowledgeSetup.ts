export type PendingKnowledgeSetup =
  | { kind: 'url'; url: string; stagedAt: string }
  | { kind: 'ai_recipe_coverage'; stagedAt: string };

export type PendingKnowledgeSetupInput =
  | { kind: 'url'; url: string }
  | { kind: 'ai_recipe_coverage' };

const STORAGE_KEY = 'nourish.pendingKnowledgeSetup';
const MAX_AGE_MS = 24 * 60 * 60 * 1000;

export function validateKnowledgeUrl(value: string): string {
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 2048) {
    throw new Error('Enter a recipe URL up to 2,048 characters.');
  }
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    throw new Error('Enter a complete recipe URL, including https://.');
  }
  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new Error('Only HTTP and HTTPS recipe links are supported.');
  }
  return url.toString();
}

export function setPendingKnowledgeSetup(
  value: PendingKnowledgeSetupInput,
): PendingKnowledgeSetup {
  const stagedAt = new Date().toISOString();
  const normalized: PendingKnowledgeSetup = value.kind === 'url'
    ? { kind: 'url', url: validateKnowledgeUrl(value.url), stagedAt }
    : { kind: 'ai_recipe_coverage', stagedAt };
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
  return normalized;
}

export function clearPendingKnowledgeSetup(): void {
  sessionStorage.removeItem(STORAGE_KEY);
}

export function getPendingKnowledgeSetup(): PendingKnowledgeSetup | null {
  const stored = sessionStorage.getItem(STORAGE_KEY);
  if (!stored) return null;
  try {
    const value = JSON.parse(stored) as Partial<PendingKnowledgeSetup>;
    const stagedAt = typeof value.stagedAt === 'string' ? value.stagedAt : '';
    const age = Date.now() - new Date(stagedAt).getTime();
    if (!stagedAt || !Number.isFinite(age) || age < 0 || age > MAX_AGE_MS) {
      clearPendingKnowledgeSetup();
      return null;
    }
    if (value.kind === 'url' && typeof value.url === 'string') {
      return { kind: 'url', url: validateKnowledgeUrl(value.url), stagedAt };
    }
    if (value.kind === 'ai_recipe_coverage') {
      return { kind: 'ai_recipe_coverage', stagedAt };
    }
  } catch {
    clearPendingKnowledgeSetup();
  }
  return null;
}

export function getPendingKnowledgeSetupRoute(
  value: PendingKnowledgeSetup,
): string {
  return value.kind === 'url' ? '/knowledge?setup=url' : '/knowledge?setup=ai';
}

export const pendingKnowledgeSetupRoute = getPendingKnowledgeSetupRoute;
