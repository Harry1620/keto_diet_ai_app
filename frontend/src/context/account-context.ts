import { createContext } from 'react';

export type AppRole = 'admin' | 'practitioner' | 'client';
export type PlanTier = 'starter' | 'professional' | 'enterprise';

export interface AccountMembership {
  id: string;
  role: AppRole;
  organization_id: string;
  workspace_id: string;
  organizations: {
    id: string;
    name: string;
    slug: string;
    plan: PlanTier;
  } | null;
  workspaces: {
    id: string;
    name: string;
    is_default: boolean;
  } | null;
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
  memberships: AccountMembership[];
}

export interface AccountContextValue {
  account: Account | null;
  loading: boolean;
  error: string;
  refreshAccount: () => Promise<void>;
}

export const AccountContext = createContext<AccountContextValue | null>(null);
