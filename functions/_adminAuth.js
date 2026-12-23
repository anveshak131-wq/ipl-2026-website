import {
  ADMIN_BASE_PATH,
  ADMIN_ROLES,
  getDefaultLandingPath,
  hasApiMutationPermission,
  normalizeRole,
} from './_adminPermissions.js';

const ADMIN_SESSION_COOKIE = 'sportsup_admin_session';
const OAUTH_STATE_COOKIE = 'sportsup_admin_oauth_state';
const ADMIN_CSRF_HEADER = 'X-CSRF-Token';
const ADMIN_SESSION_MAX_AGE_SECONDS = 8 * 60 * 60;
const OAUTH_STATE_MAX_AGE_SECONDS = 10 * 60;
const GOOGLE_JWKS_URL = 'https://www.googleapis.com/oauth2/v3/certs';

const encoder = new TextEncoder();
const decoder = new TextDecoder();

export {
  ADMIN_BASE_PATH,
  ADMIN_SESSION_COOKIE,
  OAUTH_STATE_COOKIE,
  ADMIN_CSRF_HEADER,
  ADMIN_SESSION_MAX_AGE_SECONDS,
  OAUTH_STATE_MAX_AGE_SECONDS,
};

export function getEnvString(env, keys) {
  for (const key of keys) {
    const value = env?.[key];
    if (typeof value === 'string' && value.trim()) {
      return value.trim();
    }
  }
  return '';
}

export function isProductionEnvironment(env) {
  return getEnvString(env, ['ENVIRONMENT', 'NODE_ENV']).toLowerCase() === 'production';
}

function parseEmailList(raw) {
  return String(raw || '')
    .split(/[,\s]+/)
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

export function getOwnerEmails(env) {
  const explicitOwner = getEnvString(env, ['ADMIN_OWNER_EMAIL']);
  if (explicitOwner) return new Set(parseEmailList(explicitOwner));
  const fallback = getEnvString(env, ['ADMIN_ALLOWED_EMAILS', 'GOOGLE_ADMIN_ALLOWED_EMAILS']);
  const first = parseEmailList(fallback)[0];
  return first ? new Set([first]) : new Set();
}

export function getSessionSecret(env) {
  return getEnvString(env, ['ADMIN_SESSION_SECRET', 'GOOGLE_ADMIN_SESSION_SECRET']);
}

export function getGoogleOAuthConfig(env) {
  return {
    clientId: getEnvString(env, ['GOOGLE_CLIENT_ID', 'GOOGLE_ADMIN_CLIENT_ID']),
    clientSecret: getEnvString(env, ['GOOGLE_CLIENT_SECRET', 'GOOGLE_ADMIN_CLIENT_SECRET']),
    sessionSecret: getSessionSecret(env),
  };
}

function parsePermissions(raw) {
  if (Array.isArray(raw)) return raw;
  try {
    const parsed = JSON.parse(raw || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function getAdminUserByEmail(env, email) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail || !env?.DB) return null;

  const row = await env.DB.prepare(
    'SELECT id, email, name, picture, role, permissions, is_active, last_login_at FROM admin_users WHERE email = ?'
  )
    .bind(cleanEmail)
    .first();

  if (row) {
    return {
      id: row.id,
      email: row.email.toLowerCase(),
      name: row.name || '',
      picture: row.picture || '',
      role: normalizeRole(row.role),
      permissions: parsePermissions(row.permissions),
      isActive: row.is_active === 1,
    };
  }

  // Bootstrap: if admin_users table is empty and email is configured as owner, auto-seed once
  const countRow = await env.DB.prepare('SELECT COUNT(*) AS cnt FROM admin_users').first();
  if ((countRow?.cnt ?? 0) === 0 && getOwnerEmails(env).has(cleanEmail)) {
    const nowIso = new Date().toISOString();
    const id = `owner-${crypto.randomUUID()}`;
    await env.DB.prepare(
      `INSERT INTO admin_users (id, email, name, picture, role, permissions, is_active, invited_by, created_at, updated_at)
       VALUES (?, ?, '', '', 'owner', '["*"]', 1, 'bootstrap', ?, ?)`
    )
      .bind(id, cleanEmail, nowIso, nowIso)
      .run();

    return {
      id,
      email: cleanEmail,
      name: '',
      picture: '',
      role: 'owner',
      permissions: ['*'],
      isActive: true,
    };
  }

  return null;
}

export function getCookieValue(request, name) {
  const cookieHeader = request.headers.get('Cookie') || request.headers.get('cookie') || '';
  const cookies = cookieHeader.split(';');
  for (const cookie of cookies) {
    const [rawName, ...rawValue] = cookie.trim().split('=');
    if (rawName === name) return rawValue.join('=');
  }
  return '';
}

function base64UrlEncodeBytes(bytes) {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function base64UrlEncode(input) {
  if (typeof input === 'string') return base64UrlEncodeBytes(encoder.encode(input));
  return base64UrlEncodeBytes(new Uint8Array(input));
}

export function base64UrlDecode(value) {
  const base64 = String(value).replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function decodeJsonPart(value) {
  return JSON.parse(decoder.decode(base64UrlDecode(value)));
}

async function hmacSha256(secret, message) {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  return crypto.subtle.sign('HMAC', key, encoder.encode(message));
}

function fixedTimeEqual(left, right) {
  if (left.byteLength !== right.byteLength) return false;
  let diff = 0;
  for (let i = 0; i < left.byteLength; i += 1) diff |= left[i] ^ right[i];
  return diff === 0;
}

export async function signJson(payload, secret) {
  const encodedPayload = base64UrlEncode(JSON.stringify(payload));
  const signature = await hmacSha256(secret, encodedPayload);
  return `${encodedPayload}.${base64UrlEncode(signature)}`;
}

export async function verifySignedJson(value, secret) {
  if (!value || !secret) return null;
  const [encodedPayload, encodedSignature] = String(value).split('.');
  if (!encodedPayload || !encodedSignature) return null;

  const expectedSignature = new Uint8Array(await hmacSha256(secret, encodedPayload));
  const actualSignature = base64UrlDecode(encodedSignature);
  if (!fixedTimeEqual(expectedSignature, actualSignature)) return null;

  return decodeJsonPart(encodedPayload);
}

export function buildCookie(name, value, options = {}) {
  const parts = [
    `${name}=${value}`,
    `Path=${options.path || '/'}`,
    `SameSite=${options.sameSite || 'Lax'}`,
  ];
  if (options.httpOnly !== false) parts.push('HttpOnly');
  if (options.secure !== false) parts.push('Secure');
  if (typeof options.maxAge === 'number') parts.push(`Max-Age=${options.maxAge}`);
  return parts.join('; ');
}

export function clearCookie(name, path = '/') {
  return buildCookie(name, '', { path, maxAge: 0, sameSite: 'Lax' });
}

export function getRequestOrigin(request) {
  const url = new URL(request.url);
  const proto = request.headers.get('x-forwarded-proto') || url.protocol.replace(':', '');
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host') || url.host;
  return `${proto}://${host}`;
}

export function getGoogleRedirectUri(request, env) {
  return (
    getEnvString(env, ['GOOGLE_REDIRECT_URI', 'GOOGLE_ADMIN_REDIRECT_URI']) ||
    `${getRequestOrigin(request)}/api/admin/google/callback`
  );
}

export function sanitizeReturnTo(value, fallback = `${ADMIN_BASE_PATH}/ipl/dashboard`) {
  if (!value || typeof value !== 'string') return fallback;
  try {
    const parsed = new URL(value, 'https://admin.local');
    const returnTo = `${parsed.pathname}${parsed.search}${parsed.hash}`;
    if (returnTo === ADMIN_BASE_PATH || returnTo.startsWith(`${ADMIN_BASE_PATH}/`)) {
      return returnTo;
    }
  } catch {
    // ignore
  }
  return fallback;
}

export function randomToken(byteLength = 32) {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return base64UrlEncode(bytes);
}

export async function createOAuthState(request, env, returnTo) {
  const secret = getSessionSecret(env);
  if (!secret) throw new Error('ADMIN_SESSION_SECRET is required');

  const now = Math.floor(Date.now() / 1000);
  const state = {
    nonce: randomToken(24),
    returnTo: sanitizeReturnTo(returnTo),
    iat: now,
    exp: now + OAUTH_STATE_MAX_AGE_SECONDS,
  };

  const signedState = await signJson(state, secret);
  return {
    signedState,
    cookie: buildCookie(OAUTH_STATE_COOKIE, signedState, {
      maxAge: OAUTH_STATE_MAX_AGE_SECONDS,
      sameSite: 'Lax',
    }),
  };
}

export async function verifyOAuthState(request, env, stateFromQuery) {
  const secret = getSessionSecret(env);
  const stateFromCookie = getCookieValue(request, OAUTH_STATE_COOKIE);
  if (!secret || !stateFromCookie || !stateFromQuery || stateFromCookie !== stateFromQuery) {
    return null;
  }

  const state = await verifySignedJson(stateFromQuery, secret);
  const now = Math.floor(Date.now() / 1000);
  if (!state || typeof state.exp !== 'number' || state.exp <= now) return null;
  return state;
}

export async function createAdminSessionCookie(env, sessionInput) {
  const secret = getSessionSecret(env);
  if (!secret) throw new Error('ADMIN_SESSION_SECRET is required');

  const now = Math.floor(Date.now() / 1000);
  const cookiePayload = {
    sid: sessionInput.sessionId,
    email: String(sessionInput.email || '').toLowerCase(),
    iat: now,
    exp: now + ADMIN_SESSION_MAX_AGE_SECONDS,
  };

  const signedSession = await signJson(cookiePayload, secret);
  return {
    session: sessionInput,
    cookie: buildCookie(ADMIN_SESSION_COOKIE, signedSession, {
      maxAge: ADMIN_SESSION_MAX_AGE_SECONDS,
      sameSite: 'Lax',
    }),
  };
}

export async function verifyAdminSession(request, env) {
  const secret = getSessionSecret(env);
  if (!secret || !env?.DB) return null;

  const signedSession = getCookieValue(request, ADMIN_SESSION_COOKIE);
  const payload = await verifySignedJson(signedSession, secret);
  const now = Math.floor(Date.now() / 1000);

  if (!payload || !payload.sid || typeof payload.exp !== 'number' || payload.exp <= now) {
    return null;
  }

  const row = await env.DB.prepare(
    `SELECT
       s.id AS sid,
       s.csrf_token AS csrf_token,
       s.expires_at AS expires_at,
       s.revoked_at AS revoked_at,
       u.id AS user_id,
       u.email AS email,
       u.name AS name,
       u.picture AS picture,
       u.role AS role,
       u.permissions AS permissions,
       u.is_active AS is_active
     FROM admin_sessions s
     JOIN admin_users u ON u.id = s.admin_user_id
     WHERE s.id = ?`
  )
    .bind(payload.sid)
    .first();

  if (!row || row.revoked_at || row.is_active !== 1) return null;

  const expiresMs = new Date(row.expires_at).getTime();
  if (!Number.isFinite(expiresMs) || expiresMs <= Date.now()) return null;

  const role = normalizeRole(row.role);
  const permissions = parsePermissions(row.permissions);

  return {
    provider: 'google',
    sessionId: row.sid,
    token: row.sid,
    userId: row.user_id,
    email: row.email.toLowerCase(),
    name: row.name || '',
    picture: row.picture || '',
    role,
    permissions,
    csrfToken: row.csrf_token,
    defaultPath: getDefaultLandingPath(role, permissions, 'ipl'),
  };
}

export async function createAdminCsrfToken(_env, session) {
  return session?.csrfToken || '';
}

export async function verifyAdminCsrfToken(request, _env, session) {
  const providedToken = request.headers.get(ADMIN_CSRF_HEADER) || request.headers.get('x-csrf-token') || '';
  const expectedToken = session?.csrfToken || '';
  if (!providedToken || !expectedToken) return false;
  return fixedTimeEqual(encoder.encode(providedToken), encoder.encode(expectedToken));
}

export async function exchangeGoogleCodeForTokens(request, env, code) {
  const { clientId, clientSecret } = getGoogleOAuthConfig(env);
  if (!clientId || !clientSecret) {
    throw new Error('GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are required');
  }

  const form = new URLSearchParams();
  form.set('client_id', clientId);
  form.set('client_secret', clientSecret);
  form.set('code', code);
  form.set('grant_type', 'authorization_code');
  form.set('redirect_uri', getGoogleRedirectUri(request, env));

  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form,
  });

  const body = await response.json();
  if (!response.ok) {
    throw new Error(body.error_description || body.error || 'Google token exchange failed');
  }
  return body;
}

export async function verifyGoogleIdToken(idToken, env) {
  const { clientId } = getGoogleOAuthConfig(env);
  if (!clientId) throw new Error('GOOGLE_CLIENT_ID is required');

  const parts = String(idToken || '').split('.');
  if (parts.length !== 3) throw new Error('Google ID token is malformed');

  const [encodedHeader, encodedPayload, encodedSignature] = parts;
  const header = decodeJsonPart(encodedHeader);
  const payload = decodeJsonPart(encodedPayload);

  if (header.alg !== 'RS256' || !header.kid) {
    throw new Error('Google ID token uses an unexpected signing key');
  }

  const now = Math.floor(Date.now() / 1000);
  if (typeof payload.exp !== 'number' || payload.exp <= now) {
    throw new Error('Google ID token is expired');
  }
  if (payload.aud !== clientId) {
    throw new Error('Google ID token audience does not match this app');
  }
  if (payload.iss !== 'https://accounts.google.com' && payload.iss !== 'accounts.google.com') {
    throw new Error('Google ID token issuer is invalid');
  }

  const jwksResponse = await fetch(GOOGLE_JWKS_URL);
  if (!jwksResponse.ok) throw new Error('Unable to fetch Google signing keys');

  const jwks = await jwksResponse.json();
  const jwk = jwks.keys?.find((key) => key.kid === header.kid);
  if (!jwk) throw new Error('Google signing key was not found');

  const key = await crypto.subtle.importKey(
    'jwk',
    jwk,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['verify']
  );

  const signatureValid = await crypto.subtle.verify(
    'RSASSA-PKCS1-v1_5',
    key,
    base64UrlDecode(encodedSignature),
    encoder.encode(`${encodedHeader}.${encodedPayload}`)
  );

  if (!signatureValid) throw new Error('Google ID token signature is invalid');
  if (!payload.email || payload.email_verified !== true) {
    throw new Error('Google account email is not verified');
  }

  const adminUser = await getAdminUserByEmail(env, payload.email);
  if (!adminUser) {
    throw new Error('This Google account is not registered as an admin');
  }
  if (!adminUser.isActive) {
    throw new Error('This admin account has been suspended');
  }

  return { ...payload, adminUser };
}

export async function upsertGoogleAdminUser(env, googleUser, request = null) {
  if (!env?.DB) throw new Error('Database unavailable');
  const email = String(googleUser.email || '').toLowerCase();
  const adminUser = googleUser.adminUser || (await getAdminUserByEmail(env, email));
  if (!adminUser || !adminUser.isActive) {
    throw new Error('This Google account is not authorized for admin access');
  }

  const nowIso = new Date().toISOString();
  const expiresIso = new Date(Date.now() + ADMIN_SESSION_MAX_AGE_SECONDS * 1000).toISOString();
  const sessionId = randomToken(32);
  const csrfToken = randomToken(32);
  const userAgent = request?.headers?.get('user-agent')?.slice(0, 240) || '';

  const name = googleUser.name || adminUser.name || email;
  const picture = googleUser.picture || adminUser.picture || '';

  await env.DB.prepare(
    'UPDATE admin_users SET name = ?, picture = ?, last_login_at = ?, updated_at = ? WHERE id = ?'
  )
    .bind(name, picture, nowIso, nowIso, adminUser.id)
    .run();

  await env.DB.prepare(
    `INSERT INTO admin_sessions (id, admin_user_id, email, csrf_token, user_agent, expires_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(sessionId, adminUser.id, email, csrfToken, userAgent, expiresIso, nowIso)
    .run();

  return {
    userId: adminUser.id,
    email,
    name,
    picture,
    role: adminUser.role,
    permissions: adminUser.permissions,
    sessionId,
    csrfToken,
    token: sessionId,
  };
}

export async function revokeAdminSessionToken(env, sessionId) {
  if (!env?.DB || !sessionId) return;
  try {
    await env.DB.prepare('UPDATE admin_sessions SET revoked_at = ? WHERE id = ?')
      .bind(new Date().toISOString(), sessionId)
      .run();
  } catch (e) {
    console.warn('D1 session revoke warning:', e);
  }
}

export function jsonResponse(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
      ...headers,
    },
  });
}

export function htmlError(message, status = 400, headers = {}) {
  const safeMessage = String(message || 'Authentication failed')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  return new Response(
    `<!doctype html><meta charset="utf-8"><title>Admin sign in failed</title><body style="font-family:system-ui;background:#070b14;color:#f8fafc;padding:32px"><h1>Admin sign in failed</h1><p>${safeMessage}</p><p><a style="color:#fbbf24" href="/api/admin/google/login">Try again</a></p></body>`,
    {
      status,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
        ...headers,
      },
    }
  );
}

export function isLocalHost(hostname) {
  return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]' || hostname === '::1';
}

export function shouldBypassAdminAuthForLocalDev(env, url) {
  const environment = getEnvString(env, ['ENVIRONMENT', 'NODE_ENV']).toLowerCase();
  const disabled = getEnvString(env, ['ADMIN_AUTH_DISABLED', 'GOOGLE_ADMIN_AUTH_DISABLED']).toLowerCase() === 'true';
  const localBypass = getEnvString(env, ['ADMIN_AUTH_LOCAL_BYPASS', 'GOOGLE_ADMIN_AUTH_LOCAL_BYPASS']);

  if (environment === 'production') return false;
  if (disabled) return true;
  if (url && isLocalHost(url.hostname) && localBypass.toLowerCase() !== 'false') return true;
  return false;
}

export async function verifyAdminTokenOrSession(request, env) {
  const safeEnv = env || {};
  let url = null;
  try {
    url = new URL(request.url);
  } catch {}

  if (url && shouldBypassAdminAuthForLocalDev(safeEnv, url)) {
    return {
      valid: true,
      email: 'local-dev@localhost',
      role: 'owner',
      permissions: ['*'],
      provider: 'local_dev',
    };
  }

  const session = await verifyAdminSession(request, safeEnv);
  if (session && session.email) {
    return {
      valid: true,
      email: session.email,
      role: session.role,
      permissions: session.permissions,
      session,
      provider: 'google_session',
    };
  }

  return { valid: false, error: 'Unauthorized: Valid admin sign-in required' };
}

export async function requireAdminMutation(request, env, allowedRoles = ADMIN_ROLES) {
  const result = await verifyAdminTokenOrSession(request, env);
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': `Content-Type, Authorization, ${ADMIN_CSRF_HEADER}`,
  };

  if (!result.valid) {
    return {
      authorized: false,
      response: new Response(JSON.stringify({ error: result.error || 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json', ...corsHeaders },
      }),
    };
  }

  const url = new URL(request.url);
  const isOwnerOrSuper = result.role === 'owner' || result.role === 'super_admin';
  const rolesSet = allowedRoles instanceof Set ? allowedRoles : new Set(allowedRoles);

  if (!isOwnerOrSuper && !rolesSet.has(result.role) && !hasApiMutationPermission(result.role, result.permissions, url.pathname)) {
    return {
      authorized: false,
      response: new Response(JSON.stringify({ error: 'Forbidden: Insufficient privileges' }), {
        status: 403,
        headers: { 'Content-Type': 'application/json', ...corsHeaders },
      }),
    };
  }

  const method = (request.method || 'GET').toUpperCase();
  const isWriteMethod = method === 'POST' || method === 'PUT' || method === 'DELETE' || method === 'PATCH';

  if (isWriteMethod && result.provider === 'google_session') {
    const csrfValid = await verifyAdminCsrfToken(request, env || {}, result.session);
    if (!csrfValid) {
      return {
        authorized: false,
        response: new Response(JSON.stringify({ error: `Forbidden: Missing or invalid ${ADMIN_CSRF_HEADER}` }), {
          status: 403,
          headers: { 'Content-Type': 'application/json', ...corsHeaders },
        }),
      };
    }
  }

  return {
    authorized: true,
    user: result,
  };
}
