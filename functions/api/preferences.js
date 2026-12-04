import { resolveAuthSession, upsertUser } from '../_userAuth.js';

export const onRequest = async (context) => {
  const { request, env } = context;
  const method = request.method;

  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, PUT, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };

  if (method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  try {
    const session = await resolveAuthSession(request, env || {});
    if (!session) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { 'Content-Type': 'application/json', ...corsHeaders } },
      );
    }

    const user = session.user;

    if (method === 'GET') {
      return new Response(
        JSON.stringify({
          email: user.email,
          name: user.name,
          termsAccepted: user.termsAccepted || false,
          termsAcceptedDate: user.termsAcceptedDate || null,
          emailNotificationsEnabled: user.emailNotificationsEnabled !== false,
          favoriteTeamIds: user.favoriteTeamIds || [],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json', ...corsHeaders } },
      );
    }

    if (method === 'PUT') {
      const body = await request.json().catch(() => ({}));
      const { termsAccepted, emailNotificationsEnabled, favoriteTeamIds } = body || {};

      const updatedInput = { ...user };

      if (typeof termsAccepted === 'boolean') {
        updatedInput.termsAccepted = termsAccepted;
        if (termsAccepted) {
          updatedInput.termsAcceptedDate = new Date().toISOString();
        }
      }

      if (typeof emailNotificationsEnabled === 'boolean') {
        updatedInput.emailNotificationsEnabled = emailNotificationsEnabled;
      }

      if (Array.isArray(favoriteTeamIds)) {
        updatedInput.favoriteTeamIds = favoriteTeamIds.map((v) => String(v));
      }

      const saved = await upsertUser(env || {}, updatedInput);

      return new Response(
        JSON.stringify({
          success: true,
          message: 'Preferences updated',
          user: {
            email: saved.email,
            name: saved.name,
            termsAccepted: saved.termsAccepted,
            termsAcceptedDate: saved.termsAcceptedDate,
            emailNotificationsEnabled: saved.emailNotificationsEnabled,
            favoriteTeamIds: saved.favoriteTeamIds,
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json', ...corsHeaders } },
      );
    }

    return new Response(
      JSON.stringify({ error: 'Method not allowed' }),
      { status: 405, headers: { 'Content-Type': 'application/json', ...corsHeaders } },
    );
  } catch (error) {
    console.error('Preferences error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error', details: error.message }),
      { status: 500, headers: { 'Content-Type': 'application/json', ...corsHeaders } },
    );
  }
};
