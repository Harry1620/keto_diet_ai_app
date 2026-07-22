import { supabase } from './supabase';

const DEFAULT_API_BASE = import.meta.env.DEV
  ? 'http://localhost:8000'
  : 'https://keto-diet-api.onrender.com';
const API_BASE = (import.meta.env.VITE_API_URL || DEFAULT_API_BASE).trim();
const ORGANIZATION_STORAGE_KEY = 'nourish.activeOrganization';
const PERSONAL_CONTEXT_VALUE = '__personal__';

export class ApiRequestError extends Error {
  status: number;
  body: Record<string, unknown> | null;

  constructor(
    message: string,
    status: number,
    body: Record<string, unknown> | null,
  ) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
    this.body = body;
  }
}

async function readResponse<T>(response: Response): Promise<T> {
  const body = (await response.json().catch(() => null)) as
    | { error?: string }
    | T
    | null;

  if (!response.ok) {
    const errorMessage =
      body &&
      typeof body === 'object' &&
      'error' in body &&
      typeof body.error === 'string'
        ? body.error
        : null;
    throw new ApiRequestError(
      errorMessage || 'Request failed',
      response.status,
      body && typeof body === 'object'
        ? (body as Record<string, unknown>)
        : null,
    );
  }

  return body as T;
}

function tenantHeaders(): Record<string, string> {
  const organizationId = sessionStorage.getItem(ORGANIZATION_STORAGE_KEY);
  if (!organizationId || organizationId === PERSONAL_CONTEXT_VALUE) return {};
  return { 'X-Organization-Id': organizationId };
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    throw new Error('Authentication required');
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.access_token}`,
      ...tenantHeaders(),
      ...options.headers,
    },
  });

  return readResponse<T>(response);
}

export async function publicApiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });
  return readResponse<T>(response);
}

export async function apiFormRequest<T>(
  path: string,
  formData: FormData,
  options: Omit<RequestInit, 'body'> = {},
): Promise<T> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) throw new Error('Authentication required');

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    method: options.method ?? 'POST',
    headers: {
      Authorization: `Bearer ${session.access_token}`,
      ...tenantHeaders(),
      ...options.headers,
    },
    body: formData,
  });
  return readResponse<T>(response);
}

export async function apiBlobRequest(
  path: string,
  options: RequestInit = {},
): Promise<Blob> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) throw new Error('Authentication required');

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${session.access_token}`,
      ...tenantHeaders(),
      ...options.headers,
    },
  });
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as {
      error?: string;
    } | null;
    throw new Error(body?.error || 'Request failed');
  }
  return response.blob();
}
