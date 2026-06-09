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

export function isAllowedOrigin(origin: string | undefined): boolean {
  if (!origin) return true;

  const normalizedOrigin = origin.replace(/\/$/, '');

  return (
    LOCAL_ORIGINS.has(normalizedOrigin) ||
    configuredOrigins.has(normalizedOrigin)
  );
}
