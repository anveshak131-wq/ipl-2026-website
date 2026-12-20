export const onRequest = async (context) => {
  const { request, env } = context;
  const { searchParams } = new URL(request.url);
  const method = request.method;

  try {
    // GET current match live score (public, Edge Cached for 5s)
    if (method === 'GET') {
      const matchId = searchParams.get('matchId') || 'current';
      const cache = typeof caches !== 'undefined' ? caches.default : null;
      const cacheKey = cache ? new Request(request.url, { method: 'GET' }) : null;
      const bypassCache = request.headers.get('cache-control')?.includes('no-cache');

      if (cache && cacheKey && !bypassCache) {
        const cached = await cache.match(cacheKey);
        if (cached) return cached;
      }

      let liveScore = null;
      if (env.DB) {
        try {
          const row = await env.DB.prepare('SELECT payload FROM live_scores WHERE match_id = ?').bind(matchId).first();
          if (row?.payload) liveScore = row.payload;
        } catch {
          // fallback to KV if D1 table/binding unavailable
        }
      }
      if (!liveScore && env.SPORTS_KV) {
        liveScore = await env.SPORTS_KV.get(`live:${matchId}`);
      }

      if (!liveScore) {
        return new Response(
          JSON.stringify({
            matchId,
            team1: { name: 'RCB', runs: 0, wickets: 0, overs: 0 },
            team2: { name: 'CSK', runs: 0, wickets: 0, overs: 0 },
            currentBatter: { name: '', runs: 0, balls: 0 },
            currentBowler: { name: '', runs: 0, balls: 0 },
            commentary: [],
            status: 'Not Started',
            lastUpdated: new Date().toISOString(),
            toss: null, // Include toss field
            // New fields for IPL rules
            strategicTimeout: {
              team1: { used: 0, remaining: 2 },
              team2: { used: 0, remaining: 2 },
              currentTimeout: null,
            },
            drsReviews: {
              team1: { used: 0, remaining: 2, successful: 0 },
              team2: { used: 0, remaining: 2, successful: 0 },
            },
            impactPlayer: {
              team1: null,
              team2: null,
            },
            superOver: null,
            ballChanged: false,
            isEveningMatch: false,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      const res = new Response(JSON.stringify(JSON.parse(liveScore)), {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'public, max-age=5, s-maxage=5, stale-while-revalidate=10',
        },
      });
      if (cache && cacheKey && !bypassCache) {
        if (context.waitUntil) context.waitUntil(cache.put(cacheKey, res.clone()));
        else cache.put(cacheKey, res.clone());
      }
      return res;
    }

    // POST update live score (admin only)
    if (method === 'POST') {
      const token = request.headers.get('Authorization')?.replace('Bearer ', '');
      if (!token) {
        return new Response(
          JSON.stringify({ error: 'Unauthorized' }),
          { status: 401, headers: { 'Content-Type': 'application/json' } }
        );
      }

      const tokenValue = await env.SPORTS_KV.get(`token:${token}`);
      if (!tokenValue) {
        return new Response(
          JSON.stringify({ error: 'Invalid token' }),
          { status: 401, headers: { 'Content-Type': 'application/json' } }
        );
      }

      // tokenValue may be a plain email (from /api/auth) or JSON (from /api/admin/setup)
      let email = tokenValue;
      if (tokenValue.trim().startsWith('{')) {
        try {
          const parsed = JSON.parse(tokenValue);
          if (parsed && typeof parsed.email === 'string') {
            email = parsed.email;
          }
        } catch {
          // fall back to using tokenValue directly
        }
      }

      const userData = await env.SPORTS_KV.get(`user:${email}`);
      if (!userData) {
        return new Response(
          JSON.stringify({ error: 'User not found' }),
          { status: 401, headers: { 'Content-Type': 'application/json' } }
        );
      }

      const user = JSON.parse(userData);

      // Check if user is admin or super_admin
      if (user.role !== 'admin' && user.role !== 'super_admin') {
        return new Response(
          JSON.stringify({ error: 'Forbidden' }),
          { status: 403, headers: { 'Content-Type': 'application/json' } }
        );
      }

      const { matchId = 'current', scoreUpdate } = await request.json();

      // Get current score from D1 (with KV fallback) or create new
      let existingRaw = null;
      if (env.DB) {
        try {
          const row = await env.DB.prepare('SELECT payload FROM live_scores WHERE match_id = ?').bind(matchId).first();
          if (row?.payload) existingRaw = row.payload;
        } catch {
          // ignore
        }
      }
      if (!existingRaw && env.SPORTS_KV) {
        existingRaw = await env.SPORTS_KV.get(`live:${matchId}`);
      }

      let liveScore = JSON.parse(
        existingRaw ||
          JSON.stringify({
            matchId,
            team1: { name: 'RCB', runs: 0, wickets: 0, overs: 0 },
            team2: { name: 'CSK', runs: 0, wickets: 0, overs: 0 },
            currentBatter: { name: '', runs: 0, balls: 0 },
            currentBowler: { name: '', runs: 0, balls: 0 },
            commentary: [],
            status: 'Live',
            lastUpdated: new Date().toISOString(),
            toss: null, // Include toss field
            // New fields for IPL rules
            strategicTimeout: {
              team1: { used: 0, remaining: 2 },
              team2: { used: 0, remaining: 2 },
              currentTimeout: null,
            },
            drsReviews: {
              team1: { used: 0, remaining: 2, successful: 0 },
              team2: { used: 0, remaining: 2, successful: 0 },
            },
            impactPlayer: {
              team1: null,
              team2: null,
            },
            superOver: null,
            ballChanged: false,
            isEveningMatch: false,
          })
      );

      // Update with new data
      const nowIso = new Date().toISOString();
      liveScore = { ...liveScore, ...scoreUpdate, lastUpdated: nowIso };
      const serialized = JSON.stringify(liveScore);

      // Store updated score in Cloudflare D1 (100k writes/day free), fallback to KV
      if (env.DB) {
        await env.DB.prepare(
          'INSERT INTO live_scores (match_id, payload, updated_at) VALUES (?, ?, ?) ON CONFLICT(match_id) DO UPDATE SET payload = excluded.payload, updated_at = excluded.updated_at'
        )
          .bind(matchId, serialized, nowIso)
          .run();
      } else if (env.SPORTS_KV) {
        await env.SPORTS_KV.put(`live:${matchId}`, serialized, {
          expirationTtl: 604800, // 7 days
        });
      }

      // Immediately purge Edge Cache for this matchId so fans get the new score instantly
      if (typeof caches !== 'undefined') {
        const publicUrl = new URL(request.url);
        publicUrl.searchParams.set('matchId', matchId);
        const purgeReq = new Request(publicUrl.toString(), { method: 'GET' });
        if (context.waitUntil) context.waitUntil(caches.default.delete(purgeReq));
        else await caches.default.delete(purgeReq);
      }

      return new Response(JSON.stringify({ success: true, liveScore }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return new Response(
      JSON.stringify({ error: 'Not found' }),
      { status: 404, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Live score error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
};
