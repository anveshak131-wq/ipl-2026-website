import {
  OAUTH_STATE_COOKIE,
  buildUserSessionCookie,
  clearCookie,
  createUserSession,
  exchangeUserGoogleCode,
  getUserByEmail,
  normalizeEmail,
  sanitizeUserReturnTo,
  upsertUser,
  verifyPublicGoogleIdToken,
  verifyUserOAuthState,
} from '../../../_userAuth.js';

function redirectWithAuthError(requestOrigin, returnTo, message) {
  const dest = new URL(sanitizeUserReturnTo(returnTo, '/account'), requestOrigin);
  dest.searchParams.set('auth_error', message);
  const headers = new Headers({
    Location: dest.toString(),
    'Cache-Control': 'no-store',
  });
  headers.append('Set-Cookie', clearCookie(OAUTH_STATE_COOKIE));
  return new Response(null, { status: 302, headers });
}

export const onRequest = async (context) => {
  const { request, env } = context;
  const url = new URL(request.url);
  const requestOrigin = url.origin;
  const code = url.searchParams.get('code');
  const stateFromQuery = url.searchParams.get('state');
  const oauthError = url.searchParams.get('error');

  if (oauthError) {
    return redirectWithAuthError(requestOrigin, '/account', `Google sign-in was cancelled (${oauthError}).`);
  }

  if (!code || !stateFromQuery) {
    return redirectWithAuthError(requestOrigin, '/account', 'Google sign-in callback is missing parameters.');
  }

  let returnTo = '/account';
  try {
    const state = await verifyUserOAuthState(request, env || {}, stateFromQuery);
    if (!state) {
      return redirectWithAuthError(requestOrigin, '/account', 'Sign-in session expired. Please try again.');
    }
    returnTo = sanitizeUserReturnTo(state.returnTo, '/account');

    const tokens = await exchangeUserGoogleCode(request, env || {}, code);
    const googleUser = await verifyPublicGoogleIdToken(tokens.id_token, env || {});

    const email = normalizeEmail(googleUser.email);
    const existing = await getUserByEmail(env || {}, email);

    if (existing?.isBlocked) {
      return redirectWithAuthError(requestOrigin, returnTo, 'Your account has been suspended.');
    }

    const nowIso = new Date().toISOString();
    const user = await upsertUser(env || {}, {
      ...(existing || {}),
      id: existing?.id || crypto.randomUUID(),
      email,
      name: googleUser.name || existing?.name || email.split('@')[0],
      displayName: existing?.displayName || googleUser.name || existing?.name || email.split('@')[0],
      picture: googleUser.picture || existing?.picture || '',
      role: existing?.role || 'user',
      authProvider: existing?.hashedPassword ? existing.authProvider || 'google' : 'google',
      googleSub: googleUser.sub || existing?.googleSub || '',
      emailVerified: true,
      lastLogin: nowIso,
      createdAt: existing?.createdAt || nowIso,
    });

    const { token } = await createUserSession(env || {}, user, {
      provider: 'google',
      userAgent: request.headers.get('user-agent') || '',
    });

    const dest = new URL(returnTo, requestOrigin);
    dest.searchParams.delete('auth_error');
    dest.searchParams.set('auth', 'google_success');

    const headers = new Headers({
      Location: dest.toString(),
      'Cache-Control': 'no-store',
    });
    headers.append('Set-Cookie', buildUserSessionCookie(request, token));
    headers.append('Set-Cookie', clearCookie(OAUTH_STATE_COOKIE));

    return new Response(null, { status: 302, headers });
  } catch (err) {
    console.error('Public Google sign-in error:', err);
    return redirectWithAuthError(
      requestOrigin,
      returnTo,
      err instanceof Error ? err.message : 'Google sign-in failed. Please try again.',
    );
  }
};
