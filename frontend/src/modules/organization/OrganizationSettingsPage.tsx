import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  canManageOrganization,
  useAccount,
  type OrganizationRole,
  type TenantWorkspace,
} from '../../context';
import { apiRequest } from '../../lib/apiClient';
import './organization-settings.css';

interface OfficeRowProps {
  office: TenantWorkspace;
  organizationId: string;
  onChanged: () => Promise<unknown>;
}

interface TeamMember {
  id: string;
  user_id: string;
  role: OrganizationRole;
  status: string;
  joined_at: string;
  profiles?: {
    full_name: string;
  } | null;
}

interface TeamInvitation {
  id: string;
  email: string;
  role: OrganizationRole;
  status: 'pending' | 'accepted' | 'revoked' | 'expired';
  expires_at: string;
}

interface CreatedTeamInvitation extends TeamInvitation {
  acceptancePath: string;
  acceptanceUrl: string | null;
}

const TEAM_ROLE_OPTIONS: Array<{
  value: Exclude<OrganizationRole, 'owner' | 'practitioner' | 'client'>;
  label: string;
}> = [
  { value: 'admin', label: 'Admin' },
  { value: 'dietitian', label: 'Dietitian' },
  { value: 'nutritionist', label: 'Nutritionist' },
  { value: 'assistant', label: 'Assistant' },
  { value: 'viewer', label: 'Viewer' },
];

function OfficeRow({
  office,
  organizationId,
  onChanged,
}: OfficeRowProps) {
  const [name, setName] = useState(office.name);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => setName(office.name), [office.name]);

  async function updateOffice(payload: Record<string, unknown>) {
    setSaving(true);
    setError('');

    try {
      await apiRequest(
        `/api/organizations/${organizationId}/workspaces/${office.id}`,
        {
          method: 'PATCH',
          body: JSON.stringify(payload),
        },
      );
      await onChanged();
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : 'Unable to update office',
      );
    } finally {
      setSaving(false);
    }
  }

  async function deleteOffice() {
    if (
      !window.confirm(
        `Permanently delete ${office.name}? Only empty archived offices can be deleted.`,
      )
    ) {
      return;
    }

    setSaving(true);
    setError('');

    try {
      await apiRequest(
        `/api/organizations/${organizationId}/workspaces/${office.id}`,
        { method: 'DELETE' },
      );
      await onChanged();
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : 'Unable to delete office',
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <article className={`office-card ${office.archived_at ? 'is-archived' : ''}`}>
      <div className="office-card-heading">
        <div>
          <span className="office-state">
            {office.archived_at
              ? 'Archived'
              : office.is_default
                ? 'Default office'
                : 'Active office'}
          </span>
          <input
            aria-label={`Office name for ${office.name}`}
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={100}
          />
        </div>
        <span className="office-slug">{office.slug}</span>
      </div>

      {error && <p className="office-error">{error}</p>}

      <div className="office-actions">
        <button
          type="button"
          disabled={saving || name.trim() === office.name}
          onClick={() => void updateOffice({ name })}
        >
          Save name
        </button>
        {!office.is_default && !office.archived_at && (
          <button
            type="button"
            disabled={saving}
            onClick={() => void updateOffice({ setDefault: true })}
          >
            Make default
          </button>
        )}
        <button
          type="button"
          disabled={saving || office.is_default}
          onClick={() =>
            void updateOffice({ archived: office.archived_at !== null ? false : true })
          }
        >
          {office.archived_at ? 'Restore' : 'Archive'}
        </button>
        {office.archived_at && (
          <button
            className="danger"
            type="button"
            disabled={saving}
            onClick={() => void deleteOffice()}
          >
            Delete permanently
          </button>
        )}
      </div>
    </article>
  );
}

export default function OrganizationSettingsPage() {
  const { activeOrganization, refreshAccount } = useAccount();
  const [newOfficeName, setNewOfficeName] = useState('');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [teamInvitations, setTeamInvitations] = useState<TeamInvitation[]>([]);
  const [teamLoading, setTeamLoading] = useState(false);
  const [teamError, setTeamError] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] =
    useState<CreatedTeamInvitation['role']>('dietitian');
  const [inviteLink, setInviteLink] = useState('');
  const [invitingMember, setInvitingMember] = useState(false);

  const canManage = Boolean(
    activeOrganization && canManageOrganization(activeOrganization.role),
  );
  const organizationId = activeOrganization?.organization.id ?? '';

  const loadTeam = useCallback(async () => {
    if (!organizationId || !canManage) return;
    setTeamLoading(true);
    setTeamError('');
    try {
      const [memberData, invitationData] = await Promise.all([
        apiRequest<TeamMember[]>(
          `/api/organizations/${organizationId}/members`,
        ),
        apiRequest<TeamInvitation[]>(
          `/api/organizations/${organizationId}/member-invitations`,
        ),
      ]);
      setMembers(memberData);
      setTeamInvitations(invitationData);
    } catch (caughtError) {
      setTeamError(
        caughtError instanceof Error
          ? caughtError.message
          : 'Unable to load team',
      );
    } finally {
      setTeamLoading(false);
    }
  }, [canManage, organizationId]);

  useEffect(() => {
    void loadTeam();
  }, [loadTeam]);

  async function createOffice(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activeOrganization) return;
    setCreating(true);
    setError('');

    try {
      await apiRequest(
        `/api/organizations/${organization.organization.id}/workspaces`,
        {
          method: 'POST',
          body: JSON.stringify({ name: newOfficeName }),
        },
      );
      setNewOfficeName('');
      await refreshAccount();
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : 'Unable to create office',
      );
    } finally {
      setCreating(false);
    }
  }

  async function inviteMember(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activeOrganization) return;
    setInvitingMember(true);
    setTeamError('');
    setInviteLink('');

    try {
      const created = await apiRequest<CreatedTeamInvitation>(
        `/api/organizations/${organization.organization.id}/member-invitations`,
        {
          method: 'POST',
          body: JSON.stringify({
            email: inviteEmail,
            role: inviteRole,
          }),
        },
      );
      setInviteLink(
        created.acceptanceUrl ??
          `${window.location.origin}${created.acceptancePath}`,
      );
      setInviteEmail('');
      await loadTeam();
    } catch (caughtError) {
      setTeamError(
        caughtError instanceof Error
          ? caughtError.message
          : 'Unable to invite team member',
      );
    } finally {
      setInvitingMember(false);
    }
  }

  if (!activeOrganization) return <Navigate to="/" replace />;
  if (!canManage) return <Navigate to="/" replace />;

  const organization = activeOrganization;

  const activeOffices = activeOrganization.workspaces.filter(
    (office) => !office.archived_at,
  );
  const archivedOffices = activeOrganization.workspaces.filter(
    (office) => office.archived_at,
  );

  return (
    <main className="organization-settings-page">
      <header className="organization-settings-hero">
        <span>Organization settings</span>
        <h1>{activeOrganization.organization.name}</h1>
        <p>
          Offices separate clients and assigned practitioners while owners and
          admins retain organization-wide access.
        </p>
        <Link className="organization-knowledge-link" to="/knowledge">
          Manage knowledge base
        </Link>
      </header>

      <section className="office-create-panel">
        <div>
          <span className="settings-section-label">Add a location</span>
          <h2>Create an office</h2>
        </div>
        <form onSubmit={(event) => void createOffice(event)}>
          <input
            value={newOfficeName}
            onChange={(event) => setNewOfficeName(event.target.value)}
            placeholder="Downtown clinic"
            minLength={2}
            maxLength={100}
            required
          />
          <button type="submit" disabled={creating}>
            {creating ? 'Creating...' : 'Create office'}
          </button>
        </form>
        {error && <p className="office-error">{error}</p>}
      </section>

      <section className="office-settings-section">
        <div className="settings-section-heading">
          <div>
            <span className="settings-section-label">Access control</span>
            <h2>Team members</h2>
          </div>
          <span>{teamLoading ? 'Loading' : `${members.length} members`}</span>
        </div>

        <form className="team-invite-form" onSubmit={(event) => void inviteMember(event)}>
          <input
            type="email"
            value={inviteEmail}
            onChange={(event) => setInviteEmail(event.target.value)}
            placeholder="teammate@example.com"
            required
          />
          <select
            value={inviteRole}
            onChange={(event) =>
              setInviteRole(event.target.value as CreatedTeamInvitation['role'])
            }
          >
            {TEAM_ROLE_OPTIONS.map((role) => (
              <option value={role.value} key={role.value}>
                {role.label}
              </option>
            ))}
          </select>
          <button type="submit" disabled={invitingMember}>
            {invitingMember ? 'Inviting...' : 'Invite member'}
          </button>
        </form>

        {inviteLink && (
          <div className="team-invite-link">
            <span>Invitation link</span>
            <input value={inviteLink} readOnly />
            <button
              type="button"
              onClick={() => void navigator.clipboard.writeText(inviteLink)}
            >
              Copy
            </button>
          </div>
        )}

        {teamError && <p className="office-error">{teamError}</p>}

        <div className="team-grid">
          {members.map((member) => (
            <article className="team-card" key={member.id}>
              <strong>{member.profiles?.full_name || 'Team member'}</strong>
              <span>{member.role}</span>
              <small>{member.status}</small>
            </article>
          ))}
          {!teamLoading && members.length === 0 && (
            <p className="office-empty">No team members loaded yet.</p>
          )}
        </div>

        {teamInvitations.length > 0 && (
          <div className="team-invitation-list">
            <h3>Invitations</h3>
            {teamInvitations.map((invitation) => (
              <article key={invitation.id}>
                <span>{invitation.email}</span>
                <strong>{invitation.role}</strong>
                <small>{invitation.status}</small>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="office-settings-section">
        <div className="settings-section-heading">
          <div>
            <span className="settings-section-label">Current structure</span>
            <h2>Active offices</h2>
          </div>
          <span>{activeOffices.length}</span>
        </div>
        <div className="office-card-list">
          {activeOffices.map((office) => (
            <OfficeRow
              office={office}
              organizationId={activeOrganization.organization.id}
              onChanged={refreshAccount}
              key={office.id}
            />
          ))}
        </div>
      </section>

      {archivedOffices.length > 0 && (
        <section className="office-settings-section">
          <div className="settings-section-heading">
            <div>
              <span className="settings-section-label">Retained history</span>
              <h2>Archived offices</h2>
            </div>
            <span>{archivedOffices.length}</span>
          </div>
          <div className="office-card-list">
            {archivedOffices.map((office) => (
              <OfficeRow
                office={office}
                organizationId={activeOrganization.organization.id}
                onChanged={refreshAccount}
                key={office.id}
              />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
