import { getGoogleOAuthConfig } from '../../../_adminAuth.js';
import {
  createUserOAuthState,
  getUserGoogleRedirectUri,
  sanitizeUserReturnTo,
} from '../../../_userAuth.js';

export const onRequest = async (context) => {
  const { request, env } = context;
  const url = new URL(request.url);
  const { clientId, clientSecret } = getGoogleOAuthConfig(env || {});

  if (!clientId || !clientSecret) {
    return new Response(
      JSON.stringify({
        error: 'Google sign-in is not configured on the server.',
        missing: [
          !clientId && 'GOOGLE_CLIENT_ID',
          !clientSecret && 'GOOGLE_CLIENT_SECRET',
        ].filter(Boolean),
      }),
      {
        status: 500,
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-store',
        },
      },
    );
  }

  const returnTo = sanitizeUserReturnTo(url.searchParams.get('return_to'), '/account');
  const { signedState, cookie } = await createUserOAuthState(request, env || {}, returnTo);

  const googleUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  googleUrl.searchParams.set('client_id', clientId);
  googleUrl.searchParams.set('redirect_uri', getUserGoogleRedirectUri(request, env || {}));
  googleUrl.searchParams.set('response_type', 'code');
  googleUrl.searchParams.set('scope', 'openid email profile');
  googleUrl.searchParams.set('state', signedState);
  googleUrl.searchParams.set('prompt', 'select_account');
  googleUrl.searchParams.set('access_type', 'online');

  return new Response(null, {
    status: 302,
    headers: {
      Location: googleUrl.toString(),
      'Set-Cookie': cookie,
      'Cache-Control': 'no-store',
    },
  });
};
