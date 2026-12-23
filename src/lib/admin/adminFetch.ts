import { ADMIN_CSRF_HEADER, getAdminCsrfToken } from './csrf';

/**
 * Unified authenticated fetch helper for all Admin (/zk-94m7-v3qx) pages.
 * Uses the HttpOnly Google OAuth session cookie (`credentials: 'include'`)
 * and automatically attaches `X-CSRF-Token` on mutating requests.
 */
export async function adminFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const method = (init.method || 'GET').toUpperCase();
  const headers = new Headers(init.headers || {});

  if (method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS') {
    const csrf = getAdminCsrfToken();
    if (csrf && !headers.has(ADMIN_CSRF_HEADER)) {
      headers.set(ADMIN_CSRF_HEADER, csrf);
    }
  }

  return fetch(input, {
    ...init,
    credentials: 'include',
    headers,
  });
}
