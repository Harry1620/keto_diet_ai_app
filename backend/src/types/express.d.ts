import type { User } from '@supabase/supabase-js';
import type { TenantContext } from './tenant';

declare global {
  namespace Express {
    interface Request {
      user?: User;
      accessToken?: string;
      tenant?: TenantContext;
    }
  }
}

export {};
