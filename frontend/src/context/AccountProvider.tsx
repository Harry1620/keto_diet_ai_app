import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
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
const ORGANIZATION_NAME_STORAGE_KEY = 'nourish.activeOrganizationName';
const WORKSPACE_NAME_STORAGE_KEY = 'nourish.activeWorkspaceName';
const ALL_OFFICES_VALUE = '__all__';
const PERSONAL_CONTEXT_VALUE = '__personal__';
const DEFAULT_PERSONAL_CONTEXT = {
  available: true,
  label: 'Personal',
  workspaceLabel: 'Wellness',
};

export function AccountProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const [account, setAccount] = useState<Account | null>(null);
  const accountRef = useRef<Account | null>(null);
  const [activeOrganizationId, setActiveOrganizationId] = useState('');
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string | null>('');
  const [loading, setLoading] = useState(authLoading || Boolean(user));
  const [error, setError] = useState('');

  const applyAccount = useCallback((nextAccount: Account) => {
    const personalContext = nextAccount.personal ?? DEFAULT_PERSONAL_CONTEXT;
    accountRef.current = nextAccount;
    setAccount(nextAccount);
    setActiveOrganizationId((currentOrganizationId) => {
      const storedOrganizationId =
        sessionStorage.getItem(ORGANIZATION_STORAGE_KEY) || '';
      const personalContextSelected =
        currentOrganizationId === PERSONAL_CONTEXT_VALUE ||
        storedOrganizationId === PERSONAL_CONTEXT_VALUE;
      const currentOrganization = nextAccount.organizations.find(
        (item) =>
          item.organization.id ===
          (currentOrganizationId || storedOrganizationId),
      );
      const nextOrganization = personalContextSelected
        ? null
        : currentOrganization ?? nextAccount.organizations[0] ?? null;
      const nextContextIsPersonal =
        !nextOrganization && personalContext.available;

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
          sessionStorage.setItem(WORKSPACE_NAME_STORAGE_KEY, 'All offices');
          return null;
        }

        const currentWorkspace = nextOrganization.workspaces.find(
          (workspace) =>
            workspace.id === preferredWorkspaceId && !workspace.archived_at,
        );

        const nextWorkspaceId =
          currentWorkspace?.id ??
          getDefaultWorkspace(nextOrganization)?.id ??
          '';
        const nextWorkspace = nextOrganization.workspaces.find(
          (workspace) => workspace.id === nextWorkspaceId,
        );
        sessionStorage.setItem(
          WORKSPACE_NAME_STORAGE_KEY,
          nextWorkspace?.name || 'Choose office',
        );
        return nextWorkspaceId;
      });
      if (nextOrganization) {
        sessionStorage.setItem(
          ORGANIZATION_STORAGE_KEY,
          nextOrganization.organization.id,
        );
        sessionStorage.setItem(
          ORGANIZATION_NAME_STORAGE_KEY,
          nextOrganization.organization.name,
        );
      } else if (nextContextIsPersonal) {
        sessionStorage.setItem(
          ORGANIZATION_STORAGE_KEY,
          PERSONAL_CONTEXT_VALUE,
        );
        sessionStorage.setItem(
          ORGANIZATION_NAME_STORAGE_KEY,
          personalContext.label,
        );
        sessionStorage.setItem(
          WORKSPACE_NAME_STORAGE_KEY,
          personalContext.workspaceLabel,
        );
      }
      return nextOrganization?.organization.id ?? PERSONAL_CONTEXT_VALUE;
    });
  }, []);

  const refreshAccount = useCallback(async () => {
    if (authLoading) {
      setLoading(true);
      return null;
    }

    if (!user) {
      accountRef.current = null;
      setAccount(null);
      setActiveOrganizationId('');
      setActiveWorkspaceId('');
      sessionStorage.removeItem(ORGANIZATION_STORAGE_KEY);
      sessionStorage.removeItem(WORKSPACE_STORAGE_KEY);
      sessionStorage.removeItem(ORGANIZATION_NAME_STORAGE_KEY);
      sessionStorage.removeItem(WORKSPACE_NAME_STORAGE_KEY);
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
  }, [applyAccount, authLoading, user]);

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

  const personalContextActive =
    activeOrganizationId === PERSONAL_CONTEXT_VALUE ||
    Boolean(
      (account?.personal ?? DEFAULT_PERSONAL_CONTEXT).available &&
        !activeOrganization,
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
        accountRef.current?.organizations.find(
          (item) => item.organization.id === organizationId,
        ) ?? null;

      if (!organization) return;

      setActiveOrganizationId(organizationId);
      const workspaceId = getDefaultWorkspace(organization)?.id ?? '';
      sessionStorage.setItem(ORGANIZATION_STORAGE_KEY, organizationId);
      sessionStorage.setItem(WORKSPACE_STORAGE_KEY, workspaceId);
      sessionStorage.setItem(
        ORGANIZATION_NAME_STORAGE_KEY,
        organization?.organization.name || '',
      );
      sessionStorage.setItem(
        WORKSPACE_NAME_STORAGE_KEY,
        getDefaultWorkspace(organization)?.name || 'Choose office',
      );
      setActiveWorkspaceId(workspaceId);
    },
    [],
  );

  const selectPersonal = useCallback(() => {
    const personalContext =
      accountRef.current?.personal ?? DEFAULT_PERSONAL_CONTEXT;
    if (!personalContext.available) return;

    sessionStorage.setItem(ORGANIZATION_STORAGE_KEY, PERSONAL_CONTEXT_VALUE);
    sessionStorage.removeItem(WORKSPACE_STORAGE_KEY);
    sessionStorage.setItem(ORGANIZATION_NAME_STORAGE_KEY, personalContext.label);
    sessionStorage.setItem(
      WORKSPACE_NAME_STORAGE_KEY,
      personalContext.workspaceLabel,
    );
    setActiveOrganizationId(PERSONAL_CONTEXT_VALUE);
    setActiveWorkspaceId('');
  }, []);

  const selectWorkspace = useCallback(
    (workspaceId: string) => {
      const workspace = accountRef.current?.organizations
        .flatMap((organization) => organization.workspaces)
        .find((item) => item.id === workspaceId);

      if (!workspace) return;

      sessionStorage.setItem(WORKSPACE_STORAGE_KEY, workspaceId);
      sessionStorage.setItem(
        WORKSPACE_NAME_STORAGE_KEY,
        workspace?.name || 'Choose office',
      );
      setActiveWorkspaceId(workspaceId);
    },
    [],
  );

  const selectAllOffices = useCallback(() => {
    sessionStorage.setItem(WORKSPACE_STORAGE_KEY, ALL_OFFICES_VALUE);
    sessionStorage.setItem(WORKSPACE_NAME_STORAGE_KEY, 'All offices');
    setActiveWorkspaceId(null);
  }, []);

  const value = useMemo(
    () => ({
      account,
      personalContextActive,
      activeOrganization,
      activeWorkspace,
      allOfficesSelected: activeWorkspaceId === null,
      loading,
      error,
      refreshAccount,
      selectPersonal,
      selectOrganization,
      selectWorkspace,
      selectAllOffices,
    }),
    [
      account,
      personalContextActive,
      activeOrganization,
      activeWorkspace,
      activeWorkspaceId,
      error,
      loading,
      refreshAccount,
      selectPersonal,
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
