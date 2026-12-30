import { memo, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.js';
import { getRoleMeta } from '../../utils/incidentFormatters.js';
import { LogOutIcon, OpsDeskLogo } from '../ui/Icons.jsx';

export const DashboardHeader = memo(function DashboardHeader({
  section = 'Incidents',
}) {
  const { user, backendUser, signOut } = useAuth();
  const [signingOut, setSigningOut] = useState(false);

  const roleMeta = getRoleMeta(backendUser?.role);
  const isAdmin = backendUser?.role === 'ADMIN';

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await signOut();
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <header className="dash-header">
      <div className="dash-header-inner">
        <div className="dash-header-left">
          <div className="dash-brand">
            <Link to="/dashboard" className="dash-brand-link">
              <OpsDeskLogo size={28} />
              <span className="dash-brand-name">OpsDesk</span>
            </Link>
            <span className="dash-brand-divider" aria-hidden="true">
              /
            </span>
            <span className="dash-brand-section">{section}</span>
          </div>

          {isAdmin ? (
            <nav className="dash-nav" aria-label="Primary navigation">
              <NavLink
                to="/dashboard"
                className={({ isActive }) =>
                  ['dash-nav-link', isActive ? 'is-active' : '']
                    .filter(Boolean)
                    .join(' ')
                }
              >
                Incidents
              </NavLink>
              <NavLink
                to="/admin/users"
                className={({ isActive }) =>
                  ['dash-nav-link', isActive ? 'is-active' : '']
                    .filter(Boolean)
                    .join(' ')
                }
              >
                User Management
              </NavLink>
            </nav>
          ) : null}
        </div>

        <div className="dash-header-user">
          <div className="dash-user-meta">
            <div className="dash-user-name-row">
              <span className="dash-user-name">
                {backendUser?.full_name || user?.displayName || 'OpsDesk User'}
              </span>
              {backendUser?.role ? (
                <span className="dash-role-pill">{roleMeta.label}</span>
              ) : null}
              {backendUser ? (
                <span
                  className={[
                    'dash-account-pill',
                    backendUser.is_active ? 'is-active' : 'is-inactive',
                  ].join(' ')}
                >
                  {backendUser.is_active ? 'Active' : 'Inactive'}
                </span>
              ) : null}
            </div>
            <span className="dash-user-email">
              {backendUser?.email || user?.email}
            </span>
          </div>

          <button
            type="button"
            className="dash-signout-btn"
            onClick={handleSignOut}
            disabled={signingOut}
          >
            <LogOutIcon size={15} />
            <span>{signingOut ? 'Signing out...' : 'Sign out'}</span>
          </button>
        </div>
      </div>
    </header>
  );
});
