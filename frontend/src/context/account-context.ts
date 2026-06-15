import { createContext } from 'react';

export type OrganizationRole = 'owner' | 'admin' | 'practitioner' | 'client';
export type PlanTier = 'starter' | 'professional' | 'enterprise';

export interface TenantWorkspace {
  id: string;
  organization_id: string;
  name: string;
  slug: string;
  is_default: boolean;
  archived_at: string | null;
}

export interface TenantOrganization {
  membershipId: string;
  role: OrganizationRole;
  defaultWorkspaceId: string | null;
  organization: {
    id: string;
    name: string;
    slug: string;
    plan: PlanTier;
  };
  workspaces: TenantWorkspace[];
}

export interface PersonalAccountContext {
  available: boolean;
  label: string;
  workspaceLabel: string;
}

export interface Account {
  user: {
    id: string;
    email: string | null;
  };
  profile: {
    id: string;
    full_name: string;
    phone: string | null;
    practitioner_type: string | null;
  };
  personal?: PersonalAccountContext;
  organizations: TenantOrganization[];
}

export interface AccountContextValue {
  account: Account | null;
  personalContextActive: boolean;
  activeOrganization: TenantOrganization | null;
  activeWorkspace: TenantWorkspace | null;
  allOfficesSelected: boolean;
  loading: boolean;
  error: string;
  refreshAccount: () => Promise<Account | null>;
  selectPersonal: () => void;
  selectOrganization: (organizationId: string) => void;
  selectWorkspace: (workspaceId: string) => void;
  selectAllOffices: () => void;
}

export const AccountContext = createContext<AccountContextValue | null>(null);
