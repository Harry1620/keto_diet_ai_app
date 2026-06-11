import { useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAccount, useAuth } from '../context';
import './TenantHeader.css';

export default function TenantHeader() {
  const {
    account,
    activeOrganization,
    activeWorkspace,
    allOfficesSelected,
    loading,
    selectAllOffices,
    selectOrganization,
    selectWorkspace,
  } = useAccount();
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const detailsRef = useRef<HTMLDetailsElement>(null);

  if (!account || !activeOrganization) {
    const cachedOrganization =
      sessionStorage.getItem('nourish.activeOrganizationName') || '';
    const cachedWorkspace =
      sessionStorage.getItem('nourish.activeWorkspaceName') || '';

    return (
      <div className="tenant-header tenant-header-loading" aria-hidden="true">
        <div className="tenant-header-inner">
          <div className="tenant-switcher-placeholder">
            {cachedOrganization ? (
              <>
                <strong>{cachedOrganization}</strong>
                <small>{cachedWorkspace || 'Loading office...'}</small>
              </>
            ) : (
              <>
                <span className="tenant-loading-line tenant-loading-line-main" />
                <span className="tenant-loading-line tenant-loading-line-sub" />
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  const canManage =
    activeOrganization.role === 'owner' ||
    activeOrganization.role === 'admin';

  function closeMenu() {
    detailsRef.current?.removeAttribute('open');
  }

  return (
    <div className="tenant-header">
      <div className="tenant-header-inner">
        <button
          className="tenant-brand"
          type="button"
          onClick={() => navigate('/')}
        >
          <span className="tenant-brand-mark">N</span>
          <span>Nourish</span>
        </button>

        <details
          className="tenant-switcher"
          ref={detailsRef}
          data-loading={loading || undefined}
        >
          <summary>
            <span>
              <strong
                data-initial={activeOrganization.organization.name
                  .slice(0, 1)
                  .toUpperCase()}
              >
                {activeOrganization.organization.name}
              </strong>
              <small>
                {allOfficesSelected
                  ? 'All offices'
                  : activeWorkspace?.name || 'Choose office'}
              </small>
            </span>
            <span className="tenant-chevron">⌄</span>
          </summary>

          <div className="tenant-menu">
            <div className="tenant-menu-heading">
              <span>Organizations and offices</span>
              <small>{activeOrganization.role}</small>
            </div>

            <div className="tenant-menu-scroll">
              {account.organizations.map((tenant) => {
                const isCurrentOrganization =
                  tenant.organization.id ===
                  activeOrganization.organization.id;
                const tenantCanManage =
                  tenant.role === 'owner' || tenant.role === 'admin';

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
                            {allOfficesSelected && <span>✓</span>}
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
                                {workspace.is_default && (
                                  <small> Default</small>
                                )}
                              </span>
                              {activeWorkspace?.id === workspace.id && (
                                <span>✓</span>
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
              <button
                type="button"
                onClick={() => {
                  navigate('/clients');
                  closeMenu();
                }}
              >
                Client directory
              </button>
              <button
                type="button"
                onClick={() => {
                  navigate('/organizations/new');
                  closeMenu();
                }}
              >
                + New organization
              </button>
              {canManage && (
                <button
                  type="button"
                  onClick={() => {
                    navigate('/organization/settings');
                    closeMenu();
                  }}
                >
                  Manage offices
                </button>
              )}
              <button type="button" onClick={() => void signOut()}>
                Sign out
              </button>
            </div>
          </div>
        </details>
      </div>
    </div>
  );
}
