import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAccount, useAuth } from '../../context';
import { clearAuthIntent, getAuthIntent } from '../../lib/authIntent';
import {
  getPendingKnowledgeSetup,
  getPendingKnowledgeSetupRoute,
} from '../../lib/pendingKnowledgeSetup';

export default function AuthCallback() {
  const { user, loading } = useAuth();
  const {
    account,
    activeOrganization,
    loading: accountLoading,
    selectOrganization,
    selectPersonal,
  } = useAccount();
  const navigate = useNavigate();

  useEffect(() => {
    if (loading || accountLoading || !user || !account) return;

    const intent = getAuthIntent();
    const pendingSetup = getPendingKnowledgeSetup();
    if (intent?.type === 'invitation' && intent.returnTo) {
      clearAuthIntent();
      navigate(intent.returnTo, { replace: true });
      return;
    }

    if (intent?.type === 'organization' && !account.organizations.length) {
      clearAuthIntent();
      navigate('/onboarding', { replace: true });
      return;
    }

    if (intent?.type === 'organization' && account.organizations.length) {
      if (!activeOrganization) {
        selectOrganization(account.organizations[0].organization.id);
      }
    } else if (intent?.type === 'individual') {
      selectPersonal();
    }

    const canContinueKnowledgeSetup =
      pendingSetup &&
      intent?.type !== 'individual' &&
      intent?.type !== 'invitation';
    const destination = canContinueKnowledgeSetup
      ? getPendingKnowledgeSetupRoute(pendingSetup)
      : intent?.returnTo || '/';
    clearAuthIntent();
    navigate(destination, { replace: true });
  }, [
    account,
    accountLoading,
    activeOrganization,
    loading,
    navigate,
    selectOrganization,
    selectPersonal,
    user,
  ]);

  return (
    <div className="auth-callback">
      <div className="auth-callback-pulse" />
      <p>Securing your workspace...</p>
    </div>
  );
}
