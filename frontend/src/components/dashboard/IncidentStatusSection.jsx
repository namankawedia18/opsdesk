import { useState } from 'react';
import { updateIncidentStatus } from '../../services/incidentService.js';
import {
  getAllowedNextStatuses,
  getStatusMeta,
  requiresStatusConfirmation,
} from '../../utils/incidentFormatters.js';
import { AlertBanner } from '../ui/AlertBanner.jsx';
import { Button } from '../ui/Button.jsx';
import { IncidentStatusBadge } from './IncidentStatusBadge.jsx';

export function IncidentStatusSection({ incident, onStatusUpdated }) {
  const [selectedStatus, setSelectedStatus] = useState('');
  const [isConfirming, setIsConfirming] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const allowedStatuses = getAllowedNextStatuses(incident.status);
  const currentMeta = getStatusMeta(incident.status);
  const targetMeta = selectedStatus ? getStatusMeta(selectedStatus) : null;
  const isClosing = selectedStatus === 'CLOSED';

  async function submitStatusUpdate() {
    if (
      isUpdating ||
      !selectedStatus ||
      !allowedStatuses.includes(selectedStatus)
    ) {
      return;
    }

    setIsUpdating(true);
    setErrorMessage('');

    try {
      const updated = await updateIncidentStatus(incident.id, selectedStatus);
      setSelectedStatus('');
      setIsConfirming(false);
      onStatusUpdated(updated);
    } catch (error) {
      setErrorMessage(
        error?.message ||
          'Unable to update incident status. Please try again.',
      );
    } finally {
      setIsUpdating(false);
    }
  }

  function handleUpdateClick() {
    if (
      isUpdating ||
      !selectedStatus ||
      !allowedStatuses.includes(selectedStatus)
    ) {
      return;
    }

    setErrorMessage('');

    if (requiresStatusConfirmation(incident.status, selectedStatus)) {
      setIsConfirming(true);
      return;
    }

    submitStatusUpdate();
  }

  return (
    <div className="dash-details-section">
      <h2 className="dash-details-section-label">Status Management</h2>

      <div className="dash-status-card">
        <div className="dash-status-row">
          <div className="dash-status-current">
            <span className="dash-status-field-label">Current Status</span>
            <div>
              <IncidentStatusBadge value={incident.status} />
            </div>
          </div>

          <div className="dash-status-controls">
            <div className="dash-status-select-group">
              <label
                className="dash-status-field-label"
                htmlFor="incident-next-status"
              >
                Transition Status
              </label>
              <select
                id="incident-next-status"
                className="dash-control"
                value={selectedStatus}
                onChange={(event) => {
                  setSelectedStatus(event.target.value);
                  setIsConfirming(false);
                  setErrorMessage('');
                }}
                disabled={isUpdating || allowedStatuses.length === 0}
              >
                <option value="">
                  {allowedStatuses.length > 0
                    ? `Select next status from ${currentMeta.label}...`
                    : 'No transitions available'}
                </option>
                {allowedStatuses.map((statusOption) => (
                  <option key={statusOption} value={statusOption}>
                    {getStatusMeta(statusOption).label} ({statusOption})
                  </option>
                ))}
              </select>
            </div>

            <Button
              type="button"
              variant="primary"
              disabled={
                isUpdating ||
                isConfirming ||
                !selectedStatus ||
                !allowedStatuses.includes(selectedStatus)
              }
              onClick={handleUpdateClick}
            >
              {isUpdating ? 'Updating...' : 'Update Status'}
            </Button>
          </div>
        </div>

        {isConfirming && targetMeta ? (
          <div className="dash-status-confirm" role="alertdialog" aria-label="Confirm status change">
            <p className="dash-status-confirm-text">
              {isClosing
                ? `Closing Incident #${incident.id} marks it as complete. Are you sure you want to move it to Closed?`
                : `Reopening closed Incident #${incident.id} will return it to ${targetMeta.label}. Are you sure you want to continue?`}
            </p>
            <div className="dash-status-confirm-actions">
              <Button
                type="button"
                variant="secondary"
                disabled={isUpdating}
                onClick={() => setIsConfirming(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="primary"
                disabled={isUpdating}
                onClick={submitStatusUpdate}
              >
                {isUpdating ? 'Updating...' : 'Confirm'}
              </Button>
            </div>
          </div>
        ) : null}

        {errorMessage ? (
          <div className="dash-status-error">
            <AlertBanner variant="error">{errorMessage}</AlertBanner>
          </div>
        ) : null}
      </div>
    </div>
  );
}
