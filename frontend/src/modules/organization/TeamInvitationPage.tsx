import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useAccount, useAuth } from '../../context';
import { apiRequest, publicApiRequest } from '../../lib/apiClient';
import { setAuthIntent } from '../../lib/authIntent';
import '../clients/clients.css';

interface TeamInvitationDetails {
  emailHint: string;
  role: string;
  expiresAt: string;
  status: 'pending' | 'accepted' | 'revoked' | 'expired';
  organization: {
    name: string;
  } | null;
}

export default function TeamInvitationPage() {
  const { token = '' } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { refreshAccount } = useAccount();
  const [invitation, setInvitation] = useState<TeamInvitationDetails | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [accepting, setAccepting] = useState(false);
  const [error, setError] = useState('');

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
      const nextAccount = await refreshAccount();
      const organization = nextAccount?.organizations.find((item) => item.organization.id === accepted.organization_id);
      navigate(organization ? `/orgs/${organization.organization.slug}` : '/', { replace: true });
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
            <h1>You’re invited.</h1>
            <p>
              <strong>{invitation.organization?.name || 'This organization'}</strong>{' '}
              has invited you to join its care team.
            </p>
            <div className="invitation-meta">
              <div><span>Role</span><strong>{invitation.role}</strong></div>
              <div><span>Invited email</span><strong>{invitation.emailHint}</strong></div>
            </div>
            <p className="invitation-expiry">This invitation expires {new Date(invitation.expiresAt).toLocaleDateString()}.</p>
            {user?.email && (
              <p className="invitation-signed-in">
                Signed in as <strong>{user.email}</strong>
              </p>
            )}
            {error && <p className="clients-alert">{error}</p>}
            {invitation.status === 'pending' && (
              <button
                type="button"
                disabled={authLoading || accepting}
                onClick={() => void acceptInvitation()}
              >
                {accepting
                  ? 'Joining organization...'
                  : user
                    ? 'Join organization'
                    : 'Sign in and continue'}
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
