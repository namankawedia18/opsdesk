import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { DeactivateUserModal } from '../../components/admin/DeactivateUserModal.jsx';
import { UserManagementList } from '../../components/admin/UserManagementList.jsx';
import { DashboardHeader } from '../../components/dashboard/DashboardHeader.jsx';
import { AlertBanner } from '../../components/ui/AlertBanner.jsx';
import { Button } from '../../components/ui/Button.jsx';
import {
  ArrowLeftIcon,
  InboxIcon,
  RefreshIcon,
} from '../../components/ui/Icons.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { useBackendUserSync } from '../../hooks/useBackendUserSync.js';
import {
  activateUser,
  deactivateUser,
  listUsers,
  updateUserRole,
} from '../../services/userService.js';
import '../../styles/dashboard.css';
import {
  getRoleMeta,
  USER_ROLE_OPTIONS,
} from '../../utils/incidentFormatters.js';

export function AdminUsersPage() {
  const { backendUser } = useAuth();
  const { profileLoading, profileError, retryProfileSync } =
    useBackendUserSync();

  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersError, setUsersError] = useState('');
  const [refreshTick, setRefreshTick] = useState(0);

  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [busyState, setBusyState] = useState(null);
  const [deactivateTarget, setDeactivateTarget] = useState(null);
  const [feedback, setFeedback] = useState({ variant: 'info', message: '' });

  const isAdmin = backendUser?.role === 'ADMIN';

  useEffect(() => {
    if (!isAdmin) {
      return undefined;
    }

    const controller = new AbortController();
    let cancelled = false;

    async function fetchUsers() {
      setUsersLoading(true);
      setUsersError('');

      try {
        const isActiveParam =
          statusFilter === ''
            ? undefined
            : statusFilter === 'ACTIVE'
              ? true
              : false;

        const data = await listUsers(
          {
            role: roleFilter || undefined,
            is_active: isActiveParam,
          },
          { signal: controller.signal },
        );

        if (!cancelled) {
          setUsers(Array.isArray(data) ? data : []);
        }
      } catch (error) {
        if (!cancelled && error?.code !== 'REQUEST_ABORTED') {
          setUsersError(
            error?.message || 'Unable to load registered users from the server.',
          );
        }
      } finally {
        if (!cancelled) {
          setUsersLoading(false);
        }
      }
    }

    fetchUsers();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [isAdmin, roleFilter, statusFilter, refreshTick]);

  const isLoading = profileLoading || (isAdmin && usersLoading);
  const hasActiveFilters = Boolean(roleFilter || statusFilter);

  function handleRetry() {
    setFeedback({ variant: 'info', message: '' });
    if (profileError || !backendUser) {
      retryProfileSync();
    } else {
      setRefreshTick((prev) => prev + 1);
    }
  }

  function handleClearFilters() {
    setRoleFilter('');
    setStatusFilter('');
  }

  async function handleRoleChange(targetUser, nextRole) {
    if (busyState || targetUser.id === backendUser?.id) {
      return;
    }

    setBusyState({ userId: targetUser.id, action: 'role' });
    setFeedback({ variant: 'info', message: '' });

    try {
      const updated = await updateUserRole(targetUser.id, nextRole);
      setFeedback({
        variant: 'success',
        message: `Updated role for ${updated.full_name} to ${getRoleMeta(updated.role).label}.`,
      });
      setRefreshTick((prev) => prev + 1);
    } catch (error) {
      setFeedback({
        variant: 'error',
        message:
          error?.message || 'Unable to update user role. Please try again.',
      });
    } finally {
      setBusyState(null);
    }
  }

  async function handleActivateUser(targetUser) {
    if (busyState) {
      return;
    }

    setBusyState({ userId: targetUser.id, action: 'status' });
    setFeedback({ variant: 'info', message: '' });

    try {
      const updated = await activateUser(targetUser.id);
      setFeedback({
        variant: 'success',
        message: `Activated account for ${updated.full_name} (${updated.email}).`,
      });
      setRefreshTick((prev) => prev + 1);
    } catch (error) {
      setFeedback({
        variant: 'error',
        message:
          error?.message || 'Unable to activate user account. Please try again.',
      });
    } finally {
      setBusyState(null);
    }
  }

  async function handleConfirmDeactivate(targetUser) {
    if (busyState || targetUser.id === backendUser?.id) {
      return;
    }

    setBusyState({ userId: targetUser.id, action: 'status' });
    setFeedback({ variant: 'info', message: '' });

    try {
      const updated = await deactivateUser(targetUser.id);
      setDeactivateTarget(null);
      setFeedback({
        variant: 'success',
        message: `Deactivated account for ${updated.full_name} (${updated.email}).`,
      });
      setRefreshTick((prev) => prev + 1);
    } catch (error) {
      setDeactivateTarget(null);
      setFeedback({
        variant: 'error',
        message:
          error?.message ||
          'Unable to deactivate user account. Please try again.',
      });
    } finally {
      setBusyState(null);
    }
  }

  const handleCancelDeactivate = useCallback(() => {
    setDeactivateTarget(null);
  }, []);

  return (
    <div className="dash-shell">
      <DashboardHeader section="User Management" />

      <main className="dash-main">
        <div className="dash-details-topbar">
          <Link to="/dashboard" className="dash-back-btn">
            <ArrowLeftIcon size={15} />
            <span>Back to Incidents</span>
          </Link>
        </div>

        <div className="dash-page-head">
          <div>
            <h1 className="dash-page-title">User Management</h1>
            <p className="dash-page-subtitle">
              {backendUser
                ? `Signed in as ${backendUser.full_name} (${getRoleMeta(backendUser.role).label} · ${backendUser.is_active ? 'Active' : 'Inactive'}). Manage user roles and account status.`
                : 'Manage registered OpsDesk user roles and account status.'}
            </p>
          </div>

          {isAdmin ? (
            <div className="dash-head-actions">
              {!usersError ? (
                <span className="dash-count-badge">
                  {users.length} {users.length === 1 ? 'user' : 'users'}
                </span>
              ) : null}

              <button
                type="button"
                className="dash-refresh-btn"
                onClick={handleRetry}
                disabled={isLoading || Boolean(busyState)}
              >
                <RefreshIcon size={15} />
                <span>Refresh</span>
              </button>
            </div>
          ) : null}
        </div>

        {feedback.message ? (
          <div className="dash-feedback-banner">
            <AlertBanner variant={feedback.variant}>
              <div className="dash-feedback-inner">
                <span>{feedback.message}</span>
                <button
                  type="button"
                  className="dash-banner-dismiss"
                  onClick={() => setFeedback({ variant: 'info', message: '' })}
                >
                  Dismiss
                </button>
              </div>
            </AlertBanner>
          </div>
        ) : null}

        <section className="dash-panel" aria-label="Registered users">
          {profileLoading ? (
            <div className="dash-state-box" role="status" aria-live="polite">
              <div className="dash-spinner" aria-hidden="true" />
              <p className="dash-state-title">Verifying permissions...</p>
              <p className="dash-state-text">
                Checking your OpsDesk account profile.
              </p>
            </div>
          ) : profileError ? (
            <div className="dash-error-box">
              <AlertBanner variant="error">{profileError}</AlertBanner>
              <div className="dash-error-actions">
                <Button type="button" variant="secondary" onClick={handleRetry}>
                  Retry
                </Button>
              </div>
            </div>
          ) : !isAdmin ? (
            <div className="dash-error-box">
              <AlertBanner variant="error">
                Administrator access is required to view and manage user
                accounts.
              </AlertBanner>
              <div className="dash-error-actions">
                <Link to="/dashboard" className="dash-back-btn">
                  <ArrowLeftIcon size={15} />
                  <span>Back to Dashboard</span>
                </Link>
              </div>
            </div>
          ) : (
            <>
              <div className="dash-users-toolbar">
                <div className="dash-filter-field">
                  <label className="dash-status-field-label" htmlFor="filter-user-role">
                    Filter by role
                  </label>
                  <select
                    id="filter-user-role"
                    className="dash-control"
                    value={roleFilter}
                    onChange={(event) => setRoleFilter(event.target.value)}
                    disabled={usersLoading || Boolean(busyState)}
                  >
                    <option value="">All roles</option>
                    {USER_ROLE_OPTIONS.map((roleOption) => (
                      <option key={roleOption} value={roleOption}>
                        {getRoleMeta(roleOption).label} ({roleOption})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="dash-filter-field">
                  <label className="dash-status-field-label" htmlFor="filter-user-status">
                    Filter by account status
                  </label>
                  <select
                    id="filter-user-status"
                    className="dash-control"
                    value={statusFilter}
                    onChange={(event) => setStatusFilter(event.target.value)}
                    disabled={usersLoading || Boolean(busyState)}
                  >
                    <option value="">All statuses</option>
                    <option value="ACTIVE">Active</option>
                    <option value="INACTIVE">Inactive</option>
                  </select>
                </div>
              </div>

              {usersLoading ? (
                <div className="dash-state-box" role="status" aria-live="polite">
                  <div className="dash-spinner" aria-hidden="true" />
                  <p className="dash-state-title">Loading users...</p>
                  <p className="dash-state-text">
                    Fetching registered user accounts from the OpsDesk backend.
                  </p>
                </div>
              ) : usersError ? (
                <div className="dash-error-box">
                  <AlertBanner variant="error">{usersError}</AlertBanner>
                  <div className="dash-error-actions">
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={handleRetry}
                    >
                      Retry
                    </Button>
                  </div>
                </div>
              ) : users.length === 0 ? (
                <div className="dash-state-box">
                  <div className="dash-state-icon">
                    <InboxIcon size={24} />
                  </div>
                  <h2 className="dash-state-title">
                    {hasActiveFilters
                      ? 'No matching users found'
                      : 'No users found'}
                  </h2>
                  <p className="dash-state-text">
                    {hasActiveFilters
                      ? 'Try adjusting or clearing your role and status filters.'
                      : 'No registered user accounts are currently available.'}
                  </p>
                  {hasActiveFilters ? (
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={handleClearFilters}
                    >
                      Clear filters
                    </Button>
                  ) : null}
                </div>
              ) : (
                <UserManagementList
                  users={users}
                  currentUserId={backendUser.id}
                  busyState={busyState}
                  onRoleChange={handleRoleChange}
                  onRequestDeactivate={setDeactivateTarget}
                  onActivate={handleActivateUser}
                />
              )}
            </>
          )}
        </section>
      </main>

      <DeactivateUserModal
        targetUser={deactivateTarget}
        isSubmitting={
          Boolean(deactivateTarget) &&
          busyState?.userId === deactivateTarget?.id &&
          busyState?.action === 'status'
        }
        onCancel={handleCancelDeactivate}
        onConfirm={handleConfirmDeactivate}
      />
    </div>
  );
}
