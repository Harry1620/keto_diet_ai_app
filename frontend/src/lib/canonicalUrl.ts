const CANONICAL_PRODUCTION_ORIGIN = 'https://keto-diet-ai-app.vercel.app';
const CANONICAL_PRODUCTION_HOST = 'keto-diet-ai-app.vercel.app';

function isKetoDietVercelHost(hostname: string): boolean {
  return (
    hostname !== CANONICAL_PRODUCTION_HOST &&
    hostname.startsWith('keto-diet-ai-app') &&
    hostname.endsWith('.vercel.app')
  );
}

export function getCanonicalRedirectUrl(location: Location): string | null {
  if (!isKetoDietVercelHost(location.hostname)) return null;

  return `${CANONICAL_PRODUCTION_ORIGIN}${location.pathname}${location.search}${location.hash}`;
}

