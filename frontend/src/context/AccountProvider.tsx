import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { apiRequest } from '../lib/apiClient';
import { useAuth } from './useAuth';
import {
  AccountContext,
  type Account,
} from './account-context';

export function AccountProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [account, setAccount] = useState<Account | null>(null);
  const [loading, setLoading] = useState(Boolean(user));
  const [error, setError] = useState('');

  const refreshAccount = useCallback(async () => {
    if (!user) {
      setAccount(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');

    try {
      setAccount(await apiRequest<Account>('/api/me'));
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : 'Unable to load your workspace',
      );
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void refreshAccount();
  }, [refreshAccount]);

  const value = useMemo(
    () => ({ account, loading, error, refreshAccount }),
    [account, error, loading, refreshAccount],
  );

  return (
    <AccountContext.Provider value={value}>
      {children}
    </AccountContext.Provider>
  );
}
