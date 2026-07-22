import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Search, UsersRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAccount } from '../../context';
import { apiRequest } from '../../lib/apiClient';
import type { ClientRecord } from '../clients/types';
import './planner.css';

export default function PlannerPage() {
  const { activeOrganization, activeWorkspace, allOfficesSelected } = useAccount();
  const [clients, setClients] = useState<ClientRecord[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadClients = useCallback(async () => {
    if (!activeOrganization) return;

    setLoading(true);
    setError('');

    const params = new URLSearchParams({
      organizationId: activeOrganization.organization.id,
    });
    if (!allOfficesSelected && activeWorkspace) {
      params.set('workspaceId', activeWorkspace.id);
    }

    try {
      setClients(
        await apiRequest<ClientRecord[]>(`/api/organizations/${activeOrganization.organization.id}/clients?${params.toString()}`),
      );
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : 'Unable to load clients',
      );
    } finally {
      setLoading(false);
    }
  }, [activeOrganization, activeWorkspace, allOfficesSelected]);

  useEffect(() => {
    void loadClients();
  }, [loadClients]);

  const visibleClients = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    if (!query) return clients;

    return clients.filter((client) =>
      [client.full_name, client.email, client.workspaces?.name]
        .filter(Boolean)
        .some((value) => value?.toLocaleLowerCase().includes(query)),
    );
  }, [clients, search]);

  if (!activeOrganization) return null;
  const organizationRoot = `/orgs/${activeOrganization.organization.slug}`;

  const scopeLabel = allOfficesSelected
    ? 'All offices'
    : activeWorkspace?.name || 'Current office';

  return (
    <main className="planner-hub">
      <header className="planner-hub-hero">
        <div className="planner-hub-heading">
          <span className="planner-hub-kicker">{scopeLabel} · Meal planning</span>
          <h1>Choose a client.<br />Build their week.</h1>
          <p>
            Open a planning studio to generate, edit, validate, and release a
            client&apos;s seven-day keto plan.
          </p>
        </div>
        <div className="planner-hub-mark" aria-hidden="true">
          <span>7</span>
          <small>days</small>
        </div>
      </header>

      <section className="planner-hub-toolbar" aria-label="Find a client">
        <label>
          <Search size={18} aria-hidden="true" />
          <span className="sr-only">Search clients</span>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Find by name, email, or office"
          />
        </label>
        <div className="planner-hub-count">
          <strong>{visibleClients.length}</strong>
          <span>{visibleClients.length === 1 ? 'client' : 'clients'} ready</span>
        </div>
      </section>

      {error && (
        <div className="planner-hub-alert" role="alert">
          <p>{error}</p>
          <button type="button" onClick={() => void loadClients()}>
            Try again
          </button>
        </div>
      )}

      <section className="planner-hub-clients">
        <div className="planner-hub-section-heading">
          <div>
            <span>Planning roster</span>
            <h2>Select a client</h2>
          </div>
          <Link to={`${organizationRoot}/clients`}>Manage client directory</Link>
        </div>

        {loading ? (
          <div className="planner-hub-grid" aria-label="Loading clients">
            {[0, 1, 2].map((item) => (
              <div className="planner-client-card planner-client-card-loading" key={item}>
                <span />
                <span />
                <span />
              </div>
            ))}
          </div>
        ) : visibleClients.length > 0 ? (
          <div className="planner-hub-grid">
            {visibleClients.map((client, index) => (
              <Link
                className="planner-client-card"
                to={`${organizationRoot}/clients/${client.id}/plans`}
                key={client.id}
              >
                <div className="planner-client-card-topline">
                  <span>{String(index + 1).padStart(2, '0')}</span>
                  <ArrowUpRight size={20} aria-hidden="true" />
                </div>
                <div className="planner-client-identity">
                  <span className="planner-client-avatar">
                    {(client.full_name || client.email).slice(0, 1).toUpperCase()}
                  </span>
                  <div>
                    <h3>{client.full_name || 'Unnamed client'}</h3>
                    <p>{client.email}</p>
                  </div>
                </div>
                <dl>
                  <div>
                    <dt>Office</dt>
                    <dd>{client.workspaces?.name || 'Unassigned'}</dd>
                  </div>
                  <div>
                    <dt>Goal</dt>
                    <dd>{client.health_goal || 'Set in studio'}</dd>
                  </div>
                </dl>
                <span className="planner-client-cta">Open planning studio</span>
              </Link>
            ))}
          </div>
        ) : (
          <div className="planner-hub-empty">
            <UsersRound size={28} aria-hidden="true" />
            <span>Planning roster</span>
            <h3>{search ? 'No clients match your search.' : 'No clients are ready yet.'}</h3>
            <p>
              {search
                ? 'Try another name, email, or office.'
                : 'Add a client in the directory before creating a meal plan.'}
            </p>
            <Link to={`${organizationRoot}/clients`}>Open client directory</Link>
          </div>
        )}
      </section>
    </main>
  );
}
