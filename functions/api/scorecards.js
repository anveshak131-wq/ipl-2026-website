/**
 * Cloudflare Pages Function for scorecards API base route
 * Handles GET (list all) and POST (create new) operations
 * Individual scorecard operations are handled by [id].js
 */
import { requireAdminMutation } from '../_adminAuth.js';
import {
  getScorecardTimestamp,
  listScorecards,
  normalizeLeague,
  purgeScorecardCaches,
  upsertScorecardInD1,
} from './_scorecardsStore.js';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

const CACHE_TTL_SECONDS = 30;

// Helper: generate unique ID
function generateId() {
  return `scorecard_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

export async function onRequest(context) {
  const { request, env } = context;

  // Handle OPTIONS preflight
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  try {
    const url = new URL(request.url);
    const hasAuth = Boolean(request.headers.get('authorization') || request.headers.get('Authorization'));
    const bypassCache = request.headers.get('cache-control')?.includes('no-cache') || url.searchParams.get('nocache') === '1';
    const shouldCache = request.method === 'GET' && !hasAuth && !bypassCache;
    const cache = shouldCache && typeof caches !== 'undefined' ? caches.default : null;
    const cacheKey = cache ? new Request(request.url, request) : null;

    if (cache && cacheKey) {
      const cached = await cache.match(cacheKey);
      if (cached) return cached;
    }

    const maybeCache = (response) => {
      if (cache && cacheKey && response && response.ok) {
        response.headers.set('Cache-Control', `public, max-age=${CACHE_TTL_SECONDS}`);
        if (context.waitUntil) {
          context.waitUntil(cache.put(cacheKey, response.clone()));
        } else {
          cache.put(cacheKey, response.clone());
        }
      }
      return response;
    };

    const isMatchQuery = url.searchParams.has('matchId');
    const matchId = url.searchParams.get('matchId');
    const leagueParam = normalizeLeague(url.searchParams.get('league'));

    // GET scorecard(s) (D1 primary + KV fallback, Edge Cached for 30s)
    if (request.method === 'GET') {
      if (isMatchQuery && matchId) {
        const scorecards = await listScorecards(env, { matchId, league: leagueParam });
        scorecards.sort((a, b) => getScorecardTimestamp(b) - getScorecardTimestamp(a));

        return maybeCache(
          new Response(JSON.stringify(scorecards), {
            status: 200,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          })
        );
      } else {
        const scorecards = await listScorecards(env, { league: leagueParam });
        scorecards.sort((a, b) => getScorecardTimestamp(b) - getScorecardTimestamp(a));

        return maybeCache(
          new Response(JSON.stringify(scorecards), {
            status: 200,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          })
        );
      }
    }

    // POST new scorecard
    if (request.method === 'POST') {
      const auth = await requireAdminMutation(request, env, ['super_admin', 'admin']);
      if (!auth.authorized) {
        return auth.response;
      }

      const data = await request.json();
      
      // Validate required fields
      if (!data.matchId || !data.league || !data.matchInfo || !data.innings) {
        return new Response(JSON.stringify({ error: 'Missing required fields' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }

      const scorecardId = generateId();
      const scorecard = {
        id: scorecardId,
        ...data,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        draft: true // Default to draft mode
      };

      const savedToD1 = await upsertScorecardInD1(env, scorecard);
      if (!savedToD1 && env.IPL_CACHE) {
        await env.IPL_CACHE.put(
          `scorecard_${scorecardId}`,
          JSON.stringify(scorecard)
        );
      }

      await purgeScorecardCaches(request, scorecard);

      return new Response(JSON.stringify(scorecard), {
        status: 201,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // Method not allowed
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('Scorecard API error:', error);
    return new Response(JSON.stringify({ error: 'Internal server error', details: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
}
