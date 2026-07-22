import { Link } from 'react-router-dom';
import { useAccount } from '../../context';

export default function OrganizationOverviewPage() {
  const { activeOrganization } = useAccount();
  if (!activeOrganization) return null;
  const { organization, role, workspaces } = activeOrganization;
  const clinical = role === 'owner' || role === 'practitioner';
  const root = `/orgs/${organization.slug}`;
  return (
    <main className="organization-overview">
      <span className="organization-eyebrow">Organization workspace</span>
      <h1>{organization.name}</h1>
      <p>Your role controls what appears here. Clinical information is never shown to operational staff.</p>
      <div className="organization-overview-grid">
        <article><small>Role</small><strong>{role}</strong><p>{clinical ? 'Clinical access follows direct care-team assignments.' : 'Non-clinical organization access only.'}</p></article>
        <article><small>Offices</small><strong>{workspaces.filter((item) => !item.archived_at).length}</strong><p>Use the office filter to narrow a view. It never grants patient access.</p></article>
        <article><small>Privacy</small><strong>{clinical ? 'Care scoped' : 'No patient data'}</strong><p>{role === 'owner' ? 'Owners can access all organization patients.' : role === 'practitioner' ? 'Only your assigned patients are visible.' : 'Patient names and clinical activity stay hidden.'}</p></article>
      </div>
      <div className="organization-overview-actions">
        {clinical && <Link to={`${root}/clients`}>Open authorized clients</Link>}
        {clinical && <Link to={`${root}/plans`}>Open meal planning</Link>}
        {(role === 'owner' || role === 'admin') && <Link to={`${root}/team`}>Manage team</Link>}
      </div>
    </main>
  );
}
