import { useContext } from 'react';
import {
  AccountContext,
  type AccountContextValue,
} from './account-context';

export function useAccount(): AccountContextValue {
  const context = useContext(AccountContext);

  if (!context) {
    throw new Error('useAccount must be used within AccountProvider');
  }

  return context;
}
