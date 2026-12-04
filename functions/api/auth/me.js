import { resolveAuthSession, toPublicUser } from '../../_userAuth.js';

export const onRequest = async (context) => {
  const { request, env } = context;

  const headers = {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
  };

  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers });
  }

  if (request.method !== 'GET') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405, headers });
  }

  try {
    const session = await resolveAuthSession(request, env || {});
    if (!session || session.user?.isBlocked) {
      return new Response(
        JSON.stringify({
          authenticated: false,
          user: null,
          profile: null,
        }),
        { status: 200, headers },
      );
    }

    const publicProfile = toPublicUser(session.user);
    return new Response(
      JSON.stringify({
        authenticated: true,
        token: session.token,
        provider: session.provider,
        user: publicProfile,
        profile: publicProfile,
      }),
      { status: 200, headers },
    );
  } catch (error) {
    console.error('Auth /me error:', error);
    return new Response(JSON.stringify({ authenticated: false, user: null, profile: null }), {
      status: 200,
      headers,
    });
  }
};
