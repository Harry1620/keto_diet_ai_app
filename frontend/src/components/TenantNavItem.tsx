import { useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  canManageKnowledge,
  canManageOrganization,
  canUseAllOffices,
  useAccount,
  useAuth,
} from '../context';
import './TenantNavItem.css';

export default function TenantNavItem() {
  const {
    account,
    personalContextActive,
    activeOrganization,
    activeWorkspace,
    allOfficesSelected,
    loading,
    error,
    refreshAccount,
    selectAllOffices,
    selectOrganization,
    selectPersonal,
    selectWorkspace,
  } = useAccount();
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const detailsRef = useRef<HTMLDetailsElement>(null);

  if (!loading && error && !account) {
    return (
      <button
        className="tenant-nav-item tenant-nav-error"
        type="button"
        onClick={() => void refreshAccount()}
      >
        <span className="tenant-nav-icon">!</span>
        <span className="tenant-nav-copy">
          <strong>Workspace unavailable</strong>
          <small>Tap to retry</small>
        </span>
      </button>
    );
  }

  if (loading || !account) {
    const organization =
      sessionStorage.getItem('nourish.activeOrganizationName') || 'Workspace';
    const workspace =
      sessionStorage.getItem('nourish.activeWorkspaceName') || 'Loading...';

    return (
      <div className="tenant-nav-item tenant-nav-loading" aria-hidden="true">
        <span className="tenant-nav-icon">
          {organization.slice(0, 1).toUpperCase()}
        </span>
        <span className="tenant-nav-copy">
          <strong>{organization}</strong>
          <small>{workspace}</small>
        </span>
      </div>
    );
  }

  const canManage = Boolean(
    activeOrganization && canManageOrganization(activeOrganization.role),
  );
  const canManageRecipeVault = Boolean(
    activeOrganization && canManageKnowledge(activeOrganization.role),
  );
  const personalContext = account.personal ?? {
    available: true,
    label: 'Personal',
    workspaceLabel: 'Wellness',
  };

  function closeMenu() {
    detailsRef.current?.removeAttribute('open');
  }

  return (
    <details
      className="tenant-nav-item tenant-switcher"
      ref={detailsRef}
      data-loading={loading || undefined}
    >
      <summary>
        <span className="tenant-nav-icon">
          {personalContextActive
            ? 'P'
            : activeOrganization?.organization.name.slice(0, 1).toUpperCase()}
        </span>
        <span className="tenant-nav-copy">
          <strong>
            {personalContextActive
              ? personalContext.label
              : activeOrganization?.organization.name}
          </strong>
          <small>
            {personalContextActive
              ? personalContext.workspaceLabel
              : allOfficesSelected
                ? 'All offices'
                : activeWorkspace?.name || 'Choose office'}
          </small>
        </span>
        <span className="tenant-chevron">&#8964;</span>
        <span className="tenant-mobile-label">
          {personalContextActive ? 'Personal' : 'Organization'}
        </span>
      </summary>

      <div className="tenant-menu">
        <div className="tenant-menu-heading">
          <span>Accounts and organizations</span>
          <small>{personalContextActive ? 'personal' : activeOrganization?.role}</small>
        </div>

        <div className="tenant-menu-scroll">
          <section className="tenant-menu-organization">
            <button
              className={`tenant-organization-row ${
                personalContextActive ? 'is-active' : ''
              }`}
              type="button"
              onClick={() => {
                selectPersonal();
                navigate('/');
                closeMenu();
              }}
            >
              <span className="tenant-avatar">P</span>
              <span>
                <strong>{personalContext.label}</strong>
                <small>{personalContext.workspaceLabel}</small>
              </span>
            </button>
          </section>

          {account.organizations.map((tenant) => {
            const isCurrentOrganization =
              tenant.organization.id === activeOrganization?.organization.id;
            const tenantCanManage = canUseAllOffices(tenant.role);

            return (
              <section
                className="tenant-menu-organization"
                key={tenant.organization.id}
              >
                <button
                  className={`tenant-organization-row ${
                    isCurrentOrganization ? 'is-active' : ''
                  }`}
                  type="button"
                  onClick={() => {
                    selectOrganization(tenant.organization.id);
                    navigate('/');
                    closeMenu();
                  }}
                >
                  <span className="tenant-avatar">
                    {tenant.organization.name.slice(0, 1).toUpperCase()}
                  </span>
                  <span>
                    <strong>{tenant.organization.name}</strong>
                    <small>{tenant.role}</small>
                  </span>
                </button>

                {isCurrentOrganization && (
                  <div className="tenant-office-list">
                    {tenantCanManage && (
                      <button
                        className={allOfficesSelected ? 'is-selected' : ''}
                        type="button"
                        onClick={() => {
                          selectAllOffices();
                          closeMenu();
                        }}
                      >
                        <span>All offices</span>
                        {allOfficesSelected && <span>&#10003;</span>}
                      </button>
                    )}

                    {tenant.workspaces
                      .filter((workspace) => !workspace.archived_at)
                      .map((workspace) => (
                        <button
                          className={
                            activeWorkspace?.id === workspace.id
                              ? 'is-selected'
                              : ''
                          }
                          type="button"
                          key={workspace.id}
                          onClick={() => {
                            selectWorkspace(workspace.id);
                            closeMenu();
                          }}
                        >
                          <span>
                            {workspace.name}
                            {workspace.is_default && <small> Default</small>}
                          </span>
                          {activeWorkspace?.id === workspace.id && (
                            <span>&#10003;</span>
                          )}
                        </button>
                      ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>

        <div className="tenant-menu-actions">
          {activeOrganization && (
            <button
              type="button"
              onClick={() => {
                navigate('/clients');
                closeMenu();
              }}
            >
              Client directory
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              navigate('/organizations/new');
              closeMenu();
            }}
          >
            + New organization
          </button>
          {canManageRecipeVault && (
            <button
              type="button"
              onClick={() => {
                navigate('/knowledge?setup=recipes');
                closeMenu();
              }}
            >
              Recipe vault
            </button>
          )}
          {canManage && (
            <button
              type="button"
              onClick={() => {
                navigate('/organization/settings');
                closeMenu();
              }}
            >
              Organization settings
            </button>
          )}
          <button type="button" onClick={() => void signOut()}>
            Sign out
          </button>
        </div>
      </div>
    </details>
  );
}
