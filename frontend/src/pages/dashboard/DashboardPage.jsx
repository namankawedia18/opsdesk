import { useCallback, useEffect, useMemo, useState } from 'react';
import { DashboardHeader } from '../../components/dashboard/DashboardHeader.jsx';
import { IncidentList } from '../../components/dashboard/IncidentList.jsx';
import { IncidentStatsSection } from '../../components/dashboard/IncidentStatsSection.jsx';
import { ReportIncidentModal } from '../../components/dashboard/ReportIncidentModal.jsx';
import { AlertBanner } from '../../components/ui/AlertBanner.jsx';
import { Button } from '../../components/ui/Button.jsx';
import {
  InboxIcon,
  PlusIcon,
  RefreshIcon,
  SearchIcon,
} from '../../components/ui/Icons.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { useBackendUserSync } from '../../hooks/useBackendUserSync.js';
import {
  getIncidentStats,
  listIncidents,
} from '../../services/incidentService.js';
import '../../styles/dashboard.css';
import {
  buildIncidentListCacheKey,
  getCachedIncidentList,
  getCachedStats,
  invalidateDashboardCache,
  setCachedIncidentList,
  setCachedStats,
} from '../../utils/dashboardCache.js';
import {
  getRoleMeta,
  INCIDENT_PRIORITY_OPTIONS,
  INCIDENT_STATUS_OPTIONS,
} from '../../utils/incidentFormatters.js';

const DEFAULT_LIMIT = 10;

const EMPTY_STATS = {
  total: 0,
  open: 0,
  in_progress: 0,
  resolved: 0,
  critical: 0,
};

const EMPTY_INCIDENTS_PAGE = {
  items: [],
  total: 0,
  page: 1,
  limit: DEFAULT_LIMIT,
  total_pages: 0,
};

function normalizeStats(data) {
  return {
    total: typeof data?.total === 'number' ? data.total : 0,
    open: typeof data?.open === 'number' ? data.open : 0,
    in_progress: typeof data?.in_progress === 'number' ? data.in_progress : 0,
    resolved: typeof data?.resolved === 'number' ? data.resolved : 0,
    critical: typeof data?.critical === 'number' ? data.critical : 0,
  };
}

function normalizeIncidentsPage(response, fallbackPage) {
  return {
    items: Array.isArray(response?.items) ? response.items : [],
    total: typeof response?.total === 'number' ? response.total : 0,
    page: typeof response?.page === 'number' ? response.page : fallbackPage,
    limit:
      typeof response?.limit === 'number' ? response.limit : DEFAULT_LIMIT,
    total_pages:
      typeof response?.total_pages === 'number' ? response.total_pages : 0,
  };
}

export function DashboardPage() {
  const { user, backendUser } = useAuth();
  const { profileLoading, profileError, retryProfileSync } =
    useBackendUserSync();

  const [incidentsData, setIncidentsData] = useState(EMPTY_INCIDENTS_PAGE);
  const [hasLoadedIncidents, setHasLoadedIncidents] = useState(false);
  const [incidentsLoading, setIncidentsLoading] = useState(false);
  const [incidentsError, setIncidentsError] = useState('');
  const [refreshTick, setRefreshTick] = useState(0);

  const [stats, setStats] = useState(EMPTY_STATS);
  const [hasLoadedStats, setHasLoadedStats] = useState(false);
  const [statsLoading, setStatsLoading] = useState(false);
  const [statsError, setStatsError] = useState('');
  const [statsRefreshTick, setStatsRefreshTick] = useState(0);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [sortOrder, setSortOrder] = useState('desc');
  const [page, setPage] = useState(1);

  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [successNotice, setSuccessNotice] = useState('');

  const currentCacheKey = buildIncidentListCacheKey({
    page,
    limit: DEFAULT_LIMIT,
    sortOrder,
    status: statusFilter,
    priority: priorityFilter,
    search: debouncedSearch,
  });

  const cachedStats = backendUser ? getCachedStats(backendUser.id) : null;
  const cachedPage = backendUser
    ? getCachedIncidentList(backendUser.id, currentCacheKey)
    : null;

  const activeStats = cachedStats ?? stats;
  const activeIncidentsData = cachedPage ?? incidentsData;

  // Debounce search input only when the trimmed query actually changes.
  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === debouncedSearch) {
      return undefined;
    }

    const timer = setTimeout(() => {
      setDebouncedSearch(trimmed);
      setPage(1);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchInput, debouncedSearch]);

  // Fetch complete authorized incident statistics from GET /incidents/stats.
  useEffect(() => {
    if (!backendUser || getCachedStats(backendUser.id)) {
      return undefined;
    }

    const controller = new AbortController();
    let cancelled = false;

    async function fetchStats() {
      setStatsLoading(true);
      setStatsError('');

      try {
        const data = await getIncidentStats({ signal: controller.signal });
        if (!cancelled) {
          const normalized = normalizeStats(data);
          setCachedStats(backendUser.id, normalized);
          setStats(normalized);
          setHasLoadedStats(true);
        }
      } catch (error) {
        if (!cancelled && error?.code !== 'REQUEST_ABORTED') {
          setStatsError(
            error?.message || 'Unable to load incident statistics.',
          );
        }
      } finally {
        if (!cancelled) {
          setStatsLoading(false);
        }
      }
    }

    fetchStats();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [backendUser, statsRefreshTick]);

  // Fetch incidents from GET /incidents/ once backendUser is available.
  useEffect(() => {
    if (!backendUser || getCachedIncidentList(backendUser.id, currentCacheKey)) {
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
          const normalized = normalizeIncidentsPage(response, page);
          setCachedIncidentList(backendUser.id, currentCacheKey, normalized);
          setIncidentsData(normalized);
          setHasLoadedIncidents(true);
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
    currentCacheKey,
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
      return activeIncidentsData.items.filter(
        (item) => item.created_by === backendUser.id,
      );
    }
    if (backendUser.role === 'IT_AGENT' || backendUser.role === 'ADMIN') {
      return activeIncidentsData.items;
    }
    return [];
  }, [backendUser, activeIncidentsData.items]);

  const incidentsReady = Boolean(cachedPage) || hasLoadedIncidents;
  const statsReady = Boolean(cachedStats) || hasLoadedStats;

  const isInitialLoading =
    profileLoading || (incidentsLoading && !incidentsReady);
  const isRefreshingIncidents = incidentsLoading && incidentsReady;
  const isStatsInitialLoading =
    profileLoading || (statsLoading && !statsReady);
  const activeError = profileError || incidentsError;
  const hasActiveFilters = Boolean(
    debouncedSearch || statusFilter || priorityFilter,
  );
  const totalPages = Math.max(1, activeIncidentsData.total_pages);

  function handleRetry() {
    setSuccessNotice('');
    if (profileError || !backendUser) {
      retryProfileSync();
    } else {
      invalidateDashboardCache();
      setRefreshTick((prev) => prev + 1);
      setStatsRefreshTick((prev) => prev + 1);
    }
  }

  const handleRetryStats = useCallback(() => {
    if (profileError || !backendUser) {
      retryProfileSync();
    } else {
      invalidateDashboardCache();
      setStatsRefreshTick((prev) => prev + 1);
    }
  }, [profileError, backendUser, retryProfileSync]);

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
    setStatsRefreshTick((prev) => prev + 1);
  }

  function handleClearFilters() {
    setSearchInput('');
    setDebouncedSearch('');
    setStatusFilter('');
    setPriorityFilter('');
    setPage(1);
  }

  return (
    <div className="dash-shell">
      <DashboardHeader section="Incidents" />

      <main className="dash-main">
        <div className="dash-page-head">
          <div>
            <h1 className="dash-page-title">{roleMeta.heading}</h1>
            <p className="dash-page-subtitle">{roleMeta.subtitle}</p>
          </div>

          <div className="dash-head-actions">
            {backendUser && !activeError ? (
              <span className="dash-count-badge">
                {activeIncidentsData.total}{' '}
                {activeIncidentsData.total === 1 ? 'incident' : 'incidents'}
              </span>
            ) : null}

            <button
              type="button"
              className="dash-refresh-btn"
              onClick={handleRetry}
              disabled={isInitialLoading || isRefreshingIncidents || statsLoading}
            >
              <RefreshIcon size={15} />
              <span>
                {isRefreshingIncidents || statsLoading
                  ? 'Refreshing...'
                  : 'Refresh'}
              </span>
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

        {!profileError ? (
          <IncidentStatsSection
            stats={activeStats}
            loading={isStatsInitialLoading}
            error={statsError}
            onRetry={handleRetryStats}
          />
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

          {isInitialLoading ? (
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
              <IncidentList
                incidents={visibleIncidents}
                isRefreshing={isRefreshingIncidents}
              />

              <div className="dash-pagination">
                <span>
                  Page {activeIncidentsData.page} of {totalPages} (
                  {activeIncidentsData.total} total)
                </span>
                <div className="dash-pagination-actions">
                  <button
                    type="button"
                    className="dash-page-btn"
                    disabled={page <= 1 || isRefreshingIncidents}
                    onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    className="dash-page-btn"
                    disabled={page >= totalPages || isRefreshingIncidents}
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
