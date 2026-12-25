/**
 * Shared API client for CodeArena Node.js + MongoDB REST endpoints.
 * Automatically attaches the Bearer JWT token from `core/auth.js` when signed in.
 */

import { getToken } from './auth.js';

export function getApiOrigin() {
  const { protocol, hostname, port } = window.location;
  if (port === '4173' || port === '4174' || port === '5500' || protocol === 'file:') {
    return `http://${hostname || '127.0.0.1'}:5000`;
  }
  return '';
}

export async function apiFetch(path, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${getApiOrigin()}${path}`, {
    ...options,
    headers
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || `Request failed (${res.status})`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}
