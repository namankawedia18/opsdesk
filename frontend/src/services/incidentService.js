import { apiClient } from './apiClient.js';

export function listIncidents(params, options = {}) {
  return apiClient.get('/incidents/', { ...options, params });
}

export function getIncidentStats(options) {
  return apiClient.get('/incidents/stats', options);
}

export function getIncidentById(incidentId, options) {
  return apiClient.get(`/incidents/${incidentId}`, options);
}

export function createIncident(payload, options) {
  return apiClient.post('/incidents/', payload, options);
}

export function updateIncident(incidentId, payload, options) {
  return apiClient.put(`/incidents/${incidentId}`, payload, options);
}

export function patchIncident(incidentId, payload, options) {
  return apiClient.patch(`/incidents/${incidentId}`, payload, options);
}

export function deleteIncident(incidentId, options) {
  return apiClient.delete(`/incidents/${incidentId}`, options);
}

export function updateIncidentStatus(incidentId, status, options) {
  return apiClient.patch(`/incidents/${incidentId}/status`, { status }, options);
}

export function assignIncident(incidentId, assignedTo, options) {
  return apiClient.patch(
    `/incidents/${incidentId}/assign`,
    { assigned_to: assignedTo },
    options,
  );
}

export function getIncidentComments(incidentId, options) {
  return apiClient.get(`/incidents/${incidentId}/comments`, options);
}

export function addIncidentComment(incidentId, content, options) {
  return apiClient.post(`/incidents/${incidentId}/comments`, { content }, options);
}
