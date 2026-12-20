const BASE_URL = import.meta.env.VITE_API_URL ?? '/api';

/** An API failure with the HTTP status and any per-field validation details. */
export class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

async function request(path, { method = 'GET', body, signal } = {}) {
  let res;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method,
      signal,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new ApiError('Cannot reach the server. Is the API running?', 0);
  }

  if (res.status === 204) return null;

  const payload = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiError(
      payload?.error?.message ?? `Request failed with status ${res.status}`,
      res.status,
      payload?.error?.details,
    );
  }
  return payload;
}

function toQueryString(params) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : '';
}

export const expensesApi = {
  list: (params, signal) => request(`/expenses${toQueryString(params)}`, { signal }),
  summary: (month, signal) => request(`/expenses/summary${toQueryString({ month })}`, { signal }),
  create: (expense) => request('/expenses', { method: 'POST', body: expense }),
  update: (id, expense) => request(`/expenses/${id}`, { method: 'PUT', body: expense }),
  remove: (id) => request(`/expenses/${id}`, { method: 'DELETE' }),
};
