import {
  clearUserSessionCookie,
  extractAuthToken,
  revokeSessionToken,
} from '../../_userAuth.js';

export const onRequest = async (context) => {
  const { request, env } = context;

  const baseHeaders = {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
  };

  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: baseHeaders });
  }

  if (request.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: baseHeaders,
    });
  }

  try {
    let token = extractAuthToken(request);
    if (!token) {
      try {
        const body = await request.json();
        if (body && typeof body.token === 'string') token = body.token.trim();
      } catch {
        // ignore empty body
      }
    }

    if (token) {
      await revokeSessionToken(env || {}, token);
    }

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: {
        ...baseHeaders,
        'Set-Cookie': clearUserSessionCookie(request),
      },
    });
  } catch (error) {
    console.error('Logout error:', error);
    return new Response(JSON.stringify({ success: false, error: 'Failed to sign out' }), {
      status: 500,
      headers: {
        ...baseHeaders,
        'Set-Cookie': clearUserSessionCookie(request),
      },
    });
  }
};
