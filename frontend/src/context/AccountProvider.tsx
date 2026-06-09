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
  type TenantOrganization,
} from './account-context';

function getDefaultWorkspace(organization: TenantOrganization | null) {
  if (!organization) return null;

  return (
    organization.workspaces.find(
      (workspace) =>
        workspace.id === organization.defaultWorkspaceId &&
        !workspace.archived_at,
    ) ??
    organization.workspaces.find((workspace) => !workspace.archived_at) ??
    null
  );
}

export function AccountProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [account, setAccount] = useState<Account | null>(null);
  const [activeOrganizationId, setActiveOrganizationId] = useState('');
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string | null>('');
  const [loading, setLoading] = useState(Boolean(user));
  const [error, setError] = useState('');

  const applyAccount = useCallback((nextAccount: Account) => {
    setAccount(nextAccount);
    setActiveOrganizationId((currentOrganizationId) => {
      const currentOrganization = nextAccount.organizations.find(
        (item) => item.organization.id === currentOrganizationId,
      );
      const nextOrganization =
        currentOrganization ?? nextAccount.organizations[0] ?? null;

      setActiveWorkspaceId((currentWorkspaceId) => {
        if (!nextOrganization) return '';

        if (
          currentWorkspaceId === null &&
          (nextOrganization.role === 'owner' ||
            nextOrganization.role === 'admin')
        ) {
          return null;
        }

        const currentWorkspace = nextOrganization.workspaces.find(
          (workspace) =>
            workspace.id === currentWorkspaceId && !workspace.archived_at,
        );

        return (
          currentWorkspace?.id ??
          getDefaultWorkspace(nextOrganization)?.id ??
          ''
        );
      });
      return nextOrganization?.organization.id ?? '';
    });
  }, []);

  const refreshAccount = useCallback(async () => {
    if (!user) {
      setAccount(null);
      setActiveOrganizationId('');
      setActiveWorkspaceId('');
      setLoading(false);
      return null;
    }

    setLoading(true);
    setError('');

    try {
      const nextAccount = await apiRequest<Account>('/api/me');
      applyAccount(nextAccount);
      return nextAccount;
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : 'Unable to load your workspace',
      );
      return null;
    } finally {
      setLoading(false);
    }
  }, [applyAccount, user]);

  useEffect(() => {
    void refreshAccount();
  }, [refreshAccount]);

  const activeOrganization = useMemo(
    () =>
      account?.organizations.find(
        (item) => item.organization.id === activeOrganizationId,
      ) ?? null,
    [account, activeOrganizationId],
  );

  const activeWorkspace = useMemo(
    () =>
      activeOrganization?.workspaces.find(
        (workspace) => workspace.id === activeWorkspaceId,
      ) ?? null,
    [activeOrganization, activeWorkspaceId],
  );

  const selectOrganization = useCallback(
    (organizationId: string) => {
      const organization =
        account?.organizations.find(
          (item) => item.organization.id === organizationId,
        ) ?? null;

      setActiveOrganizationId(organizationId);
      setActiveWorkspaceId(getDefaultWorkspace(organization)?.id ?? '');
    },
    [account],
  );

  const selectWorkspace = useCallback((workspaceId: string) => {
    setActiveWorkspaceId(workspaceId);
  }, []);

  const selectAllOffices = useCallback(() => {
    setActiveWorkspaceId(null);
  }, []);

  const value = useMemo(
    () => ({
      account,
      activeOrganization,
      activeWorkspace,
      allOfficesSelected: activeWorkspaceId === null,
      loading,
      error,
      refreshAccount,
      selectOrganization,
      selectWorkspace,
      selectAllOffices,
    }),
    [
      account,
      activeOrganization,
      activeWorkspace,
      activeWorkspaceId,
      error,
      loading,
      refreshAccount,
      selectAllOffices,
      selectOrganization,
      selectWorkspace,
    ],
  );

  return (
    <AccountContext.Provider value={value}>
      {children}
    </AccountContext.Provider>
  );
}
