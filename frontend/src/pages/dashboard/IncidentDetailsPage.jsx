import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { DashboardHeader } from '../../components/dashboard/DashboardHeader.jsx';
import { EditIncidentModal } from '../../components/dashboard/EditIncidentModal.jsx';
import { IncidentAssignmentSection } from '../../components/dashboard/IncidentAssignmentSection.jsx';
import { IncidentCommentsSection } from '../../components/dashboard/IncidentCommentsSection.jsx';
import { IncidentStatusSection } from '../../components/dashboard/IncidentStatusSection.jsx';
import {
  IncidentPriorityBadge,
  IncidentStatusBadge,
} from '../../components/dashboard/IncidentStatusBadge.jsx';
import { AlertBanner } from '../../components/ui/AlertBanner.jsx';
import { Button } from '../../components/ui/Button.jsx';
import {
  ArrowLeftIcon,
  EditIcon,
  InboxIcon,
} from '../../components/ui/Icons.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { useBackendUserSync } from '../../hooks/useBackendUserSync.js';
import { getIncidentById } from '../../services/incidentService.js';
import '../../styles/dashboard.css';
import {
  canAssignIncident,
  canEditIncident,
  canUpdateIncidentStatus,
  formatAssignedAgent,
  formatIncidentDate,
  getStatusMeta,
} from '../../utils/incidentFormatters.js';

function isValidIncidentId(value) {
  return typeof value === 'string' && /^[1-9]\d*$/.test(value);
}

export function IncidentDetailsPage() {
  const { incidentId } = useParams();
  const { backendUser } = useAuth();
  const { profileLoading, profileError, retryProfileSync } =
    useBackendUserSync();

  const [incident, setIncident] = useState(null);
  const [incidentLoading, setIncidentLoading] = useState(false);
  const [fetchError, setFetchError] = useState(null);
  const [retryTick, setRetryTick] = useState(0);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [successNotice, setSuccessNotice] = useState('');

  const validId = isValidIncidentId(incidentId);

  useEffect(() => {
    if (!backendUser || !validId) {
      return undefined;
    }

    const controller = new AbortController();
    let cancelled = false;

    async function loadIncident() {
      setIncidentLoading(true);
      setFetchError(null);

      try {
        const data = await getIncidentById(incidentId, {
          signal: controller.signal,
        });

        if (!cancelled) {
          if (
            backendUser.role === 'EMPLOYEE' &&
            data?.created_by !== backendUser.id
          ) {
            setFetchError({
              status: 403,
              message: 'You do not have permission to view this incident.',
            });
            return;
          }
          setIncident(data);
        }
      } catch (error) {
        if (!cancelled && error?.code !== 'REQUEST_ABORTED') {
          setFetchError({
            status: error?.status ?? 0,
            message:
              error?.message || 'Unable to load incident details from the server.',
          });
        }
      } finally {
        if (!cancelled) {
          setIncidentLoading(false);
        }
      }
    }

    loadIncident();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [backendUser, incidentId, validId, retryTick]);

  const currentIncident =
    incident && incident.id === Number(incidentId) ? incident : null;
  const isLoading = profileLoading || (incidentLoading && !currentIncident);
  const isNotFound = !validId || fetchError?.status === 404;
  const isForbidden = fetchError?.status === 403;
  const showEditButton =
    !isLoading &&
    !profileError &&
    !fetchError &&
    canEditIncident(backendUser, currentIncident);
  const showStatusSection =
    !isLoading &&
    !profileError &&
    !fetchError &&
    canUpdateIncidentStatus(backendUser, currentIncident);
  const showAssignmentSection =
    !isLoading &&
    !profileError &&
    !fetchError &&
    Boolean(currentIncident) &&
    canAssignIncident(backendUser);

  function handleRetry() {
    setSuccessNotice('');
    if (profileError || !backendUser) {
      retryProfileSync();
    } else {
      setRetryTick((prev) => prev + 1);
    }
  }

  const handleCloseEditModal = useCallback(() => {
    setIsEditModalOpen(false);
  }, []);

  function handleIncidentUpdated(updatedIncident) {
    setIsEditModalOpen(false);
    if (updatedIncident) {
      setIncident(updatedIncident);
    }
    setSuccessNotice(
      updatedIncident?.id
        ? `Incident #${updatedIncident.id} was updated successfully.`
        : 'Incident was updated successfully.',
    );
    setRetryTick((prev) => prev + 1);
  }

  function handleStatusUpdated(updatedIncident) {
    if (updatedIncident) {
      setIncident(updatedIncident);
    }
    const statusLabel = updatedIncident?.status
      ? getStatusMeta(updatedIncident.status).label
      : 'updated';
    setSuccessNotice(
      updatedIncident?.id
        ? `Incident #${updatedIncident.id} status updated to ${statusLabel}.`
        : 'Incident status updated successfully.',
    );
    setRetryTick((prev) => prev + 1);
  }

  function handleIncidentAssigned(updatedIncident, assignedAgent) {
    if (updatedIncident) {
      setIncident(updatedIncident);
    }
    const agentLabel = assignedAgent
      ? `${assignedAgent.full_name} (${assignedAgent.email})`
      : updatedIncident?.assigned_to != null
        ? `Agent #${updatedIncident.assigned_to}`
        : 'selected IT agent';
    setSuccessNotice(
      updatedIncident?.id
        ? `Incident #${updatedIncident.id} assigned to ${agentLabel}.`
        : `Incident assigned to ${agentLabel}.`,
    );
    setRetryTick((prev) => prev + 1);
  }

  return (
    <div className="dash-shell">
      <DashboardHeader section="Incident Details" />

      <main className="dash-main">
        <div className="dash-details-topbar">
          <Link to="/dashboard" className="dash-back-btn">
            <ArrowLeftIcon size={15} />
            <span>Back to Dashboard</span>
          </Link>

          {showEditButton ? (
            <button
              type="button"
              className="dash-primary-btn"
              onClick={() => {
                setSuccessNotice('');
                setIsEditModalOpen(true);
              }}
            >
              <EditIcon size={15} />
              <span>Edit Incident</span>
            </button>
          ) : null}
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

        <section className="dash-panel" aria-label="Incident details">
          {isLoading ? (
            <div className="dash-state-box" role="status" aria-live="polite">
              <div className="dash-spinner" aria-hidden="true" />
              <p className="dash-state-title">Loading incident details...</p>
              <p className="dash-state-text">
                Retrieving incident information from the OpsDesk backend.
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
          ) : isNotFound ? (
            <div className="dash-state-box">
              <div className="dash-state-icon">
                <InboxIcon size={24} />
              </div>
              <h1 className="dash-state-title">Incident not found</h1>
              <p className="dash-state-text">
                {validId
                  ? `Incident #${incidentId} does not exist or is no longer available.`
                  : 'The requested incident ID is invalid.'}
              </p>
              <Link to="/dashboard" className="dash-back-btn">
                <ArrowLeftIcon size={15} />
                <span>Back to Dashboard</span>
              </Link>
            </div>
          ) : fetchError ? (
            <div className="dash-error-box">
              <AlertBanner variant="error">{fetchError.message}</AlertBanner>
              <div className="dash-error-actions">
                {!isForbidden ? (
                  <Button type="button" variant="secondary" onClick={handleRetry}>
                    Retry
                  </Button>
                ) : null}
                <Link to="/dashboard" className="dash-back-btn">
                  <ArrowLeftIcon size={15} />
                  <span>Back to Dashboard</span>
                </Link>
              </div>
            </div>
          ) : currentIncident ? (
            <div className="dash-details-body">
              <header className="dash-details-header">
                <div className="dash-details-id-row">
                  <span className="dash-details-id">
                    Incident #{currentIncident.id}
                  </span>
                  <div className="dash-details-badges">
                    <IncidentStatusBadge value={currentIncident.status} />
                    <IncidentPriorityBadge value={currentIncident.priority} />
                  </div>
                </div>
                <h1 className="dash-details-title">{currentIncident.title}</h1>
              </header>

              <div className="dash-details-section">
                <h2 className="dash-details-section-label">Description</h2>
                <p className="dash-details-description">
                  {currentIncident.description}
                </p>
              </div>

              <div className="dash-details-section">
                <h2 className="dash-details-section-label">
                  Incident Metadata
                </h2>
                <dl className="dash-details-grid">
                  <div className="dash-details-field">
                    <dt>Incident ID</dt>
                    <dd>#{currentIncident.id}</dd>
                  </div>

                  <div className="dash-details-field">
                    <dt>Status</dt>
                    <dd>
                      <IncidentStatusBadge value={currentIncident.status} />
                    </dd>
                  </div>

                  <div className="dash-details-field">
                    <dt>Priority</dt>
                    <dd>
                      <IncidentPriorityBadge value={currentIncident.priority} />
                    </dd>
                  </div>

                  <div className="dash-details-field">
                    <dt>Creator ID</dt>
                    <dd>
                      {currentIncident.created_by != null
                        ? `User #${currentIncident.created_by}`
                        : 'Unknown'}
                    </dd>
                  </div>

                  <div className="dash-details-field">
                    <dt>Assigned Agent</dt>
                    <dd
                      className={
                        currentIncident.assigned_to == null
                          ? 'dash-cell-muted'
                          : undefined
                      }
                    >
                      {formatAssignedAgent(currentIncident.assigned_to)}
                    </dd>
                  </div>

                  <div className="dash-details-field">
                    <dt>Created Date</dt>
                    <dd>{formatIncidentDate(currentIncident.created_at)}</dd>
                  </div>

                  <div className="dash-details-field">
                    <dt>Last Updated Date</dt>
                    <dd>{formatIncidentDate(currentIncident.updated_at)}</dd>
                  </div>
                </dl>
              </div>

              {showAssignmentSection ? (
                <IncidentAssignmentSection
                  key={`${currentIncident.id}-${currentIncident.assigned_to ?? 'unassigned'}`}
                  incident={currentIncident}
                  onAssigned={handleIncidentAssigned}
                />
              ) : null}

              {showStatusSection ? (
                <IncidentStatusSection
                  key={`${currentIncident.id}-${currentIncident.status}`}
                  incident={currentIncident}
                  onStatusUpdated={handleStatusUpdated}
                />
              ) : null}

              <IncidentCommentsSection
                key={currentIncident.id}
                incident={currentIncident}
                currentUser={backendUser}
              />
            </div>
          ) : null}
        </section>
      </main>

      <EditIncidentModal
        isOpen={isEditModalOpen}
        incident={currentIncident}
        onClose={handleCloseEditModal}
        onUpdated={handleIncidentUpdated}
      />
    </div>
  );
}
