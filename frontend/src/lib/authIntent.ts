export type AuthIntentType = 'individual' | 'organization' | 'invitation';

export interface AuthIntent {
  type: AuthIntentType;
  returnTo?: string;
}

const AUTH_INTENT_STORAGE_KEY = 'nourish.authIntent';

function isAuthIntentType(value: unknown): value is AuthIntentType {
  return (
    value === 'individual' ||
    value === 'organization' ||
    value === 'invitation'
  );
}

export function getAuthIntent(): AuthIntent | null {
  const storedIntent = sessionStorage.getItem(AUTH_INTENT_STORAGE_KEY);
  if (!storedIntent) return null;

  try {
    const parsedIntent = JSON.parse(storedIntent) as Partial<AuthIntent>;
    if (!isAuthIntentType(parsedIntent.type)) return null;

    return {
      type: parsedIntent.type,
      returnTo:
        typeof parsedIntent.returnTo === 'string'
          ? parsedIntent.returnTo
          : undefined,
    };
  } catch {
    return null;
  }
}

export function setAuthIntent(intent: AuthIntent) {
  sessionStorage.setItem(AUTH_INTENT_STORAGE_KEY, JSON.stringify(intent));
}

export function clearAuthIntent() {
  sessionStorage.removeItem(AUTH_INTENT_STORAGE_KEY);
}

export function getIntentFromSearch(search: string): AuthIntent | null {
  const intent = new URLSearchParams(search).get('intent');
  if (intent === 'individual' || intent === 'organization') {
    return { type: intent };
  }
  return null;
}
