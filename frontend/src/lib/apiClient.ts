const DEFAULT_API_BASE = import.meta.env.DEV
  ? ''
  : 'https://keto-diet-api.onrender.com';
export const API_BASE = (import.meta.env.VITE_API_URL || DEFAULT_API_BASE)
  .trim()
  .replace(/\/$/, '');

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
    const message =
      body &&
      typeof body === 'object' &&
      'error' in body &&
      typeof body.error === 'string'
        ? body.error
        : 'Request failed';
    throw new ApiRequestError(
      message,
      response.status,
      body && typeof body === 'object'
        ? (body as Record<string, unknown>)
        : null,
    );
  }

  return body as T;
}

export async function apiRequest<T>(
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
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    method: options.method ?? 'POST',
    body: formData,
  });
  return readResponse<T>(response);
}
