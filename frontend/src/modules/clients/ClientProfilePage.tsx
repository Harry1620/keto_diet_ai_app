import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { canManageOrganization, useAccount } from '../../context';
import { apiRequest } from '../../lib/apiClient';
import type { ClientRecord, PractitionerRecord } from './types';
import './clients.css';

export default function ClientProfilePage() {
  const { clientId = '' } = useParams();
  const navigate = useNavigate();
  const { activeOrganization } = useAccount();
  const [client, setClient] = useState<ClientRecord | null>(null);
  const [practitioners, setPractitioners] = useState<PractitionerRecord[]>([]);
  const [form, setForm] = useState<Record<string, string>>({});
  const [workspaceId, setWorkspaceId] = useState('');
  const [loading, setLoading] = useState(true);
  const [practitionersLoading, setPractitionersLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const isClient = activeOrganization?.role === 'client';
  const canTransfer = Boolean(
    activeOrganization && canManageOrganization(activeOrganization.role),
  );

  const loadClient = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest<ClientRecord>(`/api/clients/${clientId}`);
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
        assigned_practitioner_id: data.assigned_practitioner_id || '',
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
  }, [clientId]);

  useEffect(() => {
    void loadClient();
  }, [loadClient]);

  useEffect(() => {
    if (!activeOrganization || isClient || !workspaceId) return;
    setPractitionersLoading(true);
    void apiRequest<PractitionerRecord[]>(
      `/api/organizations/${
        activeOrganization.organization.id
      }/practitioners?${new URLSearchParams({ workspaceId }).toString()}`,
    )
      .then((data) => {
        setPractitioners(data);
        setForm((currentForm) => {
          const assignedPractitionerId =
            currentForm.assigned_practitioner_id || '';
          if (
            assignedPractitionerId &&
            !data.some(
              (practitioner) =>
                practitioner.user_id === assignedPractitionerId,
            )
          ) {
            return {
              ...currentForm,
              assigned_practitioner_id: '',
            };
          }
          return currentForm;
        });
      })
      .catch(() => {
        setPractitioners([]);
        setForm((currentForm) => ({
          ...currentForm,
          assigned_practitioner_id: '',
        }));
        setError('Unable to load practitioners for this office');
      })
      .finally(() => setPractitionersLoading(false));
  }, [activeOrganization, isClient, workspaceId]);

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
      if (!isClient) {
        payload.medical_notes = form.medical_notes;
        payload.status = form.status;
        payload.assigned_practitioner_id =
          form.assigned_practitioner_id || null;
      }
      if (canTransfer && workspaceId !== client.workspace_id) {
        payload.workspace_id = workspaceId;
      }

      await apiRequest(`/api/clients/${client.id}`, {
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
        <button type="button" onClick={() => navigate('/clients')}>
          Back to clients
        </button>
      </main>
    );
  }

  return (
    <main className="clients-page client-profile-page">
      <header className="client-profile-header">
        <div>
          <Link to="/clients">Back to client directory</Link>
          <span className="clients-kicker">
            {client.workspaces?.name || 'Client profile'}
          </span>
          <h1>{client.full_name || client.email}</h1>
          <p>{client.email}</p>
        </div>
        <div className="client-profile-actions">
          <Link className="client-plan-link" to={`/clients/${client.id}/plans`}>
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

        {!isClient && (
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
              <label>
                <span>Assigned practitioner</span>
                <select
                  value={form.assigned_practitioner_id}
                  disabled={practitionersLoading}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      assigned_practitioner_id: event.target.value,
                    })
                  }
                >
                  <option value="">
                    {practitionersLoading
                      ? 'Loading practitioners...'
                      : 'Not assigned'}
                  </option>
                  {practitioners.map((practitioner) => (
                    <option value={practitioner.user_id} key={practitioner.user_id}>
                      {practitioner.profiles?.full_name || 'Practitioner'}
                    </option>
                  ))}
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
        )}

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
