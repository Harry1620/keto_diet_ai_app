import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useAccount, useAuth } from '../../context';
import { apiRequest, publicApiRequest } from '../../lib/apiClient';
import { setAuthIntent } from '../../lib/authIntent';
import type { InvitationStatus, RelatedName } from './types';
import './clients.css';

interface InvitationDetails {
  email: string;
  full_name: string;
  expires_at: string;
  status: InvitationStatus;
  organizations: RelatedName | null;
  workspaces: RelatedName | null;
}

export default function InvitationPage() {
  const { token = '' } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { user, loading: authLoading, signOut } = useAuth();
  const { refreshAccount, selectOrganization, selectWorkspace } = useAccount();
  const [invitation, setInvitation] = useState<InvitationDetails | null>(null);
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
      const nextAccount = await refreshAccount();
      const acceptedOrganization = nextAccount?.organizations.find(
        (organization) =>
          organization.organization.id === accepted.organization_id,
      );

      if (!acceptedOrganization) {
        throw new Error(
          'Invitation was accepted, but the organization could not be loaded. Please refresh and try again.',
        );
      }

      selectOrganization(accepted.organization_id);
      selectWorkspace(accepted.workspace_id);
      navigate(`/clients/${accepted.client_id}`, { replace: true });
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
      navigate('/auth', {
        replace: true,
        state: { from: returnTo },
      });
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
              {invitation.full_name
                ? `${invitation.full_name}, `
                : ''}
              <strong>{invitation.organizations?.name || 'your care team'}</strong>{' '}
              has invited you to join their private care workspace.
            </p>
            <div className="invitation-meta">
              <div><span>Office</span><strong>{invitation.workspaces?.name || 'Main office'}</strong></div>
              <div><span>Invited email</span><strong>{invitation.email}</strong></div>
            </div>
            <p className="invitation-expiry">This invitation expires {new Date(invitation.expires_at).toLocaleDateString()}.</p>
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
