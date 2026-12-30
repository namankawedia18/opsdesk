import { updateIncident } from '../../services/incidentService.js';
import { IncidentFormModal } from './IncidentFormModal.jsx';

export function EditIncidentModal({ isOpen, incident, onClose, onUpdated }) {
  if (!isOpen || !incident) {
    return null;
  }

  return (
    <IncidentFormModal
      key={`${incident.id}-${incident.updated_at}`}
      mode="edit"
      initialIncident={incident}
      onClose={onClose}
      onSubmitIncident={(payload) => updateIncident(incident.id, payload)}
      onSuccess={onUpdated}
    />
  );
}
