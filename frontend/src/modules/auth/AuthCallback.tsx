import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAccount, useAuth } from '../../context';
import { clearAuthIntent, getAuthIntent } from '../../lib/authIntent';

export default function AuthCallback() {
  const { user, loading } = useAuth();
  const {
    account,
    loading: accountLoading,
    selectOrganization,
    selectPersonal,
  } = useAccount();
  const navigate = useNavigate();

  useEffect(() => {
    if (loading || accountLoading || !user || !account) return;

    const intent = getAuthIntent();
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
      selectOrganization(account.organizations[0].organization.id);
    } else if (intent?.type === 'individual') {
      selectPersonal();
    }

    const destination = intent?.returnTo || '/';
    clearAuthIntent();
    navigate(destination, { replace: true });
  }, [
    account,
    accountLoading,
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
