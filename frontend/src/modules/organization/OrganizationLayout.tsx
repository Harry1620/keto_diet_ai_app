import { Building2, CookingPot, LayoutDashboard, Settings, UsersRound, Utensils } from 'lucide-react';
import { NavLink, Navigate, Outlet } from 'react-router-dom';
import { useAccount } from '../../context';
import './organization-shell.css';

export default function OrganizationLayout() {
  const { account, activeOrganization, activeWorkspace, loading, selectAllOffices, selectWorkspace } = useAccount();

  if (loading) return <div className="organization-shell-loading">Loading organization…</div>;
  if (!account?.organizations.length) return <Navigate to="/onboarding" replace />;
  if (!activeOrganization) return <Navigate to="/" replace />;

  const { organization, role, workspaces } = activeOrganization;
  const clinical = role === 'owner' || role === 'practitioner';
  const manageTeam = role === 'owner' || role === 'admin';
  const root = `/orgs/${organization.slug}`;
  const officeSearch = activeWorkspace ? `?office=${encodeURIComponent(activeWorkspace.slug)}` : '';

  const links = [
    { to: root, label: 'Overview', icon: LayoutDashboard, end: true, show: true },
    { to: `${root}/clients`, label: 'Clients', icon: UsersRound, show: clinical },
    { to: `${root}/plans`, label: 'Meal plans', icon: Utensils, show: clinical },
    { to: `${root}/knowledge`, label: 'Recipe vault', icon: CookingPot, show: role === 'owner' || role === 'practitioner' },
    { to: `${root}/team`, label: 'Team', icon: Building2, show: manageTeam },
    { to: `${root}/settings`, label: 'Settings', icon: Settings, show: manageTeam },
  ];

  return (
    <div className="organization-shell">
      <aside className="organization-sidebar">
        <NavLink className="organization-personal-link" to="/">← Personal</NavLink>
        <div className="organization-identity">
          <span>{organization.name.slice(0, 1).toUpperCase()}</span>
          <div><strong>{organization.name}</strong><small>{role}</small></div>
        </div>
        <label className="organization-office-filter">
          <span>Office filter</span>
          <select
            value={activeWorkspace?.id ?? ''}
            onChange={(event) => event.target.value ? selectWorkspace(event.target.value) : selectAllOffices()}
          >
            <option value="">All offices</option>
            {workspaces.filter((office) => !office.archived_at).map((office) => (
              <option value={office.id} key={office.id}>{office.name}</option>
            ))}
          </select>
        </label>
        <nav aria-label="Organization">
          {links.filter((item) => item.show).map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={`${to}${officeSearch}`}
              end={end}
              className={({ isActive }) => isActive ? 'is-active' : ''}
            ><Icon size={18} /><span>{label}</span></NavLink>
          ))}
        </nav>
        <div className="organization-switcher">
          <span>Switch organization</span>
          {account.organizations.filter((item) => item.organization.id !== organization.id).map((item) => (
            <NavLink key={item.organization.id} to={`/orgs/${item.organization.slug}`}>
              {item.organization.name}
            </NavLink>
          ))}
          <NavLink to="/organizations/new">+ New organization</NavLink>
        </div>
      </aside>
      <section className="organization-content"><Outlet /></section>
    </div>
  );
}
