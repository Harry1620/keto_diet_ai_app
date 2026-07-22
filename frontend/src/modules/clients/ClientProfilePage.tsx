import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAccount } from '../../context';
import { apiRequest } from '../../lib/apiClient';
import type { ClientRecord, PractitionerRecord } from './types';
import './clients.css';

export default function ClientProfilePage() {
  const { clientId = '' } = useParams();
  const navigate = useNavigate();
  const { account, activeOrganization } = useAccount();
  const [client, setClient] = useState<ClientRecord | null>(null);
  const [practitioners, setPractitioners] = useState<PractitionerRecord[]>([]);
  const [form, setForm] = useState<Record<string, string>>({});
  const [workspaceId, setWorkspaceId] = useState('');
  const [loading, setLoading] = useState(true);
  const [practitionersLoading, setPractitionersLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [careTeam, setCareTeam] = useState<Array<{
    id: string; practitioner_user_id: string; assignment_type: 'primary' | 'covering';
    starts_at: string; ends_at: string | null; practitioner: { full_name: string } | null;
  }>>([]);
  const [coveringId, setCoveringId] = useState('');
  const [coverageStart, setCoverageStart] = useState('');
  const [coverageEnd, setCoverageEnd] = useState('');

  const canTransfer = Boolean(
    activeOrganization && activeOrganization.role === 'owner',
  );
  const organizationRoot = activeOrganization
    ? `/orgs/${activeOrganization.organization.slug}`
    : '';

  const loadClient = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      if (!activeOrganization) return;
      const data = await apiRequest<ClientRecord>(`/api/organizations/${activeOrganization.organization.id}/clients/${clientId}`);
      setClient(data);
      setWorkspaceId(data.workspace_id);
      setForm({
        full_name: data.full_name || '',
        phone: data.phone || '',
        health_goal: data.health_goal || '',
        diet_preference: data.diet_preference || '',
        height_cm: data.height_cm?.toString() || '',
        weight_kg: data.weight_kg?.toString() || '',
        medical_notes: data.medical_notes || '',
        status: data.status,
      });
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : 'Unable to load client',
      );
    } finally {
      setLoading(false);
    }
  }, [activeOrganization, clientId]);

  useEffect(() => {
    void loadClient();
  }, [loadClient]);

  useEffect(() => {
    if (!activeOrganization || !workspaceId) return;
    setPractitionersLoading(true);
    void apiRequest<PractitionerRecord[]>(
      `/api/organizations/${
        activeOrganization.organization.id
      }/practitioners?${new URLSearchParams({ workspaceId }).toString()}`,
    )
      .then(setPractitioners)
      .catch(() => {
        setPractitioners([]);
        setError('Unable to load practitioners for this office');
      })
      .finally(() => setPractitionersLoading(false));
  }, [activeOrganization, workspaceId]);

  const loadCareTeam = useCallback(async () => {
    if (!activeOrganization || !clientId) return;
    const data = await apiRequest<typeof careTeam>(`/api/organizations/${activeOrganization.organization.id}/clients/${clientId}/care-team`);
    setCareTeam(data);
  }, [activeOrganization, clientId]);

  useEffect(() => { void loadCareTeam().catch(() => setCareTeam([])); }, [loadCareTeam]);

  async function saveClient(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!client) return;
    setSaving(true);
    setError('');

    try {
      const payload: Record<string, unknown> = {
        full_name: form.full_name,
        phone: form.phone,
        health_goal: form.health_goal,
        diet_preference: form.diet_preference,
        height_cm: form.height_cm ? Number(form.height_cm) : null,
        weight_kg: form.weight_kg ? Number(form.weight_kg) : null,
      };
      payload.medical_notes = form.medical_notes;
      payload.status = form.status;
      if (canTransfer && workspaceId !== client.workspace_id) {
        payload.workspace_id = workspaceId;
      }

      await apiRequest(`/api/organizations/${activeOrganization!.organization.id}/clients/${client.id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      await loadClient();
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : 'Unable to save client',
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <main className="clients-page clients-loading">Loading client...</main>;
  }

  if (!client || !activeOrganization) {
    return (
      <main className="clients-page">
        <p className="clients-alert">{error || 'Client not found'}</p>
        <button type="button" onClick={() => navigate(`${organizationRoot}/clients`)}>
          Back to clients
        </button>
      </main>
    );
  }

  return (
    <main className="clients-page client-profile-page">
      <header className="client-profile-header">
        <div>
          <Link to={`${organizationRoot}/clients`}>Back to client directory</Link>
          <span className="clients-kicker">
            {client.workspaces?.name || 'Client profile'}
          </span>
          <h1>{client.full_name || client.email}</h1>
          <p>{client.email}</p>
        </div>
        <div className="client-profile-actions">
          <Link className="client-plan-link" to={`${organizationRoot}/clients/${client.id}/plans`}>
            Care plans
          </Link>
          <span className={`status-pill status-${client.status}`}>
            {client.status}
          </span>
        </div>
      </header>

      {error && <p className="clients-alert">{error}</p>}

      <form className="client-profile-form" onSubmit={(event) => void saveClient(event)}>
        <section className="client-profile-section">
          <div>
            <span className="clients-kicker">Identity</span>
            <h2>Contact details</h2>
          </div>
          <div className="client-form-grid">
            <label>
              <span>Full name</span>
              <input
                value={form.full_name}
                onChange={(event) =>
                  setForm({ ...form, full_name: event.target.value })
                }
                required
              />
            </label>
            <label>
              <span>Phone</span>
              <input
                value={form.phone}
                onChange={(event) =>
                  setForm({ ...form, phone: event.target.value })
                }
              />
            </label>
            <label className="client-form-wide">
              <span>Email</span>
              <input value={client.email} readOnly />
            </label>
          </div>
        </section>

        <section className="client-profile-section">
          <div>
            <span className="clients-kicker">Care profile</span>
            <h2>Goals and measurements</h2>
          </div>
          <div className="client-form-grid">
            <label className="client-form-wide">
              <span>Health goal</span>
              <textarea
                value={form.health_goal}
                onChange={(event) =>
                  setForm({ ...form, health_goal: event.target.value })
                }
              />
            </label>
            <label>
              <span>Diet preference</span>
              <input
                value={form.diet_preference}
                onChange={(event) =>
                  setForm({ ...form, diet_preference: event.target.value })
                }
              />
            </label>
            <label>
              <span>Height (cm)</span>
              <input
                type="number"
                min="0"
                step="0.1"
                value={form.height_cm}
                onChange={(event) =>
                  setForm({ ...form, height_cm: event.target.value })
                }
              />
            </label>
            <label>
              <span>Weight (kg)</span>
              <input
                type="number"
                min="0"
                step="0.1"
                value={form.weight_kg}
                onChange={(event) =>
                  setForm({ ...form, weight_kg: event.target.value })
                }
              />
            </label>
          </div>
        </section>

        <section className="client-profile-section">
            <div>
              <span className="clients-kicker">Clinical access</span>
              <h2>Assignment and notes</h2>
            </div>
            <div className="client-form-grid">
              <label>
                <span>Status</span>
                <select
                  value={form.status}
                  onChange={(event) =>
                    setForm({ ...form, status: event.target.value })
                  }
                >
                  <option value="invited">Invited</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </label>
              {canTransfer && (
                <label className="client-form-wide">
                  <span>Home office</span>
                  <select
                    value={workspaceId}
                    onChange={(event) => setWorkspaceId(event.target.value)}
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
              )}
              <label className="client-form-wide">
                <span>Medical notes</span>
                <textarea
                  value={form.medical_notes}
                  onChange={(event) =>
                    setForm({ ...form, medical_notes: event.target.value })
                  }
                />
              </label>
            </div>
          </section>

        <section className="client-profile-section care-team-panel">
          <div><span className="clients-kicker">Patient privacy</span><h2>Care team</h2><p>Only active assignments grant clinical access.</p></div>
          <div className="care-team-list">
            {careTeam.map((assignment) => <article key={assignment.id}>
              <div><strong>{assignment.practitioner?.full_name || 'Practitioner'}</strong><span>{assignment.assignment_type} · from {new Date(assignment.starts_at).toLocaleDateString()}{assignment.ends_at ? ` until ${new Date(assignment.ends_at).toLocaleDateString()}` : ''}</span></div>
              {assignment.assignment_type === 'covering' && (activeOrganization.role === 'owner' || careTeam.some((item) => item.assignment_type === 'primary' && item.practitioner_user_id === account?.user.id)) && <button type="button" onClick={async () => { await apiRequest(`/api/organizations/${activeOrganization.organization.id}/clients/${clientId}/care-team/${assignment.id}`, { method: 'DELETE' }); await loadCareTeam(); }}>End coverage</button>}
            </article>)}
            {(activeOrganization.role === 'owner' || careTeam.some((item) => item.assignment_type === 'primary' && item.practitioner_user_id === account?.user.id)) && <div className="care-team-add">
              <select value={coveringId} onChange={(event) => setCoveringId(event.target.value)}><option value="">Add covering practitioner…</option>{practitioners.filter((person) => !careTeam.some((item) => item.practitioner_user_id === person.user_id)).map((person) => <option value={person.user_id} key={person.user_id}>{person.profiles?.full_name || 'Practitioner'}</option>)}</select>
              <input type="date" aria-label="Coverage start date" value={coverageStart} onChange={(event) => setCoverageStart(event.target.value)} />
              <input type="date" aria-label="Coverage end date" value={coverageEnd} onChange={(event) => setCoverageEnd(event.target.value)} />
              <button type="button" disabled={!coveringId} onClick={async () => { await apiRequest(`/api/organizations/${activeOrganization.organization.id}/clients/${clientId}/care-team`, { method: 'POST', body: JSON.stringify({ practitionerUserId: coveringId, assignmentType: 'covering', startsAt: coverageStart ? new Date(`${coverageStart}T00:00:00`).toISOString() : undefined, endsAt: coverageEnd ? new Date(`${coverageEnd}T23:59:59`).toISOString() : undefined }) }); setCoveringId(''); setCoverageStart(''); setCoverageEnd(''); await loadCareTeam(); }}>Add coverage</button>
            </div>}
            {activeOrganization.role === 'owner' && <div className="care-team-add"><select defaultValue="" onChange={async (event) => { if (!event.target.value) return; await apiRequest(`/api/organizations/${activeOrganization.organization.id}/clients/${clientId}/primary-practitioner`, { method: 'POST', body: JSON.stringify({ practitionerUserId: event.target.value }) }); await loadCareTeam(); }}><option value="">Change primary practitioner…</option>{practitioners.map((person) => <option value={person.user_id} key={person.user_id}>{person.profiles?.full_name || 'Practitioner'}</option>)}</select></div>}
          </div>
        </section>

        <footer className="client-profile-footer">
          <span>Changes are scoped to {activeOrganization.organization.name}.</span>
          <button
            type="submit"
            disabled={saving || practitionersLoading}
          >
            {saving ? 'Saving...' : 'Save client'}
          </button>
        </footer>
      </form>
    </main>
  );
}
