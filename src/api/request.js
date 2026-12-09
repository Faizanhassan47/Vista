import { API_BASE_URL } from '../config';
import { apiFetch } from './client';

export function buildUrl(path, query) {
  const base = `${API_BASE_URL}${path}`;
  if (!query || typeof query !== 'object') return base;
  const params = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    if (value !== null && value !== undefined && value !== '') params.set(key, value);
  });
  const encoded = params.toString();
  return encoded ? `${base}?${encoded}` : base;
}

export async function apiRequest(path, options = {}) {
  const { query, ...fetchOptions } = options;
  const response = await apiFetch(buildUrl(path, query), fetchOptions);
  if (response.status === 204) {
    if (!response.ok) throw new Error(`Request failed (${response.status})`);
    return null;
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const detail = data?.detail;
    throw new Error(typeof detail === 'string' ? detail : detail?.message || `Request failed (${response.status})`);
  }
  return data;
}

export async function apiRequestRaw(path, options = {}) {
  const { query, ...fetchOptions } = options;
  return apiFetch(buildUrl(path, query), fetchOptions);
}
