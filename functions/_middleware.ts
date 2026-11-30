import {
  ADMIN_CSRF_HEADER,
  ADMIN_SESSION_COOKIE,
  getEnvString,
  getCookieValue,
  isLegacyAdminLoginAllowed,
  isLegacyAdminSetupAllowed,
  isLocalHost,
  sanitizeReturnTo,
  shouldBypassAdminAuthForLocalDev,
  verifyAdminCsrfToken,
  verifyAdminSession,
  verifyAdminTokenOrSession,
} from './_adminAuth.js';

/**
 * Cloudflare Pages Middleware
 *
 * Protects unified admin surfaces under `/ops` with Google OAuth admin session.
 *
 * Required production environment variables:
 * - GOOGLE_CLIENT_ID
 * - GOOGLE_CLIENT_SECRET
 * - ADMIN_SESSION_SECRET
 * - ADMIN_ALLOWED_EMAILS=anveshkoganti54@gmail.com
 * - ADMIN_PLAYERS_ADMIN_EMAILS=anvesh.ak.131@gmail.com
 */

// Legacy/predictable URLs to immediately reject with 404
const LEGACY_SCAN_PROBES = [
  '/ipl-admin-2026',
  '/wpl-admin-2026',
  '/admin',
  '/admin-2026',
] as const;

// New protected route boundaries
const PROTECTED_PREFIXES = [
  '/ops',
  '/api/admin',
] as const;

const PUBLIC_ADMIN_API_GET_PATHS = [
  '/api/admin/google/login',
  '/api/admin/google/callback',
  '/api/admin/logout',
] as const;

const ADMIN_WRITE_METHODS = new Set(['POST', 'PUT', 'DELETE']);

// Updated players admin restrictions under /ops
const PLAYERS_ADMIN_ALLOWED_PAGE_PATHS = new Set([
  '/ops/ipl/players',
  '/ops/ipl/batting-stats',
  '/ops/ipl/bowling-stats',
]);

const PLAYERS_ADMIN_ALLOWED_API_PATHS = new Set([
  '/api/admin/session',
  '/api/admin/logout',
]);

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
] as const;

function isLegacyProbe(pathname: string): boolean {
  return LEGACY_SCAN_PROBES.some((probe) => pathname === probe || pathname.startsWith(`${probe}/`));
}

function isAdminMutationPath(pathname: string): boolean {
  return ADMIN_MUTATION_PATH_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

function isPublicAdminApiPath(pathname: string, method: string): boolean {
  return method === 'GET' && PUBLIC_ADMIN_API_GET_PATHS.some((path) => pathname === path);
}

function isLegacyAdminApiPostPath(pathname: string, method: string): boolean {
  return method === 'POST' && (pathname === '/api/admin/login' || pathname === '/api/admin/setup');
}

function isAllowedLegacyAdminApiPath(pathname: string, env: Record<string, unknown>): boolean {
  if (pathname === '/api/admin/login') {
    return isLegacyAdminLoginAllowed(env);
  }

  if (pathname === '/api/admin/setup') {
    return isLegacyAdminSetupAllowed(env);
  }

  return false;
}

function legacyAdminApiDisabledMessage(pathname: string): string {
  if (pathname === '/api/admin/login') {
    return 'Legacy admin password login is disabled in production. Use Google admin sign-in.';
  }

  return 'Legacy admin setup is disabled in production. Enable it explicitly only for a controlled setup window.';
}

function isApiRequest(url: URL): boolean {
  return url.pathname.startsWith('/api/');
}

function wantsHtml(request: Request): boolean {
  const accept = request.headers.get('Accept') || request.headers.get('accept') || '';
  return accept.includes('text/html') || accept.includes('*/*');
}

function notFoundResponse(): Response {
  return new Response('Not Found', {
    status: 404,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function unauthorizedJson(message: string): Response {
  return new Response(JSON.stringify({ error: message }), {
    status: 401,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });
}

function forbiddenJson(message: string): Response {
  return new Response(JSON.stringify({ error: message }), {
    status: 403,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });
}

function isAdminWriteRequest(request: Request): boolean {
  return ADMIN_WRITE_METHODS.has(request.method.toUpperCase());
}

function hasAdminSessionCookie(request: Request): boolean {
  return Boolean(getCookieValue(request, ADMIN_SESSION_COOKIE));
}

function redirectToGoogleLogin(request: Request, url: URL): Response {
  const loginUrl = new URL('/api/admin/google/login', url.origin);
  loginUrl.searchParams.set('return_to', sanitizeReturnTo(`${url.pathname}${url.search}${url.hash}`));

  return Response.redirect(loginUrl.toString(), 302);
}

function requestWithAdminHeaders(request: Request, session: any): Request {
  const headers = new Headers(request.headers);

  headers.set('Authorization', `Bearer ${session.token}`);
  headers.set('X-Admin-Email', session.email || '');
  headers.set('X-Admin-Role', session.role || 'admin');
  headers.set('X-Admin-Auth-Provider', 'google');

  return new Request(request, { headers });
}

function isPlayersAdminSession(session: any): boolean {
  return session?.role === 'players_admin';
}

function isAllowedPlayersAdminPath(pathname: string): boolean {
  return PLAYERS_ADMIN_ALLOWED_PAGE_PATHS.has(pathname);
}

function isAllowedPlayersAdminApiPath(pathname: string): boolean {
  return PLAYERS_ADMIN_ALLOWED_API_PATHS.has(pathname);
}

function redirectPlayersAdminToAllowedPage(url: URL): Response {
  const allowedUrl = new URL('/ops/ipl/players', url.origin);
  return Response.redirect(allowedUrl.toString(), 302);
}

export const onRequest = async (context: any) => {
  const { env, request } = context;
  const url = new URL(request.url);
  const safeEnv = env || {};

  // 1. Immediately drop and 404 any scanner targeting old known admin paths
  if (isLegacyProbe(url.pathname)) {
    return notFoundResponse();
  }

  // 2. Intercept mutating API calls on tournament data (matches, players, teams, scorecards, live score)
  const isMutatingGet =
    request.method === 'GET' &&
    (url.pathname === '/api/seed' ||
      url.pathname === '/api/seed-wpl' ||
      (url.pathname === '/api/restore-players' && url.searchParams.get('restoreAll') === 'true'));

  if (isApiRequest(url) && (isAdminWriteRequest(request) || isMutatingGet) && isAdminMutationPath(url.pathname)) {
    // Check dev bypass
    if (shouldBypassAdminAuthForLocalDev(safeEnv, url)) {
      return context.next();
    }

    const authResult = await verifyAdminTokenOrSession(request, safeEnv);
    if (!authResult.valid) {
      return unauthorizedJson(authResult.error || 'Admin authentication required for mutations');
    }

    // If authenticated via cookie only (not bearer token), enforce CSRF token
    if (authResult.provider === 'google_session' && !request.headers.get('authorization')) {
      const csrfValid = await verifyAdminCsrfToken(request, safeEnv, authResult.session);
      if (!csrfValid) {
        return forbiddenJson(`Missing or invalid ${ADMIN_CSRF_HEADER}`);
      }
    }

    // Role restrictions: players_admin can only mutate players endpoints
    if (authResult.role === 'players_admin' && !url.pathname.startsWith('/api/players')) {
      return forbiddenJson('This account only has privileges to manage players');
    }

    const adminRequest = requestWithAdminHeaders(request, authResult);
    return context.next(adminRequest);
  }

  // 3. Allow non-protected paths (homepage, live scores, teams, matches GET requests)
  if (!isProtectedPath(url.pathname)) {
    return context.next();
  }

  // 3. Allow public authentication endpoints
  if (isPublicAdminApiPath(url.pathname, request.method)) {
    return context.next();
  }

  // 4. Handle legacy admin APIs
  if (isLegacyAdminApiPostPath(url.pathname, request.method)) {
    if (isAllowedLegacyAdminApiPath(url.pathname, safeEnv)) {
      return context.next();
    }

    return forbiddenJson(legacyAdminApiDisabledMessage(url.pathname));
  }

  // 5. Check local dev bypass
  if (shouldBypassAdminAuthForLocalDev(safeEnv, url)) {
    return context.next();
  }

  // 6. Verify Google Admin Session
  const session = await verifyAdminSession(request, safeEnv);

  if (!session) {
    if (!isApiRequest(url) && wantsHtml(request)) {
      return redirectToGoogleLogin(request, url);
    }

    return unauthorizedJson('Google admin sign-in required');
  }

  // 7. Enforce CSRF token on write operations
  if (isApiRequest(url) && isAdminWriteRequest(request) && !(await verifyAdminCsrfToken(request, safeEnv, session))) {
    return forbiddenJson(`Missing or invalid ${ADMIN_CSRF_HEADER}`);
  }

  // 8. Enforce Players Admin role boundaries
  if (isPlayersAdminSession(session)) {
    if (isApiRequest(url)) {
      if (!isAllowedPlayersAdminApiPath(url.pathname)) {
        return forbiddenJson('This admin account can only access IPL Players, Batting Stats, and Bowling Stats.');
      }
    } else if (!isAllowedPlayersAdminPath(url.pathname)) {
      if (wantsHtml(request)) {
        return redirectPlayersAdminToAllowedPage(url);
      }

      return forbiddenJson('This admin account can only access IPL Players, Batting Stats, and Bowling Stats.');
    }
  }

  if (isApiRequest(url)) {
    const adminRequest = requestWithAdminHeaders(request, session);
    return context.next(adminRequest);
  }

  context.data = {
    ...(context.data || {}),
    adminSession: session,
  };

  return context.next();
};
