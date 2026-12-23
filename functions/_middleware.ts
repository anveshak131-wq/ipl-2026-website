import {
  ADMIN_BASE_PATH,
  ADMIN_CSRF_HEADER,
  sanitizeReturnTo,
  shouldBypassAdminAuthForLocalDev,
  verifyAdminCsrfToken,
  verifyAdminSession,
  verifyAdminTokenOrSession,
} from './_adminAuth.js';
import {
  getDefaultLandingPath,
  hasApiMutationPermission,
  hasPagePermission,
} from './_adminPermissions.js';

/**
 * Cloudflare Pages Middleware
 *
 * Protects unified admin surfaces under the secret path (`/zk-94m7-v3qx`)
 * with D1-backed Google OAuth admin sessions, RBAC, and CSRF protection.
 */

// Legacy/predictable URLs to immediately reject with 404
const LEGACY_SCAN_PROBES = [
  '/ops',
  '/ipl-admin-2026',
  '/wpl-admin-2026',
  '/admin',
  '/admin-2026',
] as const;

const PUBLIC_ADMIN_API_GET_PATHS = [
  '/api/admin/google/login',
  '/api/admin/google/callback',
  '/api/admin/logout',
] as const;

const ADMIN_WRITE_METHODS = new Set(['POST', 'PUT', 'DELETE']);

// Admin API paths that mutate tournament data and require admin authentication
const ADMIN_MUTATION_PATH_PREFIXES = [
  '/api/matches',
  '/api/players',
  '/api/teams',
  '/api/scorecards',
  '/api/wpl-live-score/save',
  '/api/ipl-live-score/save',
  '/api/probable-11',
  '/api/restore-players',
  '/api/seed',
  '/api/seed-wpl',
  '/api/content',
  '/api/moderation',
  '/api/incidents',
  '/api/scorecard-sync',
  '/api/key-players',
  '/api/coaches',
  '/api/achievements',
  '/api/settings',
  '/api/live-commentary',
] as const;

function isLegacyProbe(pathname: string): boolean {
  return LEGACY_SCAN_PROBES.some((probe) => pathname === probe || pathname.startsWith(`${probe}/`));
}

function isAdminMutationPath(pathname: string): boolean {
  return ADMIN_MUTATION_PATH_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

function isProtectedPath(pathname: string): boolean {
  return (
    pathname === ADMIN_BASE_PATH ||
    pathname.startsWith(`${ADMIN_BASE_PATH}/`) ||
    pathname === '/api/admin' ||
    pathname.startsWith('/api/admin/')
  );
}

function isApiRequest(url: URL): boolean {
  return url.pathname === '/api' || url.pathname.startsWith('/api/');
}

function isPublicAdminApiPath(pathname: string, method: string): boolean {
  if (method === 'GET' && PUBLIC_ADMIN_API_GET_PATHS.includes(pathname as any)) return true;
  if (method === 'POST' && pathname === '/api/admin/logout') return true;
  return false;
}

function wantsHtml(request: Request): boolean {
  const accept = request.headers.get('accept') || '';
  return accept.includes('text/html') || accept.includes('*/*');
}

function notFoundResponse(): Response {
  return new Response('Not Found', {
    status: 404,
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

function unauthorizedJson(message: string): Response {
  return new Response(JSON.stringify({ error: message }), {
    status: 401,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

function forbiddenJson(message: string): Response {
  return new Response(JSON.stringify({ error: message }), {
    status: 403,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

function isAdminWriteRequest(request: Request): boolean {
  return ADMIN_WRITE_METHODS.has(request.method.toUpperCase());
}

function redirectToGoogleLogin(url: URL): Response {
  const loginUrl = new URL('/api/admin/google/login', url.origin);
  loginUrl.searchParams.set('return_to', sanitizeReturnTo(`${url.pathname}${url.search}${url.hash}`));
  return Response.redirect(loginUrl.toString(), 302);
}

function requestWithAdminHeaders(request: Request, session: any): Request {
  const headers = new Headers(request.headers);
  headers.set('Authorization', `Bearer ${session.token || session.sessionId || ''}`);
  headers.set('X-Admin-Email', session.email || '');
  headers.set('X-Admin-Role', session.role || 'match_ops');
  headers.set('X-Admin-Auth-Provider', 'google');
  return new Request(request, { headers });
}

export const onRequest = async (context: any) => {
  const { env, request } = context;
  const url = new URL(request.url);
  const safeEnv = env || {};

  // 1. Immediately drop and 404 any scanner targeting old/predictable admin paths (/ops, /admin, etc.)
  if (isLegacyProbe(url.pathname)) {
    return notFoundResponse();
  }

  // 2. Intercept mutating API calls on tournament data
  const isMutatingGet =
    request.method === 'GET' &&
    (url.pathname === '/api/seed' ||
      url.pathname === '/api/seed-wpl' ||
      (url.pathname === '/api/restore-players' && url.searchParams.get('restoreAll') === 'true'));

  if (isApiRequest(url) && (isAdminWriteRequest(request) || isMutatingGet) && isAdminMutationPath(url.pathname)) {
    if (shouldBypassAdminAuthForLocalDev(safeEnv, url)) {
      return context.next();
    }

    const authResult = await verifyAdminTokenOrSession(request, safeEnv);
    if (!authResult.valid) {
      return unauthorizedJson(authResult.error || 'Admin authentication required for mutations');
    }

    if (authResult.provider === 'google_session') {
      const csrfValid = await verifyAdminCsrfToken(request, safeEnv, authResult.session);
      if (!csrfValid) {
        return forbiddenJson(`Missing or invalid ${ADMIN_CSRF_HEADER}`);
      }
    }

    if (!hasApiMutationPermission(authResult.role, authResult.permissions, url.pathname)) {
      return forbiddenJson('Your admin role does not have permission for this action');
    }

    return context.next(requestWithAdminHeaders(request, authResult.session || authResult));
  }

  // 3. Allow non-protected public paths
  if (!isProtectedPath(url.pathname)) {
    return context.next();
  }

  // 4. Allow public auth endpoints (/api/admin/google/*, /api/admin/logout)
  if (isPublicAdminApiPath(url.pathname, request.method)) {
    return context.next();
  }

  // 5. Local dev bypass
  if (shouldBypassAdminAuthForLocalDev(safeEnv, url)) {
    return context.next();
  }

  // 6. Verify D1-backed Google Admin Session
  const session = await verifyAdminSession(request, safeEnv);
  if (!session) {
    if (!isApiRequest(url) && wantsHtml(request)) {
      return redirectToGoogleLogin(url);
    }
    return unauthorizedJson('Google admin sign-in required');
  }

  // 7. Enforce CSRF token on /api/admin/* write operations
  if (isApiRequest(url) && isAdminWriteRequest(request) && !(await verifyAdminCsrfToken(request, safeEnv, session))) {
    return forbiddenJson(`Missing or invalid ${ADMIN_CSRF_HEADER}`);
  }

  // 8. Enforce RBAC boundaries
  if (isApiRequest(url)) {
    if (!hasApiMutationPermission(session.role, session.permissions, url.pathname)) {
      return forbiddenJson('Your admin role does not have permission for this endpoint');
    }
    return context.next(requestWithAdminHeaders(request, session));
  }

  if (!hasPagePermission(session.role, session.permissions, url.pathname)) {
    if (wantsHtml(request)) {
      const league = url.pathname.includes('/wpl/') ? 'wpl' : 'ipl';
      const fallbackUrl = new URL(getDefaultLandingPath(session.role, session.permissions, league), url.origin);
      return Response.redirect(fallbackUrl.toString(), 302);
    }
    return forbiddenJson('Your admin role does not have permission to view this page');
  }

  context.data = {
    ...(context.data || {}),
    adminSession: session,
  };

  return context.next();
};
