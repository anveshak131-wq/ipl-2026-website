import {
  base64UrlDecode,
  buildCookie,
  clearCookie,
  getCookieValue,
  getEnvString,
  getGoogleOAuthConfig,
  getRequestOrigin,
  randomToken,
  signJson,
  verifySignedJson,
} from './_adminAuth.js';

export const USER_SESSION_COOKIE = 'auth_token';
export const USER_OAUTH_STATE_COOKIE = 'sportsup_user_oauth_state';
export const USER_SESSION_MAX_AGE_SECONDS = 30 * 24 * 60 * 60; // 30 days
export const USER_OAUTH_STATE_MAX_AGE_SECONDS = 10 * 60; // 10 minutes
const GOOGLE_JWKS_URL = 'https://www.googleapis.com/oauth2/v3/certs';
const PBKDF2_ITERATIONS = 100000;

const encoder = new TextEncoder();
const decoder = new TextDecoder();

export function getDb(env) {
  return env?.DB || null;
}

export function getKv(env) {
  return env?.SPORTS_KV || env?.IPL_CACHE || env?.KV || null;
}

export function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

export function isSecureRequest(request) {
  try {
    const url = new URL(request.url);
    const proto = request.headers.get('x-forwarded-proto') || url.protocol.replace(':', '');
    return proto === 'https';
  } catch {
    return true;
  }
}

export function buildUserSessionCookie(request, token) {
  return buildCookie(USER_SESSION_COOKIE, token, {
    path: '/',
    httpOnly: true,
    secure: isSecureRequest(request),
    sameSite: 'Lax',
    maxAge: USER_SESSION_MAX_AGE_SECONDS,
  });
}

export function clearUserSessionCookie(request) {
  return buildCookie(USER_SESSION_COOKIE, '', {
    path: '/',
    httpOnly: true,
    secure: isSecureRequest(request),
    sameSite: 'Lax',
    maxAge: 0,
  });
}

export function sanitizeUserReturnTo(value, fallback = '/account') {
  if (!value || typeof value !== 'string') return fallback;
  try {
    const trimmed = value.trim();
    if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.startsWith('/api/')) {
      return fallback;
    }
    const parsed = new URL(trimmed, 'https://app.local');
    const path = `${parsed.pathname}${parsed.search}${parsed.hash}`;
    if (!path.startsWith('/') || path.startsWith('//') || path.startsWith('/api/')) {
      return fallback;
    }
    return path;
  } catch {
    return fallback;
  }
}

export function getUserOAuthSecret(env) {
  return getEnvString(env, ['USER_SESSION_SECRET', 'ADMIN_SESSION_SECRET', 'GOOGLE_ADMIN_SESSION_SECRET']);
}

export function getUserGoogleRedirectUri(request, env) {
  return (
    getEnvString(env, ['GOOGLE_USER_REDIRECT_URI']) ||
    `${getRequestOrigin(request)}/api/auth/google/callback`
  );
}

export async function createUserOAuthState(request, env, returnTo) {
  const secret = getUserOAuthSecret(env);
  const safeReturnTo = sanitizeUserReturnTo(returnTo);
  const now = Math.floor(Date.now() / 1000);
  const statePayload = {
    nonce: randomToken(24),
    returnTo: safeReturnTo,
    iat: now,
    exp: now + USER_OAUTH_STATE_MAX_AGE_SECONDS,
  };

  let signedState;
  if (secret) {
    signedState = await signJson(statePayload, secret);
  } else {
    const kv = getKv(env);
    if (!kv) throw new Error('Session secret or KV store is required for OAuth state');
    signedState = statePayload.nonce;
    await kv.put(`user-oauth-state:${signedState}`, JSON.stringify(statePayload), {
      expirationTtl: USER_OAUTH_STATE_MAX_AGE_SECONDS,
    });
  }

  return {
    signedState,
    cookie: buildCookie(USER_OAUTH_STATE_COOKIE, signedState, {
      path: '/',
      httpOnly: true,
      secure: isSecureRequest(request),
      sameSite: 'Lax',
      maxAge: USER_OAUTH_STATE_MAX_AGE_SECONDS,
    }),
  };
}

export async function verifyUserOAuthState(request, env, stateFromQuery) {
  const stateFromCookie = getCookieValue(request, USER_OAUTH_STATE_COOKIE);
  if (!stateFromCookie || !stateFromQuery || stateFromCookie !== stateFromQuery) {
    return null;
  }

  const secret = getUserOAuthSecret(env);
  const now = Math.floor(Date.now() / 1000);

  if (secret) {
    const state = await verifySignedJson(stateFromQuery, secret);
    if (!state || typeof state.exp !== 'number' || state.exp <= now) {
      return null;
    }
    return state;
  }

  const kv = getKv(env);
  if (!kv) return null;
  const raw = await kv.get(`user-oauth-state:${stateFromQuery}`);
  if (!raw) return null;
  await kv.delete(`user-oauth-state:${stateFromQuery}`);
  try {
    const state = JSON.parse(raw);
    if (!state || typeof state.exp !== 'number' || state.exp <= now) return null;
    return state;
  } catch {
    return null;
  }
}

export async function exchangeUserGoogleCode(request, env, code) {
  const { clientId, clientSecret } = getGoogleOAuthConfig(env);
  if (!clientId || !clientSecret) {
    throw new Error('GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are required');
  }

  const form = new URLSearchParams();
  form.set('client_id', clientId);
  form.set('client_secret', clientSecret);
  form.set('code', code);
  form.set('grant_type', 'authorization_code');
  form.set('redirect_uri', getUserGoogleRedirectUri(request, env));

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

export async function verifyPublicGoogleIdToken(idToken, env) {
  const { clientId } = getGoogleOAuthConfig(env);
  if (!clientId) {
    throw new Error('GOOGLE_CLIENT_ID is required');
  }

  const parts = String(idToken || '').split('.');
  if (parts.length !== 3) {
    throw new Error('Google ID token is malformed');
  }

  const [encodedHeader, encodedPayload, encodedSignature] = parts;
  const header = JSON.parse(decoder.decode(base64UrlDecode(encodedHeader)));
  const payload = JSON.parse(decoder.decode(base64UrlDecode(encodedPayload)));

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
  if (!jwksResponse.ok) {
    throw new Error('Unable to fetch Google signing keys');
  }

  const jwks = await jwksResponse.json();
  const jwk = jwks.keys?.find((key) => key.kid === header.kid);
  if (!jwk) {
    throw new Error('Google signing key was not found');
  }

  const key = await crypto.subtle.importKey(
    'jwk',
    jwk,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['verify'],
  );

  const signatureValid = await crypto.subtle.verify(
    'RSASSA-PKCS1-v1_5',
    key,
    base64UrlDecode(encodedSignature),
    encoder.encode(`${encodedHeader}.${encodedPayload}`),
  );

  if (!signatureValid) {
    throw new Error('Google ID token signature is invalid');
  }

  if (!payload.email || payload.email_verified !== true) {
    throw new Error('Google account email is not verified');
  }

  return payload;
}

// --- Password Hashing (Web Crypto PBKDF2 + Legacy SHA-256 fallback) ---

function bytesToHex(bytes) {
  return Array.from(new Uint8Array(bytes))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function generateSaltHex(byteLength = 16) {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return bytesToHex(bytes);
}

export function generateSessionTokenHex(byteLength = 32) {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return bytesToHex(bytes);
}

export async function hashPasswordPBKDF2(password, salt) {
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(String(password)),
    { name: 'PBKDF2' },
    false,
    ['deriveBits'],
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: encoder.encode(String(salt)),
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    256,
  );
  return bytesToHex(bits);
}

export async function hashLegacySha256(password, salt) {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(`${password}${salt}`));
  return bytesToHex(digest);
}

function constantTimeStringEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function verifyUserPassword(password, user) {
  if (!user || !user.hashedPassword || !user.salt) {
    return { valid: false, needsUpgrade: false };
  }

  if (user.passwordAlgo === 'pbkdf2-sha256') {
    const derived = await hashPasswordPBKDF2(password, user.salt);
    return { valid: constantTimeStringEqual(derived, user.hashedPassword), needsUpgrade: false };
  }

  const legacy = await hashLegacySha256(password, user.salt);
  return { valid: constantTimeStringEqual(legacy, user.hashedPassword), needsUpgrade: true };
}

// --- D1 + SPORTS_KV Unified User Repository ---

function parseJsonArray(raw) {
  if (Array.isArray(raw)) return raw.map((v) => String(v));
  if (typeof raw !== 'string' || !raw.trim()) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map((v) => String(v)) : [];
  } catch {
    return [];
  }
}

export function d1RowToUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    email: normalizeEmail(row.email),
    name: row.name || '',
    displayName: row.display_name || row.name || normalizeEmail(row.email),
    picture: row.picture || '',
    role: row.role || 'user',
    authProvider: row.auth_provider || 'email',
    googleSub: row.google_sub || '',
    emailVerified: Boolean(row.email_verified),
    hashedPassword: row.password_hash || undefined,
    salt: row.password_salt || undefined,
    passwordAlgo: row.password_algo || 'pbkdf2-sha256',
    favoriteTeamIds: parseJsonArray(row.favorite_team_ids),
    favoritePlayerIds: parseJsonArray(row.favorite_player_ids),
    termsAccepted: Boolean(row.terms_accepted),
    termsAcceptedDate: row.terms_accepted_date || null,
    emailNotificationsEnabled: row.email_notifications_enabled !== 0,
    isBlocked: Boolean(row.is_blocked),
    lastLogin: row.last_login || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function toPublicUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    email: user.email,
    name: user.name || '',
    displayName: user.displayName || user.name || user.email,
    picture: user.picture || '',
    role: user.role || 'user',
    authProvider: user.authProvider || 'email',
    emailVerified: Boolean(user.emailVerified),
    favoriteTeamIds: Array.isArray(user.favoriteTeamIds) ? user.favoriteTeamIds.map(String) : [],
    favoritePlayerIds: Array.isArray(user.favoritePlayerIds) ? user.favoritePlayerIds.map(String) : [],
    termsAccepted: Boolean(user.termsAccepted),
    termsAcceptedDate: user.termsAcceptedDate || null,
    emailNotificationsEnabled: user.emailNotificationsEnabled !== false,
    hasPassword: Boolean(user.hashedPassword),
    lastLogin: user.lastLogin || null,
    createdAt: user.createdAt || null,
  };
}

export async function addUserToKvIndex(email, kv) {
  if (!kv || !email) return;
  try {
    const normalized = normalizeEmail(email);
    const raw = await kv.get('users-index');
    let index = [];
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) index = parsed.map((v) => normalizeEmail(v)).filter(Boolean);
      } catch {
        index = [];
      }
    }
    if (!index.includes(normalized)) {
      index.push(normalized);
      await kv.put('users-index', JSON.stringify(index));
    }
  } catch (e) {
    console.warn('Failed updating users-index in KV:', e);
  }
}

export async function removeUserFromKvIndex(email, kv) {
  if (!kv || !email) return;
  try {
    const normalized = normalizeEmail(email);
    const raw = await kv.get('users-index');
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return;
    const filtered = parsed.filter((v) => normalizeEmail(v) !== normalized);
    await kv.put('users-index', JSON.stringify(filtered));
  } catch (e) {
    console.warn('Failed removing user from KV index:', e);
  }
}

export async function getUserByEmail(env, rawEmail) {
  const email = normalizeEmail(rawEmail);
  if (!email) return null;

  const db = getDb(env);
  if (db) {
    try {
      const row = await db.prepare('SELECT * FROM users WHERE email = ? LIMIT 1').bind(email).first();
      if (row) return d1RowToUser(row);
    } catch (e) {
      console.warn('D1 getUserByEmail warning:', e);
    }
  }

  const kv = getKv(env);
  if (kv) {
    const raw = (await kv.get(`user:${email}`)) || (rawEmail !== email ? await kv.get(`user:${rawEmail}`) : null);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        return {
          ...parsed,
          email,
          favoriteTeamIds: parseJsonArray(parsed.favoriteTeamIds),
          favoritePlayerIds: parseJsonArray(parsed.favoritePlayerIds),
          emailNotificationsEnabled: parsed.emailNotificationsEnabled !== false,
        };
      } catch {
        return null;
      }
    }
  }

  return null;
}

export async function upsertUser(env, input) {
  const email = normalizeEmail(input.email);
  if (!email) throw new Error('Email is required');

  const nowIso = new Date().toISOString();
  const user = {
    id: input.id || crypto.randomUUID(),
    email,
    name: input.name || '',
    displayName: input.displayName || input.name || email,
    picture: input.picture || '',
    role: input.role || 'user',
    authProvider: input.authProvider || 'email',
    googleSub: input.googleSub || '',
    emailVerified: Boolean(input.emailVerified),
    hashedPassword: input.hashedPassword || null,
    salt: input.salt || null,
    passwordAlgo: input.passwordAlgo || (input.hashedPassword ? 'pbkdf2-sha256' : null),
    favoriteTeamIds: parseJsonArray(input.favoriteTeamIds),
    favoritePlayerIds: parseJsonArray(input.favoritePlayerIds),
    termsAccepted: Boolean(input.termsAccepted),
    termsAcceptedDate: input.termsAcceptedDate || null,
    emailNotificationsEnabled: input.emailNotificationsEnabled !== false,
    isBlocked: Boolean(input.isBlocked),
    lastLogin: input.lastLogin || nowIso,
    createdAt: input.createdAt || nowIso,
    updatedAt: nowIso,
  };

  const db = getDb(env);
  if (db) {
    await db
      .prepare(
        `INSERT INTO users (
          id, email, name, display_name, picture, role, auth_provider, google_sub,
          email_verified, password_hash, password_salt, password_algo,
          favorite_team_ids, favorite_player_ids, terms_accepted, terms_accepted_date,
          email_notifications_enabled, is_blocked, last_login, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(email) DO UPDATE SET
          name = excluded.name,
          display_name = excluded.display_name,
          picture = excluded.picture,
          role = excluded.role,
          auth_provider = excluded.auth_provider,
          google_sub = excluded.google_sub,
          email_verified = excluded.email_verified,
          password_hash = excluded.password_hash,
          password_salt = excluded.password_salt,
          password_algo = excluded.password_algo,
          favorite_team_ids = excluded.favorite_team_ids,
          favorite_player_ids = excluded.favorite_player_ids,
          terms_accepted = excluded.terms_accepted,
          terms_accepted_date = excluded.terms_accepted_date,
          email_notifications_enabled = excluded.email_notifications_enabled,
          is_blocked = excluded.is_blocked,
          last_login = excluded.last_login,
          updated_at = excluded.updated_at`,
      )
      .bind(
        user.id,
        user.email,
        user.name,
        user.displayName,
        user.picture,
        user.role,
        user.authProvider,
        user.googleSub,
        user.emailVerified ? 1 : 0,
        user.hashedPassword,
        user.salt,
        user.passwordAlgo,
        JSON.stringify(user.favoriteTeamIds),
        JSON.stringify(user.favoritePlayerIds),
        user.termsAccepted ? 1 : 0,
        user.termsAcceptedDate,
        user.emailNotificationsEnabled ? 1 : 0,
        user.isBlocked ? 1 : 0,
        user.lastLogin,
        user.createdAt,
        user.updatedAt,
      )
      .run();
  }

  // Mirror into SPORTS_KV (no TTL expiration so accounts persist cleanly alongside legacy endpoints)
  const kv = getKv(env);
  if (kv) {
    const kvRecord = { ...user };
    await kv.put(`user:${email}`, JSON.stringify(kvRecord));
    await kv.put(`userId:${user.id}`, email);
    await addUserToKvIndex(email, kv);
  }

  return user;
}

export async function createUserSession(env, user, { provider = 'google', userAgent = '' } = {}) {
  const token = generateSessionTokenHex(32);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + USER_SESSION_MAX_AGE_SECONDS * 1000).toISOString();
  const createdAt = now.toISOString();
  const email = normalizeEmail(user.email);

  const db = getDb(env);
  if (db) {
    try {
      await db
        .prepare(
          `INSERT INTO user_sessions (token, user_id, email, provider, user_agent, created_at, expires_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
        )
        .bind(token, user.id, email, provider, String(userAgent || '').slice(0, 250), createdAt, expiresAt)
        .run();
    } catch (e) {
      console.warn('D1 createUserSession warning:', e);
    }
  }

  const kv = getKv(env);
  if (kv) {
    await kv.put(
      `token:${token}`,
      JSON.stringify({
        userId: user.id,
        email,
        role: user.role || 'user',
        provider,
        createdAt,
      }),
      { expirationTtl: USER_SESSION_MAX_AGE_SECONDS },
    );
  }

  return { token, expiresAt };
}

export function extractAuthToken(request) {
  const authHeader = request.headers.get('Authorization') || request.headers.get('authorization') || '';
  const bearer = authHeader.replace(/^Bearer\s+/i, '').trim();
  if (bearer) return bearer;
  const cookieToken = getCookieValue(request, USER_SESSION_COOKIE);
  return cookieToken ? cookieToken.trim() : '';
}

export async function resolveAuthSession(request, env) {
  const token = extractAuthToken(request);
  if (!token) return null;

  let email = '';
  let provider = 'unknown';

  const kv = getKv(env);
  if (kv) {
    const tokenValue = await kv.get(`token:${token}`);
    if (tokenValue) {
      email = tokenValue;
      if (tokenValue.trim().startsWith('{')) {
        try {
          const parsed = JSON.parse(tokenValue);
          if (parsed && typeof parsed.email === 'string') {
            email = parsed.email;
            provider = parsed.provider || 'token';
          }
        } catch {
          // treat as plain email
        }
      }
    }
  }

  const db = getDb(env);
  if (!email && db) {
    try {
      const row = await db
        .prepare('SELECT email, provider, expires_at FROM user_sessions WHERE token = ? LIMIT 1')
        .bind(token)
        .first();
      if (row && row.expires_at > new Date().toISOString()) {
        email = row.email;
        provider = row.provider || 'd1';
      }
    } catch (e) {
      console.warn('D1 session lookup warning:', e);
    }
  }

  email = normalizeEmail(email);
  if (!email) return null;

  const user = await getUserByEmail(env, email);
  if (!user) return null;

  return { token, email, provider, user };
}

export async function listUserSessions(env, rawEmail) {
  const email = normalizeEmail(rawEmail);
  if (!email) return [];

  const db = getDb(env);
  if (db) {
    try {
      const { results } = await db
        .prepare(
          'SELECT token, provider, user_agent, created_at, expires_at FROM user_sessions WHERE email = ? AND expires_at > ? ORDER BY created_at DESC',
        )
        .bind(email, new Date().toISOString())
        .all();
      if (Array.isArray(results) && results.length > 0) {
        return results.map((r) => ({
          id: r.token,
          provider: r.provider,
          userAgent: r.user_agent || '',
          createdAt: r.created_at,
          expiresAt: r.expires_at,
        }));
      }
    } catch (e) {
      console.warn('D1 listUserSessions warning:', e);
    }
  }

  const kv = getKv(env);
  if (!kv) return [];
  const result = await kv.list({ prefix: 'token:' });
  const sessions = [];
  for (const key of result.keys) {
    const value = await kv.get(key.name);
    if (!value) continue;
    let valueEmail = value;
    if (value.trim().startsWith('{')) {
      try {
        const parsed = JSON.parse(value);
        if (parsed?.email) valueEmail = parsed.email;
      } catch {
        // ignore
      }
    }
    if (normalizeEmail(valueEmail) === email) {
      sessions.push({ id: key.name.replace('token:', '') });
    }
  }
  return sessions;
}

export async function revokeSessionToken(env, token) {
  if (!token) return;
  const db = getDb(env);
  if (db) {
    try {
      await db.prepare('DELETE FROM user_sessions WHERE token = ?').bind(token).run();
    } catch (e) {
      console.warn('D1 revokeSessionToken warning:', e);
    }
  }
  const kv = getKv(env);
  if (kv) {
    await kv.delete(`token:${token}`);
  }
}

export async function revokeAllUserSessions(env, rawEmail, keepToken = null) {
  const email = normalizeEmail(rawEmail);
  if (!email) return;

  const db = getDb(env);
  if (db) {
    try {
      if (keepToken) {
        await db.prepare('DELETE FROM user_sessions WHERE email = ? AND token != ?').bind(email, keepToken).run();
      } else {
        await db.prepare('DELETE FROM user_sessions WHERE email = ?').bind(email).run();
      }
    } catch (e) {
      console.warn('D1 revokeAllUserSessions warning:', e);
    }
  }

  const kv = getKv(env);
  if (kv) {
    const result = await kv.list({ prefix: 'token:' });
    for (const key of result.keys) {
      const tokenId = key.name.replace('token:', '');
      if (keepToken && tokenId === keepToken) continue;
      const value = await kv.get(key.name);
      if (!value) continue;
      let valueEmail = value;
      if (value.trim().startsWith('{')) {
        try {
          const parsed = JSON.parse(value);
          if (parsed?.email) valueEmail = parsed.email;
        } catch {
          // ignore
        }
      }
      if (normalizeEmail(valueEmail) === email) {
        await kv.delete(key.name);
      }
    }
  }
}

export async function deleteUserAccount(env, user) {
  const email = normalizeEmail(user.email);
  const userId = user.id;

  await revokeAllUserSessions(env, email);

  const db = getDb(env);
  if (db) {
    await db.prepare('DELETE FROM users WHERE email = ?').bind(email).run();
  }

  const kv = getKv(env);
  if (kv) {
    try {
      const listResult = await kv.list({ prefix: 'messages:' });
      for (const key of listResult.keys) {
        const messagesData = await kv.get(key.name);
        if (!messagesData) continue;
        let messages;
        try {
          messages = JSON.parse(messagesData);
        } catch {
          continue;
        }
        let changed = false;
        const anonymized = messages.map((m) => {
          if (m && m.userId === userId) {
            changed = true;
            return { ...m, userId: `deleted_${userId}`, userName: 'Deleted user' };
          }
          return m;
        });
        if (changed) {
          await kv.put(key.name, JSON.stringify(anonymized), { expirationTtl: 604800 });
        }
      }
    } catch (e) {
      console.warn('KV message anonymization warning:', e);
    }

    await kv.delete(`user:${email}`);
    if (userId) await kv.delete(`userId:${userId}`);
    await removeUserFromKvIndex(email, kv);
  }
}

export { clearCookie, getGoogleOAuthConfig, USER_OAUTH_STATE_COOKIE as OAUTH_STATE_COOKIE };
