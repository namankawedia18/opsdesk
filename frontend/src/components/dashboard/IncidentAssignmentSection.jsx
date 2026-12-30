import { useEffect, useState } from 'react';
import { assignIncident } from '../../services/incidentService.js';
import { getUserById, listUsers } from '../../services/userService.js';
import { AlertBanner } from '../ui/AlertBanner.jsx';
import { Button } from '../ui/Button.jsx';

export function IncidentAssignmentSection({ incident, onAssigned }) {
  const [agents, setAgents] = useState([]);
  const [agentsLoading, setAgentsLoading] = useState(true);
  const [agentsError, setAgentsError] = useState('');
  const [agentsRetryTick, setAgentsRetryTick] = useState(0);

  const [fallbackAssignedUser, setFallbackAssignedUser] = useState(null);
  const [selectedAgentId, setSelectedAgentId] = useState(
    incident.assigned_to != null ? String(incident.assigned_to) : '',
  );
  const [isAssigning, setIsAssigning] = useState(false);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    async function fetchActiveAgents() {
      setAgentsLoading(true);
      setAgentsError('');

      try {
        const users = await listUsers(
          { role: 'IT_AGENT', is_active: true },
          { signal: controller.signal },
        );

        if (!cancelled) {
          const activeAgents = Array.isArray(users)
            ? users.filter(
                (entry) => entry.role === 'IT_AGENT' && entry.is_active,
              )
            : [];
          setAgents(activeAgents);
        }
      } catch (error) {
        if (!cancelled && error?.code !== 'REQUEST_ABORTED') {
          setAgentsError(
            error?.message || 'Unable to load available IT agents.',
          );
        }
      } finally {
        if (!cancelled) {
          setAgentsLoading(false);
        }
      }
    }

    fetchActiveAgents();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [agentsRetryTick]);

  // If the currently assigned agent is not in the active IT_AGENT list (e.g. inactive),
  // look up their profile via GET /users/{user_id} so their details still display accurately.
  useEffect(() => {
    if (incident.assigned_to == null || agentsLoading) {
      return undefined;
    }

    const matchedInActiveList = agents.some(
      (agent) => agent.id === incident.assigned_to,
    );
    if (matchedInActiveList) {
      return undefined;
    }

    const controller = new AbortController();
    let cancelled = false;

    async function fetchAssignedUser() {
      try {
        const userRecord = await getUserById(incident.assigned_to, {
          signal: controller.signal,
        });
        if (!cancelled) {
          setFallbackAssignedUser(userRecord);
        }
      } catch {
        // Keep numeric Agent #id fallback if lookup fails.
      }
    }

    fetchAssignedUser();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [incident.assigned_to, agents, agentsLoading]);

  const currentAssignedAgent =
    incident.assigned_to == null
      ? null
      : (agents.find((agent) => agent.id === incident.assigned_to) ??
        (fallbackAssignedUser?.id === incident.assigned_to
          ? fallbackAssignedUser
          : null));

  const parsedSelection = selectedAgentId ? Number(selectedAgentId) : null;
  const isUnchangedSelection =
    parsedSelection === null || parsedSelection === incident.assigned_to;

  async function handleAssign() {
    if (isAssigning || isUnchangedSelection) {
      return;
    }

    setIsAssigning(true);
    setSubmitError('');

    try {
      const updated = await assignIncident(incident.id, parsedSelection);
      const assignedAgent =
        agents.find((agent) => agent.id === parsedSelection) ?? null;
      onAssigned(updated, assignedAgent);
    } catch (error) {
      setSubmitError(
        error?.message || 'Unable to assign incident. Please try again.',
      );
    } finally {
      setIsAssigning(false);
    }
  }

  return (
    <div className="dash-details-section">
      <h2 className="dash-details-section-label">Assignment</h2>

      <div className="dash-status-card">
        {agentsLoading ? (
          <div className="dash-assign-loading" role="status" aria-live="polite">
            <div className="dash-spinner dash-spinner-sm" aria-hidden="true" />
            <span>Loading available IT agents...</span>
          </div>
        ) : agentsError ? (
          <div>
            <AlertBanner variant="error">{agentsError}</AlertBanner>
            <div className="dash-error-actions">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setAgentsRetryTick((prev) => prev + 1)}
              >
                Retry
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className="dash-status-row">
              <div className="dash-status-current">
                <span className="dash-status-field-label">
                  Currently Assigned IT Agent
                </span>
                {incident.assigned_to == null ? (
                  <span className="dash-assign-unassigned">Unassigned</span>
                ) : currentAssignedAgent ? (
                  <div className="dash-assign-agent-info">
                    <span className="dash-assign-agent-name">
                      {currentAssignedAgent.full_name}
                      {!currentAssignedAgent.is_active ? ' (Inactive)' : ''}
                    </span>
                    <span className="dash-assign-agent-meta">
                      {currentAssignedAgent.email} · Agent #
                      {currentAssignedAgent.id}
                    </span>
                  </div>
                ) : (
                  <span className="dash-assign-agent-name">
                    Agent #{incident.assigned_to}
                  </span>
                )}
              </div>

              {agents.length === 0 ? (
                <p className="dash-assign-empty">
                  No active IT agents are available for assignment.
                </p>
              ) : (
                <div className="dash-status-controls">
                  <div className="dash-status-select-group">
                    <label
                      className="dash-status-field-label"
                      htmlFor="incident-assign-agent"
                    >
                      {incident.assigned_to == null
                        ? 'Assign IT Agent'
                        : 'Reassign IT Agent'}
                    </label>
                    <select
                      id="incident-assign-agent"
                      className="dash-control"
                      value={selectedAgentId}
                      onChange={(event) => {
                        setSelectedAgentId(event.target.value);
                        setSubmitError('');
                      }}
                      disabled={isAssigning}
                    >
                      <option value="">Select an active IT agent...</option>
                      {agents.map((agent) => (
                        <option key={agent.id} value={String(agent.id)}>
                          {agent.full_name} ({agent.email})
                        </option>
                      ))}
                    </select>
                  </div>

                  <Button
                    type="button"
                    variant="primary"
                    disabled={isAssigning || isUnchangedSelection}
                    onClick={handleAssign}
                  >
                    {isAssigning
                      ? 'Assigning...'
                      : incident.assigned_to == null
                        ? 'Assign Agent'
                        : 'Reassign Agent'}
                  </Button>
                </div>
              )}
            </div>

            {submitError ? (
              <div className="dash-status-error">
                <AlertBanner variant="error">{submitError}</AlertBanner>
              </div>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}
