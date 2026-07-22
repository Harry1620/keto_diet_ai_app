import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { canInvitePatients, useAccount } from '../../context';
import { apiRequest } from '../../lib/apiClient';
import { getInvitationUrl } from '../../lib/invitationUrl';
import type { ClientRecord, InvitationRecord, PractitionerRecord } from './types';
import './clients.css';

interface CreatedInvitation {
  id: string;
  acceptancePath: string;
  token: string;
  emailSent: boolean;
  emailError?: string;
}

export default function ClientListPage() {
  const {
    activeOrganization,
    activeWorkspace,
    allOfficesSelected,
  } = useAccount();
  const [clients, setClients] = useState<ClientRecord[]>([]);
  const [invitations, setInvitations] = useState<InvitationRecord[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showInvite, setShowInvite] = useState(false);
  const [inviteName, setInviteName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteWorkspaceId, setInviteWorkspaceId] = useState('');
  const [inviteDelivery, setInviteDelivery] = useState<'email' | 'link'>('email');
  const [inviting, setInviting] = useState(false);
  const [inviteLink, setInviteLink] = useState('');
  const [invitedEmail, setInvitedEmail] = useState('');
  const [emailSent, setEmailSent] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [linkCopied, setLinkCopied] = useState(false);
  const [practitioners, setPractitioners] = useState<PractitionerRecord[]>([]);
  const [primaryPractitionerId, setPrimaryPractitionerId] = useState('');

  const canInvite = Boolean(
    activeOrganization && canInvitePatients(activeOrganization.role),
  );
  const organizationRoot = activeOrganization
    ? `/orgs/${activeOrganization.organization.slug}`
    : '';

  const loadData = useCallback(async () => {
    if (!activeOrganization) return;
    setLoading(true);
    setError('');

    const params = new URLSearchParams({
      organizationId: activeOrganization.organization.id,
    });
    if (!allOfficesSelected && activeWorkspace) {
      params.set('workspaceId', activeWorkspace.id);
    }
    if (search.trim()) params.set('search', search.trim());

    try {
      const [clientResult, invitationResult] = await Promise.allSettled([
        apiRequest<ClientRecord[]>(`/api/organizations/${activeOrganization.organization.id}/clients?${params.toString()}`),
        canInvite
          ? apiRequest<InvitationRecord[]>(
              `/api/organizations/${activeOrganization.organization.id}/invitations?${params.toString()}`,
            )
          : Promise.resolve([]),
      ]);

      if (clientResult.status === 'rejected') throw clientResult.reason;
      setClients(clientResult.value);

      if (invitationResult.status === 'fulfilled') {
        setInvitations(invitationResult.value);
      } else {
        setInvitations([]);
        setError('Clients loaded, but pending invitations are unavailable.');
      }
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : 'Unable to load clients',
      );
    } finally {
      setLoading(false);
    }
  }, [
    activeOrganization,
    activeWorkspace,
    allOfficesSelected,
    canInvite,
    search,
  ]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadData(), 250);
    return () => window.clearTimeout(timer);
  }, [loadData]);

  useEffect(() => {
    setInviteWorkspaceId(
      activeWorkspace?.id ??
        activeOrganization?.workspaces.find((office) => !office.archived_at)
          ?.id ??
        '',
    );
  }, [activeOrganization, activeWorkspace]);

  useEffect(() => {
    if (!activeOrganization || activeOrganization.role !== 'owner') {
      return;
    }
    void apiRequest<PractitionerRecord[]>(`/api/organizations/${activeOrganization.organization.id}/practitioners`)
      .then((data) => {
        setPractitioners(data);
        setPrimaryPractitionerId((current) => current || data[0]?.user_id || '');
      })
      .catch(() => setPractitioners([]));
  }, [activeOrganization]);

  const pendingInvitations = useMemo(
    () => invitations.filter((invitation) => invitation.status === 'pending'),
    [invitations],
  );

  async function createInvitation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activeOrganization || !inviteWorkspaceId) return;
    const shouldSendEmail = inviteDelivery === 'email';
    setInviting(true);
    setError('');
    setLinkCopied(false);

    try {
      const created = await apiRequest<CreatedInvitation>(`/api/organizations/${activeOrganization.organization.id}/invitations`, {
        method: 'POST',
        body: JSON.stringify({
          organizationId: activeOrganization.organization.id,
          workspaceId: inviteWorkspaceId,
          fullName: inviteName,
          email: inviteEmail,
          sendEmail: shouldSendEmail,
          primaryPractitionerUserId:
            activeOrganization.role === 'owner'
              ? primaryPractitionerId
              : undefined,
        }),
      });
      setInviteLink(
        getInvitationUrl(created.acceptancePath),
      );
      setInvitedEmail(inviteEmail);
      setEmailSent(created.emailSent);
      setEmailError(created.emailError ?? '');
      setInviteName('');
      setInviteEmail('');
      await loadData();
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : 'Unable to create invitation',
      );
    } finally {
      setInviting(false);
    }
  }

  async function revokeInvitation(invitationId: string) {
    try {
      await apiRequest(`/api/organizations/${activeOrganization!.organization.id}/invitations/${invitationId}`, {
        method: 'DELETE',
      });
      await loadData();
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : 'Unable to revoke invitation',
      );
    }
  }

  if (!activeOrganization) return null;

  return (
    <main className="clients-page">
      <header className="clients-hero">
        <div>
          <span className="clients-kicker">
            {allOfficesSelected
              ? 'Organization directory'
              : activeWorkspace?.name || 'Client directory'}
          </span>
          <h1>Clients</h1>
          <p>
            Manage profiles, care details, office assignments, and pending
            invitations.
          </p>
        </div>
        {canInvite && (
          <button
            className="clients-primary-action"
            type="button"
            onClick={() => {
              setInviteLink('');
              setInvitedEmail('');
              setEmailSent(false);
              setEmailError('');
              setLinkCopied(false);
              setInviteDelivery('email');
              setShowInvite(true);
            }}
          >
            Invite client
          </button>
        )}
      </header>

      <section className="clients-toolbar">
        <label>
          <span>Search clients</span>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Name or email"
          />
        </label>
        <div className="clients-summary">
          <strong>{clients.length}</strong>
          <span>clients</span>
          {canInvite && (
            <>
              <strong>{pendingInvitations.length}</strong>
              <span>pending</span>
            </>
          )}
        </div>
      </section>

      {error && <p className="clients-alert">{error}</p>}

      <section className="clients-section">
        <div className="clients-section-heading">
          <h2>Client profiles</h2>
          <span>{loading ? 'Loading...' : `${clients.length} records`}</span>
        </div>

        {!loading && clients.length === 0 ? (
          <div className="clients-empty">
            <span>01</span>
            <h3>No clients in this view yet.</h3>
            <p>Invite a client or switch to another office.</p>
          </div>
        ) : (
          <div className="client-grid">
            {clients.map((client) => (
              <Link className="client-card" to={`${organizationRoot}/clients/${client.id}`} key={client.id}>
                <div className="client-card-top">
                  <span className="client-avatar">
                    {(client.full_name || client.email).slice(0, 1).toUpperCase()}
                  </span>
                  <span className={`status-pill status-${client.status}`}>
                    {client.status}
                  </span>
                </div>
                <h3>{client.full_name || 'Unnamed client'}</h3>
                <p>{client.email}</p>
                <dl>
                  <div>
                    <dt>Office</dt>
                    <dd>{client.workspaces?.name || 'Unassigned'}</dd>
                  </div>
                  <div>
                    <dt>Practitioner</dt>
                    <dd>
                      {client.assigned_practitioner?.full_name || 'Not assigned'}
                    </dd>
                  </div>
                </dl>
              </Link>
            ))}
          </div>
        )}
      </section>

      {canInvite && (
        <section className="clients-section">
          <div className="clients-section-heading">
            <h2>Invitations</h2>
            <span>{invitations.length} total</span>
          </div>
          <div className="invitation-list">
            {invitations.map((invitation) => (
              <article className="invitation-row" key={invitation.id}>
                <div>
                  <strong>{invitation.full_name || invitation.email}</strong>
                  <span>{invitation.email}</span>
                </div>
                <div>
                  <span>{invitation.workspaces?.name}</span>
                  <span className={`status-pill status-${invitation.status}`}>
                    {invitation.status}
                  </span>
                </div>
                {invitation.status === 'pending' && (
                  <button
                    type="button"
                    onClick={() => void revokeInvitation(invitation.id)}
                  >
                    Revoke
                  </button>
                )}
              </article>
            ))}
            {!loading && invitations.length === 0 && (
              <p className="invitation-empty">No invitations for this view.</p>
            )}
          </div>
        </section>
      )}

      {showInvite && (
        <div className="client-dialog-backdrop" role="presentation">
          <section
            className="client-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="invite-title"
          >
            <button
              className="client-dialog-close"
              type="button"
              aria-label="Close invitation dialog"
              onClick={() => setShowInvite(false)}
            >
              x
            </button>
            <span className="clients-kicker">Secure invitation</span>
            <h2 id="invite-title">Invite a client</h2>
            <p className="client-dialog-intro">
              Add their email, choose how to deliver the invitation, and send.
            </p>

            {inviteLink ? (
              <div className="invite-success">
                <p>
                  {emailSent
                    ? `Invitation sent to ${invitedEmail}.`
                    : 'Invitation created. Share this private link with the client.'}
                </p>
                {emailError && (
                  <p className="invite-delivery-error">{emailError}</p>
                )}
                <input value={inviteLink} readOnly aria-label="Invitation link" />
                <div className="invite-success-actions">
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(inviteLink);
                      setLinkCopied(true);
                    }}
                  >
                    {linkCopied ? 'Link copied' : 'Copy invitation link'}
                  </button>
                  {!emailSent && invitedEmail && (
                    <a
                      href={`mailto:${encodeURIComponent(invitedEmail)}?subject=${encodeURIComponent('Your Nourish invitation')}&body=${encodeURIComponent(`Accept your private invitation: ${inviteLink}`)}`}
                    >
                      Open email app
                    </a>
                  )}
                </div>
              </div>
            ) : (
              <form onSubmit={(event) => void createInvitation(event)}>
                <div className="invite-form-fields">
                  <label>
                    <span>Client name <small>optional</small></span>
                    <input
                      value={inviteName}
                      onChange={(event) => setInviteName(event.target.value)}
                      maxLength={100}
                      placeholder="Aarav Sharma"
                    />
                  </label>
                  <label>
                    <span>Email</span>
                    <input
                      type="email"
                      value={inviteEmail}
                      onChange={(event) => setInviteEmail(event.target.value)}
                      placeholder="client@example.com"
                      required
                    />
                  </label>
                  <label>
                    <span>Home office</span>
                    <select
                      value={inviteWorkspaceId}
                      onChange={(event) =>
                        setInviteWorkspaceId(event.target.value)
                      }
                      required
                    >
                      {activeOrganization.workspaces
                        .filter((office) => !office.archived_at)
                        .map((office) => (
                          <option value={office.id} key={office.id}>
                            {office.name}
                          </option>
                        ))}
                    </select>
                  </label>
                  {activeOrganization.role === 'owner' && (
                    <label>
                      <span>Primary practitioner</span>
                      <select value={primaryPractitionerId} onChange={(event) => setPrimaryPractitionerId(event.target.value)} required>
                        <option value="">Choose a practitioner</option>
                        {practitioners.map((practitioner) => (
                          <option value={practitioner.user_id} key={practitioner.user_id}>{practitioner.profiles?.full_name || 'Practitioner'}</option>
                        ))}
                      </select>
                    </label>
                  )}
                </div>

                <fieldset className="invite-delivery-choice">
                  <legend>Delivery</legend>
                  <label className={inviteDelivery === 'email' ? 'selected' : ''}>
                    <input
                      type="radio"
                      name="invite-delivery"
                      value="email"
                      checked={inviteDelivery === 'email'}
                      onChange={() => setInviteDelivery('email')}
                    />
                    <span><strong>Send by email</strong><small>Recommended — delivered automatically</small></span>
                  </label>
                  <label className={inviteDelivery === 'link' ? 'selected' : ''}>
                    <input
                      type="radio"
                      name="invite-delivery"
                      value="link"
                      checked={inviteDelivery === 'link'}
                      onChange={() => setInviteDelivery('link')}
                    />
                    <span><strong>Create a link</strong><small>Copy and share it yourself</small></span>
                  </label>
                </fieldset>

                <button className="client-invite-submit" type="submit" disabled={inviting}>
                  {inviting
                    ? inviteDelivery === 'email' ? 'Sending...' : 'Creating...'
                    : inviteDelivery === 'email' ? 'Send invitation' : 'Create invitation link'}
                </button>
              </form>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
