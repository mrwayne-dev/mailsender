/**
 * api.js — fetch wrapper for the JSON API under /api.
 * On 401 it redirects to /login. Throws ApiError on failure.
 */

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function request(path, { method = 'GET', body, headers = {} } = {}) {
  const opts = { method, headers: { ...headers }, credentials: 'same-origin' };

  if (body instanceof FormData) {
    opts.body = body;
  } else if (body !== undefined) {
    opts.headers['Content-Type'] = 'application/json';
    opts.body = JSON.stringify(body);
  }

  let res;
  try {
    res = await fetch(`/api${path}`, opts);
  } catch {
    throw new ApiError('Network error. Check your connection.', 0);
  }

  let payload = null;
  try { payload = await res.json(); } catch { /* non-JSON */ }

  if (res.status === 401 && !path.startsWith('/auth/')) {
    window.dispatchEvent(new CustomEvent('auth:expired'));
    throw new ApiError('Session expired.', 401);
  }

  if (!res.ok || (payload && payload.success === false)) {
    const msg = payload?.message || `Request failed (${res.status}).`;
    throw new ApiError(msg, res.status);
  }

  return payload ? payload.data : null;
}

export const api = {
  get:  (p)        => request(p),
  post: (p, body)  => request(p, { method: 'POST', body }),
  put:  (p, body)  => request(p, { method: 'PUT', body }),
  del:  (p)        => request(p, { method: 'DELETE' }),
  upload: (p, formData) => request(p, { method: 'POST', body: formData }),
};
