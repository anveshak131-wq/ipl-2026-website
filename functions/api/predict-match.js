import { predictPreMatchInsight, resolveVenueProfile } from '../../src/lib/scorePredictor.ts';

export const onRequest = async (context) => {
  const { request, env } = context;
  const url = new URL(request.url);
  const headers = {
    'Content-Type': 'application/json',
    'Cache-Control': 'public, max-age=60',
  };

  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers });
  }

  try {
    let matchId = url.searchParams.get('matchId') || '';
    let venueName = url.searchParams.get('venue') || '';

    if (request.method === 'POST') {
      const body = await request.json().catch(() => ({}));
      if (body.matchId) matchId = String(body.matchId);
      if (body.venue) venueName = String(body.venue);
    }

    const kv = env?.IPL_CACHE || env?.SPORTS_KV || null;
    const matchesRaw = kv ? await kv.get('matches', 'json').catch(() => []) : [];
    const matches = Array.isArray(matchesRaw) ? matchesRaw : [];

    if (matchId) {
      const targetMatch = matches.find((m) => String(m.id) === String(matchId));
      if (!targetMatch) {
        return new Response(JSON.stringify({ error: 'Match not found' }), { status: 404, headers });
      }
      const insight = predictPreMatchInsight({ match: targetMatch, allMatches: matches });
      return new Response(JSON.stringify({ success: true, matchId, insight }), { status: 200, headers });
    }

    const venueProfile = resolveVenueProfile(venueName);
    return new Response(JSON.stringify({ success: true, venueProfile }), { status: 200, headers });
  } catch (error) {
    console.error('Predict-match API error:', error);
    return new Response(JSON.stringify({ error: 'Failed to calculate match prediction' }), {
      status: 500,
      headers,
    });
  }
};
