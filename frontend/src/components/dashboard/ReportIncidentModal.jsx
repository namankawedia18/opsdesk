import { createIncident } from '../../services/incidentService.js';
import { IncidentFormModal } from './IncidentFormModal.jsx';

export function ReportIncidentModal({ isOpen, onClose, onCreated }) {
  if (!isOpen) {
    return null;
  }

  return (
    <IncidentFormModal
      mode="create"
      onClose={onClose}
      onSubmitIncident={(payload) => createIncident(payload)}
      onSuccess={onCreated}
    />
  );
}
