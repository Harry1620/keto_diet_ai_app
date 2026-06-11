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
  const { user, loading: authLoading } = useAuth();
  const { refreshAccount, selectOrganization, selectWorkspace } = useAccount();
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
            <h1>
              Join {invitation.organizations?.name || 'your care team'}.
            </h1>
            <p>
              {invitation.full_name
                ? `${invitation.full_name}, you have`
                : 'You have'}{' '}
              been invited to the {invitation.workspaces?.name || 'main'} office
              using <strong>{invitation.email}</strong>.
            </p>
            <div className="invitation-meta">
              <span>Status</span>
              <strong>{invitation.status}</strong>
              <span>Expires</span>
              <strong>
                {new Date(invitation.expires_at).toLocaleDateString()}
              </strong>
            </div>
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
                    ? 'Accept invitation'
                    : 'Sign in to accept'}
              </button>
            )}
          </>
        ) : null}
      </section>
    </main>
  );
}
