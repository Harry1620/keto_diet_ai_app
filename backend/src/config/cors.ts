import 'dotenv/config';

const LOCAL_ORIGINS = new Set([
  'http://localhost:5173',
  'http://127.0.0.1:5173',
]);

function parseOrigins(value: string | undefined): Set<string> {
  return new Set(
    (value || '')
      .split(',')
      .map((origin) => origin.trim().replace(/\/$/, ''))
      .filter(Boolean),
  );
}

const configuredOrigins = parseOrigins(
  process.env.FRONTEND_URLS || process.env.FRONTEND_URL,
);

function isDevelopmentOrigin(origin: string): boolean {
  if (process.env.NODE_ENV === 'production') return false;

  try {
    const url = new URL(origin);
    return url.protocol === 'http:' && url.port === '5173';
  } catch {
    return false;
  }
}

function matchesConfiguredOrigin(origin: string): boolean {
  return Array.from(configuredOrigins).some((pattern) => {
    if (!pattern.includes('*')) return pattern === origin;

    const escapedPattern = pattern
      .split('*')
      .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
      .join('.*');

    return new RegExp(`^${escapedPattern}$`).test(origin);
  });
}

export function isAllowedOrigin(origin: string | undefined): boolean {
  if (!origin) return true;

  const normalizedOrigin = origin.replace(/\/$/, '');

  return (
    LOCAL_ORIGINS.has(normalizedOrigin) ||
    isDevelopmentOrigin(normalizedOrigin) ||
    matchesConfiguredOrigin(normalizedOrigin)
  );
}
