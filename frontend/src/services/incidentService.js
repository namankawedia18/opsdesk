import { invalidateDashboardCache } from '../utils/dashboardCache.js';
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

export async function createIncident(payload, options) {
  const result = await apiClient.post('/incidents/', payload, options);
  invalidateDashboardCache();
  return result;
}

export async function updateIncident(incidentId, payload, options) {
  const result = await apiClient.put(
    `/incidents/${incidentId}`,
    payload,
    options,
  );
  invalidateDashboardCache();
  return result;
}

export async function patchIncident(incidentId, payload, options) {
  const result = await apiClient.patch(
    `/incidents/${incidentId}`,
    payload,
    options,
  );
  invalidateDashboardCache();
  return result;
}

export async function deleteIncident(incidentId, options) {
  const result = await apiClient.delete(`/incidents/${incidentId}`, options);
  invalidateDashboardCache();
  return result;
}

export async function updateIncidentStatus(incidentId, status, options) {
  const result = await apiClient.patch(
    `/incidents/${incidentId}/status`,
    { status },
    options,
  );
  invalidateDashboardCache();
  return result;
}

export async function assignIncident(incidentId, assignedTo, options) {
  const result = await apiClient.patch(
    `/incidents/${incidentId}/assign`,
    { assigned_to: assignedTo },
    options,
  );
  invalidateDashboardCache();
  return result;
}

export function getIncidentComments(incidentId, options) {
  return apiClient.get(`/incidents/${incidentId}/comments`, options);
}

export function addIncidentComment(incidentId, content, options) {
  return apiClient.post(`/incidents/${incidentId}/comments`, { content }, options);
}
