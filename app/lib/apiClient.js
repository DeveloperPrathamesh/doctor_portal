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

const extractFilename = (disposition, fallback = 'document') => {
  if (!disposition) return fallback;
  const match = disposition.match(/filename\*?=(?:UTF-8''|")?([^";]+)/i);
  if (!match?.[1]) return fallback;
  try {
    return decodeURIComponent(match[1].replace(/"/g, '').trim());
  } catch {
    return match[1].replace(/"/g, '').trim();
  }
};

export async function apiUpload(path, formData, options = {}) {
  const { onProgress, _retried = false } = options;

  const result = await new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${API_BASE}${path}`, true);
    xhr.withCredentials = true;

    if (typeof onProgress === 'function' && xhr.upload) {
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable && event.total > 0) {
          const pct = Math.min(100, Math.round((event.loaded / event.total) * 100));
          onProgress(pct);
        }
      };
    }

    xhr.onload = () => {
      let payload = null;
      try {
        payload = JSON.parse(xhr.responseText);
      } catch {
        payload = null;
      }
      resolve({ status: xhr.status, payload });
    };

    xhr.onerror = () => {
      reject(
        new ApiClientError(0, 'NETWORK_ERROR', 'Network error while uploading file.')
      );
    };

    xhr.send(formData);
  });

  if (result.status < 200 || result.status >= 300) {
    const errorCode = result.payload?.error?.code;
    const isNonRefreshable = NON_REFRESHABLE_PATHS.has(stripQuery(path));

    if (
      result.status === 401 &&
      errorCode === 'ACCESS_TOKEN_EXPIRED' &&
      !_retried &&
      !isNonRefreshable
    ) {
      await refreshSessionOnce();
      return apiUpload(path, formData, { onProgress, _retried: true });
    }

    const err = result.payload?.error || {};
    throw new ApiClientError(
      result.status,
      err.code || 'UPLOAD_FAILED',
      err.message || result.payload?.message || 'Unable to upload file.',
      Array.isArray(err.details) ? err.details : []
    );
  }

  return result.payload;
}

export async function apiDownload(path, options = {}) {
  const { _retried = false } = options;

  const response = await fetch(`${API_BASE}${path}`, {
    method: 'GET',
    credentials: 'include',
  });

  if (!response.ok) {
    const payload = await parseJsonSafe(response);
    const errorCode = payload?.error?.code;
    const isNonRefreshable = NON_REFRESHABLE_PATHS.has(stripQuery(path));

    if (
      response.status === 401 &&
      errorCode === 'ACCESS_TOKEN_EXPIRED' &&
      !_retried &&
      !isNonRefreshable
    ) {
      await refreshSessionOnce();
      return apiDownload(path, { _retried: true });
    }

    throw toApiError(response, payload);
  }

  const blob = await response.blob();
  const contentType = response.headers.get('content-type') || 'application/octet-stream';
  const filename = extractFilename(response.headers.get('content-disposition'));

  return { blob, contentType, filename };
}
