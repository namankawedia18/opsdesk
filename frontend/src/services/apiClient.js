import { auth } from './firebase.js';

let unauthorizedHandler = null;
let inFlightTokenRefresh = null;
let inFlightUnauthorized = null;

export class ApiError extends Error {
  constructor(message, { status = 0, code = 'API_ERROR', detail = null, data = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.detail = detail;
    this.data = data;
  }
}

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = typeof handler === 'function' ? handler : null;
  return () => {
    if (unauthorizedHandler === handler) {
      unauthorizedHandler = null;
    }
  };
}

export function getApiBaseUrl() {
  const raw = import.meta.env.VITE_API_BASE_URL;
  const trimmed = typeof raw === 'string' ? raw.trim().replace(/\/+$/, '') : '';

  if (!trimmed) {
    throw new ApiError(
      'Backend API URL is not configured. Set VITE_API_BASE_URL in frontend/.env.',
      { status: 0, code: 'API_CONFIG_MISSING' },
    );
  }

  return trimmed;
}

function buildUrl(path, params) {
  const baseUrl = getApiBaseUrl();
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${baseUrl}${normalizedPath}`;

  if (!params || typeof params !== 'object') {
    return url;
  }

  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      searchParams.append(key, String(value));
    }
  }

  const query = searchParams.toString();
  return query ? `${url}?${query}` : url;
}

function extractErrorMessage(payload, status) {
  if (typeof payload?.detail === 'string' && payload.detail.trim()) {
    return payload.detail;
  }

  if (Array.isArray(payload?.detail) && payload.detail.length > 0) {
    const first = payload.detail[0];
    if (typeof first?.msg === 'string') {
      return first.msg;
    }
  }

  if (typeof payload?.message === 'string' && payload.message.trim()) {
    return payload.message;
  }

  if (status === 401) {
    return 'Your session has expired or is no longer valid. Please sign in again.';
  }
  if (status === 403) {
    return 'You do not have permission to perform this action.';
  }
  if (status === 404) {
    return 'The requested resource was not found.';
  }
  if (status >= 500) {
    return 'The OpsDesk server encountered an unexpected error. Please try again.';
  }

  return 'Unable to complete the API request. Please try again.';
}

async function parseResponseBody(response) {
  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      return await response.json();
    } catch {
      return null;
    }
  }

  const text = await response.text();
  return text || null;
}

async function notifyUnauthorized(details) {
  if (!unauthorizedHandler) {
    return;
  }
  if (!inFlightUnauthorized) {
    inFlightUnauthorized = Promise.resolve(unauthorizedHandler(details)).finally(
      () => {
        inFlightUnauthorized = null;
      },
    );
  }
  await inFlightUnauthorized;
}

async function getBearerToken({ forceRefresh = false } = {}) {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new ApiError('Authentication is required to access OpsDesk.', {
      status: 401,
      code: 'AUTH_REQUIRED',
    });
  }

  try {
    if (!forceRefresh) {
      return await currentUser.getIdToken(false);
    }

    if (!inFlightTokenRefresh) {
      inFlightTokenRefresh = currentUser.getIdToken(true).finally(() => {
        inFlightTokenRefresh = null;
      });
    }
    return await inFlightTokenRefresh;
  } catch (error) {
    const code = error?.code || 'TOKEN_REFRESH_FAILED';
    const message =
      'Your authentication session has expired. Please sign in again.';

    await notifyUnauthorized({ status: 401, code, message });

    throw new ApiError(message, { status: 401, code });
  }
}

async function executeFetch(url, { method, body, headers, signal, token }) {
  const requestHeaders = new Headers(headers || {});

  if (token) {
    requestHeaders.set('Authorization', `Bearer ${token}`);
  }

  const hasJsonBody =
    body !== undefined &&
    body !== null &&
    !(body instanceof FormData) &&
    !(body instanceof Blob);

  if (hasJsonBody && !requestHeaders.has('Content-Type')) {
    requestHeaders.set('Content-Type', 'application/json');
  }

  let response;
  try {
    response = await fetch(url, {
      method,
      headers: requestHeaders,
      body: hasJsonBody ? JSON.stringify(body) : body,
      signal,
    });
  } catch (error) {
    if (error?.name === 'AbortError') {
      throw new ApiError('Request was cancelled.', {
        status: 0,
        code: 'REQUEST_ABORTED',
      });
    }

    throw new ApiError(
      'Unable to reach the OpsDesk server. Check your network connection and backend URL.',
      { status: 0, code: 'NETWORK_ERROR' },
    );
  }

  const payload = await parseResponseBody(response);
  return { response, payload };
}

export async function apiRequest(
  path,
  {
    method = 'GET',
    params,
    body,
    headers,
    signal,
    requiresAuth = true,
  } = {},
) {
  const url = buildUrl(path, params);
  const token = requiresAuth ? await getBearerToken({ forceRefresh: false }) : null;

  let { response, payload } = await executeFetch(url, {
    method,
    body,
    headers,
    signal,
    token,
  });

  // Attempt one silent Firebase token refresh on 401 before treating session as expired.
  if (response.status === 401 && requiresAuth) {
    const refreshedToken = await getBearerToken({ forceRefresh: true });
    ({ response, payload } = await executeFetch(url, {
      method,
      body,
      headers,
      signal,
      token: refreshedToken,
    }));
  }

  if (!response.ok) {
    const message = extractErrorMessage(payload, response.status);
    const code =
      response.status === 401
        ? 'SESSION_EXPIRED'
        : response.status === 403
          ? 'FORBIDDEN'
          : 'HTTP_ERROR';

    if (response.status === 401 && requiresAuth) {
      await notifyUnauthorized({ status: 401, code, message });
    }

    throw new ApiError(message, {
      status: response.status,
      code,
      detail: payload?.detail ?? null,
      data: payload,
    });
  }

  return payload;
}

export const apiClient = {
  request: apiRequest,
  get: (path, options = {}) => apiRequest(path, { ...options, method: 'GET' }),
  post: (path, body, options = {}) =>
    apiRequest(path, { ...options, method: 'POST', body }),
  put: (path, body, options = {}) =>
    apiRequest(path, { ...options, method: 'PUT', body }),
  patch: (path, body, options = {}) =>
    apiRequest(path, { ...options, method: 'PATCH', body }),
  delete: (path, options = {}) =>
    apiRequest(path, { ...options, method: 'DELETE' }),
};
