import { requireAdminMutation } from '../../_adminAuth.js';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-CSRF-Token',
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...corsHeaders },
  });
}

export const onRequest = async (context) => {
  const { request, env } = context;
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  const auth = await requireAdminMutation(request, env);
  if (!auth.authorized) return auth.response;

  if (!env?.DB) {
    return json({ error: 'D1 database unavailable' }, 500);
  }

  try {
    const { results } = await env.DB.prepare(
      'SELECT auth_provider, favorite_team_ids, favorite_player_ids, last_login, created_at FROM users WHERE is_blocked = 0'
    ).all();

    const rows = results || [];
    const now = Date.now();
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;

    let googleUsers = 0;
    let activeLast7d = 0;
    const teamCounts = new Map();
    const playerCounts = new Map();

    for (const row of rows) {
      if (row.auth_provider === 'google') googleUsers += 1;
      if (row.last_login) {
        const ms = new Date(row.last_login).getTime();
        if (Number.isFinite(ms) && now - ms <= sevenDaysMs) activeLast7d += 1;
      }

      try {
        const teams = JSON.parse(row.favorite_team_ids || '[]');
        if (Array.isArray(teams)) {
          for (const t of teams) {
            const key = String(t).trim();
            if (key) teamCounts.set(key, (teamCounts.get(key) || 0) + 1);
          }
        }
      } catch {
        // ignore malformed JSON
      }

      try {
        const players = JSON.parse(row.favorite_player_ids || '[]');
        if (Array.isArray(players)) {
          for (const p of players) {
            const key = String(p).trim();
            if (key) playerCounts.set(key, (playerCounts.get(key) || 0) + 1);
          }
        }
      } catch {
        // ignore malformed JSON
      }
    }

    const favoriteTeams = Array.from(teamCounts.entries())
      .map(([teamId, count]) => ({ teamId, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 15);

    const topFollowedPlayers = Array.from(playerCounts.entries())
      .map(([playerId, count]) => ({ playerId, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 15);

    return json({
      success: true,
      totalUsers: rows.length,
      googleUsers,
      activeLast7d,
      favoriteTeams,
      topFollowedPlayers,
    });
  } catch (error) {
    console.error('Fan insights error:', error);
    return json({ error: error?.message || 'Internal server error' }, 500);
  }
};
