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

const ORGANIZATION_STORAGE_KEY = 'nourish.activeOrganization';
const WORKSPACE_STORAGE_KEY = 'nourish.activeWorkspace';
const ALL_OFFICES_VALUE = '__all__';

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
      const storedOrganizationId =
        sessionStorage.getItem(ORGANIZATION_STORAGE_KEY) || '';
      const currentOrganization = nextAccount.organizations.find(
        (item) =>
          item.organization.id ===
          (currentOrganizationId || storedOrganizationId),
      );
      const nextOrganization =
        currentOrganization ?? nextAccount.organizations[0] ?? null;

      setActiveWorkspaceId((currentWorkspaceId) => {
        if (!nextOrganization) return '';

        const storedWorkspaceId =
          sessionStorage.getItem(WORKSPACE_STORAGE_KEY) || '';
        const preferredWorkspaceId = currentWorkspaceId || storedWorkspaceId;

        if (
          (currentWorkspaceId === null ||
            storedWorkspaceId === ALL_OFFICES_VALUE) &&
          (nextOrganization.role === 'owner' ||
            nextOrganization.role === 'admin')
        ) {
          return null;
        }

        const currentWorkspace = nextOrganization.workspaces.find(
          (workspace) =>
            workspace.id === preferredWorkspaceId && !workspace.archived_at,
        );

        return (
          currentWorkspace?.id ??
          getDefaultWorkspace(nextOrganization)?.id ??
          ''
        );
      });
      if (nextOrganization) {
        sessionStorage.setItem(
          ORGANIZATION_STORAGE_KEY,
          nextOrganization.organization.id,
        );
      }
      return nextOrganization?.organization.id ?? '';
    });
  }, []);

  const refreshAccount = useCallback(async () => {
    if (!user) {
      setAccount(null);
      setActiveOrganizationId('');
      setActiveWorkspaceId('');
      sessionStorage.removeItem(ORGANIZATION_STORAGE_KEY);
      sessionStorage.removeItem(WORKSPACE_STORAGE_KEY);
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
      const workspaceId = getDefaultWorkspace(organization)?.id ?? '';
      sessionStorage.setItem(ORGANIZATION_STORAGE_KEY, organizationId);
      sessionStorage.setItem(WORKSPACE_STORAGE_KEY, workspaceId);
      setActiveWorkspaceId(workspaceId);
    },
    [account],
  );

  const selectWorkspace = useCallback((workspaceId: string) => {
    sessionStorage.setItem(WORKSPACE_STORAGE_KEY, workspaceId);
    setActiveWorkspaceId(workspaceId);
  }, []);

  const selectAllOffices = useCallback(() => {
    sessionStorage.setItem(WORKSPACE_STORAGE_KEY, ALL_OFFICES_VALUE);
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
