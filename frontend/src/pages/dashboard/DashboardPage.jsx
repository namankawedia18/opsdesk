import { useCallback, useEffect, useMemo, useState } from 'react';
import { IncidentList } from '../../components/dashboard/IncidentList.jsx';
import { ReportIncidentModal } from '../../components/dashboard/ReportIncidentModal.jsx';
import { AlertBanner } from '../../components/ui/AlertBanner.jsx';
import { Button } from '../../components/ui/Button.jsx';
import {
  InboxIcon,
  LogOutIcon,
  OpsDeskLogo,
  PlusIcon,
  RefreshIcon,
  SearchIcon,
} from '../../components/ui/Icons.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import '../../styles/dashboard.css';
import { listIncidents } from '../../services/incidentService.js';
import {
  getRoleMeta,
  INCIDENT_PRIORITY_OPTIONS,
  INCIDENT_STATUS_OPTIONS,
} from '../../utils/incidentFormatters.js';

const DEFAULT_LIMIT = 10;

export function DashboardPage() {
  const { user, backendUser, syncUserProfile, signOut } = useAuth();

  const [profileError, setProfileError] = useState('');
  const [profileRetryTick, setProfileRetryTick] = useState(0);

  const [incidentsData, setIncidentsData] = useState({
    items: [],
    total: 0,
    page: 1,
    limit: DEFAULT_LIMIT,
    total_pages: 0,
  });
  const [incidentsLoading, setIncidentsLoading] = useState(false);
  const [incidentsError, setIncidentsError] = useState('');
  const [refreshTick, setRefreshTick] = useState(0);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [sortOrder, setSortOrder] = useState('desc');
  const [page, setPage] = useState(1);

  const [signingOut, setSigningOut] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [successNotice, setSuccessNotice] = useState('');

  // Debounce search input to avoid excessive backend queries while typing.
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchInput]);

  // Sync Firebase user with FastAPI POST /users/me to obtain backendUser and role.
  useEffect(() => {
    if (!user || backendUser) {
      return undefined;
    }

    const controller = new AbortController();
    let cancelled = false;

    async function loadProfile() {
      try {
        await syncUserProfile({ signal: controller.signal });
      } catch (error) {
        if (!cancelled && error?.code !== 'REQUEST_ABORTED') {
          setProfileError(
            error?.message || 'Unable to load your OpsDesk user profile.',
          );
        }
      }
    }

    loadProfile();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [user, backendUser, syncUserProfile, profileRetryTick]);

  // Fetch incidents from GET /incidents/ once backendUser is available.
  useEffect(() => {
    if (!backendUser) {
      return undefined;
    }

    const controller = new AbortController();
    let cancelled = false;

    async function fetchIncidents() {
      setIncidentsLoading(true);
      setIncidentsError('');

      try {
        const response = await listIncidents(
          {
            page,
            limit: DEFAULT_LIMIT,
            sort_order: sortOrder,
            status: statusFilter || undefined,
            priority: priorityFilter || undefined,
            search: debouncedSearch || undefined,
          },
          { signal: controller.signal },
        );

        if (!cancelled) {
          setIncidentsData({
            items: Array.isArray(response?.items) ? response.items : [],
            total: typeof response?.total === 'number' ? response.total : 0,
            page: typeof response?.page === 'number' ? response.page : page,
            limit:
              typeof response?.limit === 'number'
                ? response.limit
                : DEFAULT_LIMIT,
            total_pages:
              typeof response?.total_pages === 'number'
                ? response.total_pages
                : 0,
          });
        }
      } catch (error) {
        if (!cancelled && error?.code !== 'REQUEST_ABORTED') {
          setIncidentsError(
            error?.message || 'Unable to load incidents from the server.',
          );
        }
      } finally {
        if (!cancelled) {
          setIncidentsLoading(false);
        }
      }
    }

    fetchIncidents();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [
    backendUser,
    page,
    sortOrder,
    statusFilter,
    priorityFilter,
    debouncedSearch,
    refreshTick,
  ]);

  const role = backendUser?.role;
  const roleMeta = getRoleMeta(role);

  const visibleIncidents = useMemo(() => {
    if (!backendUser) {
      return [];
    }
    if (backendUser.role === 'EMPLOYEE') {
      return incidentsData.items.filter(
        (item) => item.created_by === backendUser.id,
      );
    }
    if (backendUser.role === 'IT_AGENT' || backendUser.role === 'ADMIN') {
      return incidentsData.items;
    }
    return [];
  }, [backendUser, incidentsData.items]);

  const profileLoading = Boolean(user && !backendUser && !profileError);
  const isLoading = profileLoading || incidentsLoading;
  const activeError = profileError || incidentsError;
  const hasActiveFilters = Boolean(
    debouncedSearch || statusFilter || priorityFilter,
  );
  const totalPages = Math.max(1, incidentsData.total_pages);

  function handleRetry() {
    setSuccessNotice('');
    if (profileError || !backendUser) {
      setProfileError('');
      setProfileRetryTick((prev) => prev + 1);
    } else {
      setRefreshTick((prev) => prev + 1);
    }
  }

  const handleCloseReportModal = useCallback(() => {
    setIsReportModalOpen(false);
  }, []);

  function handleIncidentCreated(createdIncident) {
    setIsReportModalOpen(false);
    setSuccessNotice(
      createdIncident?.id
        ? `Incident #${createdIncident.id} ("${createdIncident.title}") was reported successfully.`
        : 'Incident was reported successfully.',
    );
    setSearchInput('');
    setDebouncedSearch('');
    setStatusFilter('');
    setPriorityFilter('');
    setSortOrder('desc');
    setPage(1);
    setRefreshTick((prev) => prev + 1);
  }

  function handleClearFilters() {
    setSearchInput('');
    setDebouncedSearch('');
    setStatusFilter('');
    setPriorityFilter('');
    setPage(1);
  }

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await signOut();
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div className="dash-shell">
      <header className="dash-header">
        <div className="dash-header-inner">
          <div className="dash-brand">
            <OpsDeskLogo size={28} />
            <span className="dash-brand-name">OpsDesk</span>
            <span className="dash-brand-divider" aria-hidden="true">
              /
            </span>
            <span className="dash-brand-section">Incidents</span>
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

      <main className="dash-main">
        <div className="dash-page-head">
          <div>
            <h1 className="dash-page-title">{roleMeta.heading}</h1>
            <p className="dash-page-subtitle">{roleMeta.subtitle}</p>
          </div>

          <div className="dash-head-actions">
            {backendUser && !activeError ? (
              <span className="dash-count-badge">
                {incidentsData.total}{' '}
                {incidentsData.total === 1 ? 'incident' : 'incidents'}
              </span>
            ) : null}

            <button
              type="button"
              className="dash-refresh-btn"
              onClick={handleRetry}
              disabled={isLoading}
            >
              <RefreshIcon size={15} />
              <span>Refresh</span>
            </button>

            {user ? (
              <button
                type="button"
                className="dash-primary-btn"
                onClick={() => {
                  setSuccessNotice('');
                  setIsReportModalOpen(true);
                }}
                disabled={!backendUser || profileLoading || Boolean(profileError)}
              >
                <PlusIcon size={15} />
                <span>Report Incident</span>
              </button>
            ) : null}
          </div>
        </div>

        {successNotice ? (
          <div className="dash-feedback-banner">
            <AlertBanner variant="success">
              <div className="dash-feedback-inner">
                <span>{successNotice}</span>
                <button
                  type="button"
                  className="dash-banner-dismiss"
                  onClick={() => setSuccessNotice('')}
                >
                  Dismiss
                </button>
              </div>
            </AlertBanner>
          </div>
        ) : null}

        <section className="dash-panel" aria-label="Incident list">
          <div className="dash-toolbar">
            <div className="dash-search-wrap">
              <span className="dash-search-icon">
                <SearchIcon size={15} />
              </span>
              <input
                type="search"
                className="dash-control dash-control-search"
                placeholder="Search by title or description..."
                aria-label="Search incidents"
                maxLength={100}
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                disabled={profileLoading || Boolean(profileError)}
              />
            </div>

            <select
              className="dash-control"
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value);
                setPage(1);
              }}
              disabled={profileLoading || Boolean(profileError)}
            >
              <option value="">All statuses</option>
              {INCIDENT_STATUS_OPTIONS.map((status) => (
                <option key={status} value={status}>
                  {status.replaceAll('_', ' ')}
                </option>
              ))}
            </select>

            <select
              className="dash-control"
              aria-label="Filter by priority"
              value={priorityFilter}
              onChange={(event) => {
                setPriorityFilter(event.target.value);
                setPage(1);
              }}
              disabled={profileLoading || Boolean(profileError)}
            >
              <option value="">All priorities</option>
              {INCIDENT_PRIORITY_OPTIONS.map((priority) => (
                <option key={priority} value={priority}>
                  {priority}
                </option>
              ))}
            </select>

            <select
              className="dash-control"
              aria-label="Sort incidents"
              value={sortOrder}
              onChange={(event) => {
                setSortOrder(event.target.value);
                setPage(1);
              }}
              disabled={profileLoading || Boolean(profileError)}
            >
              <option value="desc">Newest ID first</option>
              <option value="asc">Oldest ID first</option>
            </select>
          </div>

          {isLoading ? (
            <div className="dash-state-box" role="status" aria-live="polite">
              <div className="dash-spinner" aria-hidden="true" />
              <p className="dash-state-title">Loading incidents...</p>
              <p className="dash-state-text">
                Fetching incident records from the OpsDesk backend.
              </p>
            </div>
          ) : activeError ? (
            <div className="dash-error-box">
              <AlertBanner variant="error">{activeError}</AlertBanner>
              <div className="dash-error-actions">
                <Button type="button" variant="secondary" onClick={handleRetry}>
                  Retry
                </Button>
              </div>
            </div>
          ) : visibleIncidents.length === 0 ? (
            <div className="dash-state-box">
              <div className="dash-state-icon">
                <InboxIcon size={24} />
              </div>
              <h2 className="dash-state-title">
                {hasActiveFilters
                  ? 'No matching incidents found'
                  : 'No incidents found'}
              </h2>
              <p className="dash-state-text">
                {hasActiveFilters
                  ? 'Try adjusting or clearing your search and filter criteria.'
                  : role === 'EMPLOYEE'
                    ? 'Incidents submitted by your account will appear here.'
                    : 'There are currently no incidents recorded in the system.'}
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
            <>
              <IncidentList incidents={visibleIncidents} />

              <div className="dash-pagination">
                <span>
                  Page {incidentsData.page} of {totalPages} ({incidentsData.total}{' '}
                  total)
                </span>
                <div className="dash-pagination-actions">
                  <button
                    type="button"
                    className="dash-page-btn"
                    disabled={page <= 1}
                    onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    className="dash-page-btn"
                    disabled={page >= totalPages}
                    onClick={() =>
                      setPage((prev) => Math.min(totalPages, prev + 1))
                    }
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      </main>

      <ReportIncidentModal
        isOpen={isReportModalOpen}
        onClose={handleCloseReportModal}
        onCreated={handleIncidentCreated}
      />
    </div>
  );
}
