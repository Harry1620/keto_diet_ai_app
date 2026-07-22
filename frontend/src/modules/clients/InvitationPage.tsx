import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useAccount, useAuth } from '../../context';
import { apiRequest, publicApiRequest } from '../../lib/apiClient';
import { setAuthIntent } from '../../lib/authIntent';
import type { InvitationStatus } from './types';
import './clients.css';

interface InvitationDetails {
  emailHint: string;
  expiresAt: string;
  status: InvitationStatus;
  organization: { name: string } | null;
  office: { name: string } | null;
}

export default function InvitationPage() {
  const { token = '' } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { refreshAccount } = useAccount();
  const [invitation, setInvitation] = useState<InvitationDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [accepting, setAccepting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    void publicApiRequest<InvitationDetails>(`/api/invitations/${token}`)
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
      navigate('/auth', {
        state: { from: returnTo },
      });
      return;
    }

    setAccepting(true);
    setError('');
    try {
      const accepted = await apiRequest<{
        client_id: string;
        organization_id: string;
        workspace_id: string;
      }>(`/api/invitations/${token}/accept`, { method: 'POST' });
      await refreshAccount();
      navigate(`/care/${accepted.client_id}`, { replace: true });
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
          <h1>Loading your invitation...</h1>
        ) : error && !invitation ? (
          <>
            <h1>This invitation is unavailable.</h1>
            <p className="clients-alert">{error}</p>
          </>
        ) : invitation ? (
          <>
            <span className="clients-kicker">Private client invitation</span>
            <h1>You’re invited.</h1>
            <p>
              <strong>{invitation.organization?.name || 'Your care team'}</strong>{' '}
              has invited you to connect through your private My Care space.
            </p>
            <div className="invitation-meta">
              <div><span>Office</span><strong>{invitation.office?.name || 'Main office'}</strong></div>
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
                  ? 'Joining workspace...'
                  : user
                    ? 'Join care workspace'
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
