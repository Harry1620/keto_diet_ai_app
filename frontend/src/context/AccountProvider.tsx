import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { apiRequest } from '../lib/apiClient';
import { useAuth } from './useAuth';
import { AccountContext, type Account } from './account-context';

export function AccountProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [account, setAccount] = useState<Account | null>(null);
  const [loading, setLoading] = useState(authLoading || Boolean(user));
  const [error, setError] = useState('');

  const refreshAccount = useCallback(async () => {
    if (authLoading) {
      setLoading(true);
      return null;
    }
    if (!user) {
      setAccount(null);
      setLoading(false);
      return null;
    }

    setLoading(true);
    setError('');
    try {
      const nextAccount = await apiRequest<Account>('/api/me');
      setAccount(nextAccount);
      return nextAccount;
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : 'Unable to load your account',
      );
      return null;
    } finally {
      setLoading(false);
    }
  }, [authLoading, user]);

  useEffect(() => {
    void refreshAccount();
  }, [refreshAccount]);

  const routeOrganizationSlug = location.pathname.match(/^\/orgs\/([^/]+)/)?.[1];
  const activeOrganization = useMemo(
    () =>
      account?.organizations.find(
        (item) => item.organization.slug === routeOrganizationSlug,
      ) ?? null,
    [account, routeOrganizationSlug],
  );
  const officeSlug = new URLSearchParams(location.search).get('office');
  const activeWorkspace = useMemo(
    () =>
      activeOrganization?.workspaces.find(
        (office) => office.slug === officeSlug && !office.archived_at,
      ) ?? null,
    [activeOrganization, officeSlug],
  );

  const changeOffice = useCallback(
    (slug: string | null) => {
      const search = new URLSearchParams(location.search);
      if (slug) search.set('office', slug);
      else search.delete('office');
      const query = search.toString();
      navigate(`${location.pathname}${query ? `?${query}` : ''}`);
    },
    [location.pathname, location.search, navigate],
  );

  const value = useMemo(
    () => ({
      account,
      personalContextActive: !activeOrganization,
      activeOrganization,
      activeWorkspace,
      allOfficesSelected: !officeSlug,
      loading,
      error,
      refreshAccount,
      selectPersonal: () => navigate('/'),
      selectOrganization: (organizationId: string) => {
        const tenant = account?.organizations.find(
          (item) => item.organization.id === organizationId,
        );
        if (tenant) navigate(`/orgs/${tenant.organization.slug}`);
      },
      selectWorkspace: (workspaceId: string) => {
        const office = activeOrganization?.workspaces.find(
          (item) => item.id === workspaceId,
        );
        if (office) changeOffice(office.slug);
      },
      selectAllOffices: () => changeOffice(null),
    }),
    [
      account,
      activeOrganization,
      activeWorkspace,
      officeSlug,
      loading,
      error,
      refreshAccount,
      navigate,
      changeOffice,
    ],
  );

  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}
