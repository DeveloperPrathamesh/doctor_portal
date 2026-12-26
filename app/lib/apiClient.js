const API_BASE = '/api/v1';

const NON_REFRESHABLE_PATHS = new Set([
  '/auth/login',
  '/auth/register/patient',
  '/auth/register/doctor',
  '/auth/otp/send',
  '/auth/otp/verify',
  '/auth/refresh',
  '/auth/logout',
]);

let refreshPromise = null;
let authFailureHandler = null;

export function setAuthFailureHandler(handler) {
  authFailureHandler = typeof handler === 'function' ? handler : null;
}

export class ApiClientError extends Error {
  constructor(status, code, message, details = []) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

const stripQuery = (path) => path.split('?')[0];

const parseJsonSafe = async (response) => {
  try {
    return await response.json();
  } catch {
    return null;
  }
};

const toApiError = (response, payload) => {
  const err = payload?.error || {};
  return new ApiClientError(
    response.status,
    err.code || 'REQUEST_FAILED',
    err.message || payload?.message || 'Something went wrong. Please try again.',
    Array.isArray(err.details) ? err.details : []
  );
};

async function refreshSessionOnce() {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    const response = await fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
    });

    const payload = await parseJsonSafe(response);

    if (!response.ok) {
      if (authFailureHandler) {
        authFailureHandler();
      }
      throw toApiError(response, payload);
    }

    return payload;
  })().finally(() => {
    refreshPromise = null;
  });

  return refreshPromise;
}

export async function apiRequest(path, options = {}) {
  const { method = 'GET', body, headers = {}, _retried = false } = options;

  const response = await fetch(`${API_BASE}${path}`, {
    method,
    credentials: 'include',
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const payload = await parseJsonSafe(response);

  if (!response.ok) {
    const errorCode = payload?.error?.code;
    const isNonRefreshable = NON_REFRESHABLE_PATHS.has(stripQuery(path));

    if (
      response.status === 401 &&
      errorCode === 'ACCESS_TOKEN_EXPIRED' &&
      !_retried &&
      !isNonRefreshable
    ) {
      await refreshSessionOnce();
      return apiRequest(path, { method, body, headers, _retried: true });
    }

    throw toApiError(response, payload);
  }

  return payload;
}
