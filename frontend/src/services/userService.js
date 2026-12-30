import { apiClient } from './apiClient.js';

export function syncCurrentUserProfile(options) {
  return apiClient.post('/users/me', undefined, options);
}

export function listUsers(params, options = {}) {
  return apiClient.get('/users/', { ...options, params });
}

export function getUserById(userId, options) {
  return apiClient.get(`/users/${userId}`, options);
}

export function getUserByEmail(email, options) {
  return apiClient.get(`/users/by-email/${encodeURIComponent(email)}`, options);
}

export function updateUserRole(userId, role, options) {
  return apiClient.patch(`/users/${userId}/role`, { role }, options);
}

export function deactivateUser(userId, options) {
  return apiClient.patch(`/users/${userId}/deactivate`, undefined, options);
}

export function activateUser(userId, options) {
  return apiClient.patch(`/users/${userId}/activate`, undefined, options);
}
