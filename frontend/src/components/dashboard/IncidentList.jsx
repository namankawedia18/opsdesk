import { memo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  formatAssignedAgent,
  formatIncidentDate,
} from '../../utils/incidentFormatters.js';
import {
  IncidentPriorityBadge,
  IncidentStatusBadge,
} from './IncidentStatusBadge.jsx';

export const IncidentList = memo(function IncidentList({
  incidents,
  isRefreshing = false,
}) {
  const navigate = useNavigate();

  function handleContainerClick(event, incidentId) {
    if (event.target.closest('a, button')) {
      return;
    }
    navigate(`/incidents/${incidentId}`);
  }

  return (
    <div className={isRefreshing ? 'dash-list-refreshing' : undefined}>
      <div className="dash-table-wrap">
        <table className="dash-table">
          <thead>
            <tr>
              <th scope="col">ID</th>
              <th scope="col">Incident</th>
              <th scope="col">Status</th>
              <th scope="col">Priority</th>
              <th scope="col">Assigned Agent</th>
              <th scope="col">Created</th>
            </tr>
          </thead>
          <tbody>
            {incidents.map((incident) => (
              <tr
                key={incident.id}
                className="dash-row-clickable"
                onClick={(event) => handleContainerClick(event, incident.id)}
              >
                <td className="dash-cell-id">#{incident.id}</td>
                <td className="dash-cell-summary">
                  <div className="dash-incident-title">
                    <Link
                      to={`/incidents/${incident.id}`}
                      className="dash-incident-link"
                    >
                      {incident.title}
                    </Link>
                  </div>
                  <p className="dash-incident-desc">{incident.description}</p>
                </td>
                <td>
                  <IncidentStatusBadge value={incident.status} />
                </td>
                <td>
                  <IncidentPriorityBadge value={incident.priority} />
                </td>
                <td
                  className={
                    incident.assigned_to == null
                      ? 'dash-cell-muted'
                      : 'dash-cell-agent'
                  }
                >
                  {formatAssignedAgent(incident.assigned_to)}
                </td>
                <td className="dash-cell-date">
                  {formatIncidentDate(incident.created_at)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="dash-mobile-list">
        {incidents.map((incident) => (
          <article
            key={incident.id}
            className="dash-mobile-card dash-mobile-card-clickable"
            onClick={(event) => handleContainerClick(event, incident.id)}
          >
            <div className="dash-mobile-card-top">
              <span className="dash-cell-id">#{incident.id}</span>
              <div className="dash-mobile-badges">
                <IncidentPriorityBadge value={incident.priority} />
                <IncidentStatusBadge value={incident.status} />
              </div>
            </div>

            <h3 className="dash-incident-title">
              <Link
                to={`/incidents/${incident.id}`}
                className="dash-incident-link"
              >
                {incident.title}
              </Link>
            </h3>
            <p className="dash-incident-desc">{incident.description}</p>

            <dl className="dash-mobile-meta">
              <div>
                <dt>Assigned Agent</dt>
                <dd>{formatAssignedAgent(incident.assigned_to)}</dd>
              </div>
              <div>
                <dt>Created</dt>
                <dd>{formatIncidentDate(incident.created_at)}</dd>
              </div>
            </dl>
          </article>
        ))}
      </div>
    </div>
  );
});
