import { resolveAuthSession, toPublicUser, upsertUser } from '../_userAuth.js';

export const onRequest = async (context) => {
  const { request, env } = context;
  const method = request.method;

  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, PUT, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };

  if (method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  if (method !== 'GET' && method !== 'PUT') {
    return new Response(
      JSON.stringify({ error: 'Method not allowed' }),
      { status: 405, headers: { 'Content-Type': 'application/json', ...corsHeaders } },
    );
  }

  try {
    const session = await resolveAuthSession(request, env || {});
    if (!session) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { 'Content-Type': 'application/json', ...corsHeaders } },
      );
    }

    if (session.user.isBlocked) {
      return new Response(
        JSON.stringify({ error: 'Account blocked' }),
        { status: 403, headers: { 'Content-Type': 'application/json', ...corsHeaders } },
      );
    }

    if (method === 'GET') {
      return new Response(
        JSON.stringify({ profile: toPublicUser(session.user) }),
        { status: 200, headers: { 'Content-Type': 'application/json', ...corsHeaders } },
      );
    }

    let body = {};
    try {
      body = await request.json();
    } catch {
      body = {};
    }

    const updatedInput = { ...session.user };

    if (typeof body.displayName === 'string') {
      const trimmed = body.displayName.trim();
      if (trimmed) {
        updatedInput.displayName = trimmed.slice(0, 80);
      }
    }

    if (Array.isArray(body.favoriteTeamIds)) {
      updatedInput.favoriteTeamIds = body.favoriteTeamIds.map((v) => String(v));
    }

    if (Array.isArray(body.favoritePlayerIds)) {
      updatedInput.favoritePlayerIds = body.favoritePlayerIds.map((v) => String(v));
    }

    const savedUser = await upsertUser(env || {}, updatedInput);

    return new Response(
      JSON.stringify({ profile: toPublicUser(savedUser) }),
      { status: 200, headers: { 'Content-Type': 'application/json', ...corsHeaders } },
    );
  } catch (error) {
    console.error('Profile error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { 'Content-Type': 'application/json', ...corsHeaders } },
    );
  }
};
