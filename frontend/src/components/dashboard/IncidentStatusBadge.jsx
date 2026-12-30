import {
  getPriorityMeta,
  getStatusMeta,
} from '../../utils/incidentFormatters.js';

export function IncidentStatusBadge({ value }) {
  const meta = getStatusMeta(value);
  return (
    <span className={`dash-badge dash-status-${meta.tone}`}>{meta.label}</span>
  );
}

export function IncidentPriorityBadge({ value }) {
  const meta = getPriorityMeta(value);
  return (
    <span className={`dash-badge dash-priority-${meta.tone}`}>
      {meta.label}
    </span>
  );
}
