import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useAccount, useAuth } from '../../context';
import { apiRequest, publicApiRequest } from '../../lib/apiClient';
import { setAuthIntent } from '../../lib/authIntent';
import '../clients/clients.css';

interface TeamInvitationDetails {
  email: string;
  role: string;
  expires_at: string;
  status: 'pending' | 'accepted' | 'revoked' | 'expired';
  organization: {
    id: string;
    name: string;
  } | null;
}

export default function TeamInvitationPage() {
  const { token = '' } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { user, loading: authLoading, signOut } = useAuth();
  const { refreshAccount, selectOrganization } = useAccount();
  const [invitation, setInvitation] = useState<TeamInvitationDetails | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [accepting, setAccepting] = useState(false);
  const [switchingAccount, setSwitchingAccount] = useState(false);
  const [error, setError] = useState('');
  const invitationEmail = invitation?.email.toLowerCase();
  const signedInEmail = user?.email?.toLowerCase();
  const emailMismatch = Boolean(
    invitationEmail && signedInEmail && invitationEmail !== signedInEmail,
  );

  useEffect(() => {
    void publicApiRequest<TeamInvitationDetails>(
      `/api/member-invitations/${token}`,
    )
      .then(setInvitation)
      .catch((caughtError) =>
        setError(
          caughtError instanceof Error
            ? caughtError.message
            : 'Invitation not found',
        ),
      )
      .finally(() => setLoading(false));
  }, [token]);

  async function acceptInvitation() {
    if (!user) {
      const returnTo = `${location.pathname}${location.search}`;
      setAuthIntent({ type: 'invitation', returnTo });
      navigate('/auth', { state: { from: returnTo } });
      return;
    }

    setAccepting(true);
    setError('');
    try {
      const accepted = await apiRequest<{
        organization_id: string;
        membership_id: string;
        role: string;
      }>(`/api/member-invitations/${token}/accept`, { method: 'POST' });
      await refreshAccount();
      selectOrganization(accepted.organization_id);
      navigate('/', { replace: true });
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : 'Unable to accept invitation',
      );
    } finally {
      setAccepting(false);
    }
  }

  async function switchAccount() {
    const returnTo = `${location.pathname}${location.search}`;
    setSwitchingAccount(true);
    setError('');
    setAuthIntent({ type: 'invitation', returnTo });

    try {
      await signOut();
      navigate('/auth', { replace: true, state: { from: returnTo } });
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : 'Unable to switch accounts',
      );
      setSwitchingAccount(false);
    }
  }

  return (
    <main className="invitation-page">
      <section className="invitation-card">
        <span className="invitation-brand">Nourish Practice</span>
        {loading ? (
          <h1>Loading your team invitation...</h1>
        ) : error && !invitation ? (
          <>
            <h1>This invitation is unavailable.</h1>
            <p className="clients-alert">{error}</p>
          </>
        ) : invitation ? (
          <>
            <span className="clients-kicker">Organization invitation</span>
            <h1>Join {invitation.organization?.name || 'this organization'}.</h1>
            <p>
              You have been invited as <strong>{invitation.role}</strong> using{' '}
              <strong>{invitation.email}</strong>.
            </p>
            <div className="invitation-meta">
              <span>Status</span>
              <strong>{invitation.status}</strong>
              <span>Expires</span>
              <strong>
                {new Date(invitation.expires_at).toLocaleDateString()}
              </strong>
            </div>
            {user?.email && (
              <p className="invitation-signed-in">
                Signed in as <strong>{user.email}</strong>
              </p>
            )}
            {emailMismatch && (
              <p className="clients-alert">
                This invitation belongs to {invitation.email}. Sign in with
                that email address to accept it.
              </p>
            )}
            {error && <p className="clients-alert">{error}</p>}
            {invitation.status === 'pending' && emailMismatch && (
              <button
                className="invitation-switch-account"
                type="button"
                disabled={authLoading || switchingAccount}
                onClick={() => void switchAccount()}
              >
                {switchingAccount
                  ? 'Switching account...'
                  : `Sign in as ${invitation.email}`}
              </button>
            )}
            {invitation.status === 'pending' && !emailMismatch && (
              <button
                type="button"
                disabled={authLoading || accepting}
                onClick={() => void acceptInvitation()}
              >
                {accepting
                  ? 'Joining organization...'
                  : user
                    ? 'Accept invitation'
                    : 'Sign in to accept'}
              </button>
            )}
            {invitation.status !== 'pending' && (
              <button type="button" onClick={() => navigate('/welcome')}>
                Continue to Nourish
              </button>
            )}
          </>
        ) : null}
      </section>
    </main>
  );
}
