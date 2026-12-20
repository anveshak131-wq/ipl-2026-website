/**
 * Cloudflare Pages Function for individual scorecard operations
 * Handles GET, PUT, DELETE for specific scorecard by ID
 */

import { appendAdminAuditLog } from '../_adminActivity.js';
import { validateScorecardForPublish } from '../_scorecardValidation.js';
import { requireAdminMutation } from '../../_adminAuth.js';
import {
  deleteScorecardById,
  getScorecardById,
  purgeScorecardCaches,
  upsertScorecardInD1,
} from '../_scorecardsStore.js';

const CACHE_TTL_SECONDS = 30;

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export async function onRequest(context) {
  const { request, env, params } = context;
  const scorecardId = params.id;

  // Handle OPTIONS preflight
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  try {
    const url = new URL(request.url);

    // GET specific scorecard (Edge Cached for 30s on public requests)
    if (request.method === 'GET') {
      const hasAuth = Boolean(request.headers.get('authorization') || request.headers.get('Authorization'));
      const bypassCache = request.headers.get('cache-control')?.includes('no-cache') || url.searchParams.get('nocache') === '1';
      const shouldCache = !hasAuth && !bypassCache;
      const cache = shouldCache && typeof caches !== 'undefined' ? caches.default : null;
      const cacheKey = cache ? new Request(request.url, { method: 'GET' }) : null;

      if (cache && cacheKey) {
        const cached = await cache.match(cacheKey);
        if (cached) return cached;
      }

      const scorecard = await getScorecardById(env, scorecardId);
      if (!scorecard) {
        return new Response(JSON.stringify({ error: 'Scorecard not found' }), {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }

      const response = new Response(JSON.stringify(scorecard), {
        status: 200,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
          ...(shouldCache ? { 'Cache-Control': `public, max-age=${CACHE_TTL_SECONDS}` } : {}),
        },
      });
      if (cache && cacheKey) {
        if (context.waitUntil) context.waitUntil(cache.put(cacheKey, response.clone()));
        else cache.put(cacheKey, response.clone());
      }
      return response;
    }

    // PUT update scorecard
    if (request.method === 'PUT') {
      const auth = await requireAdminMutation(request, env, ['super_admin', 'admin']);
      if (!auth.authorized) {
        return auth.response;
      }

      const existingScorecard = await getScorecardById(env, scorecardId);
      if (!existingScorecard) {
        return new Response(JSON.stringify({ error: 'Scorecard not found' }), {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }

      const rawUpdateData = await request.json();
      const validationOverride =
        rawUpdateData?.validationOverride === true ||
        url.searchParams.get('validationOverride') === '1';
      const expectedUpdatedAt = rawUpdateData?.expectedUpdatedAt;
      const forceOverwrite = rawUpdateData?.forceOverwrite === true;
      const {
        validationOverride: _validationOverride,
        expectedUpdatedAt: _expectedUpdatedAt,
        forceOverwrite: _forceOverwrite,
        ...updateData
      } = rawUpdateData;

      if (
        expectedUpdatedAt &&
        existingScorecard.updatedAt &&
        expectedUpdatedAt !== existingScorecard.updatedAt &&
        !forceOverwrite
      ) {
        return new Response(
          JSON.stringify({
            error: 'Scorecard was updated elsewhere (e.g. Live Score or another admin). Reload before saving or force overwrite.',
            conflict: true,
            latestUpdatedAt: existingScorecard.updatedAt,
          }),
          {
            status: 409,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }
      
      const updatedScorecard = {
        ...existingScorecard,
        ...updateData,
        id: scorecardId, // Preserve original ID
        updatedAt: new Date().toISOString()
      };

      if (existingScorecard.draft !== false && updatedScorecard.draft === false) {
        const validation = await validateScorecardForPublish(updatedScorecard, env, {
          currentScorecardId: scorecardId,
        });

        if (validation.errors.length > 0) {
          return new Response(JSON.stringify({
            error: 'Scorecard cannot be published',
            validation,
          }), {
            status: 422,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          });
        }

        if (validation.warnings.length > 0 && !validationOverride) {
          return new Response(JSON.stringify({
            error: 'Publish validation warnings',
            validation,
          }), {
            status: 409,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          });
        }
      }

      const savedToD1 = await upsertScorecardInD1(env, updatedScorecard);
      if (!savedToD1 && env.IPL_CACHE) {
        await env.IPL_CACHE.put(
          `scorecard_${scorecardId}`,
          JSON.stringify(updatedScorecard)
        );
      }

      await purgeScorecardCaches(request, updatedScorecard);

      if (existingScorecard.draft !== false && updatedScorecard.draft === false) {
        await appendAdminAuditLog(request, env, {
          action: 'publish_scorecard',
          details: `Published scorecard for match ${updatedScorecard.matchId || scorecardId}`,
          entityType: 'scorecard',
          entityId: scorecardId,
        });
      } else {
        await appendAdminAuditLog(request, env, {
          action: 'update_scorecard',
          details: `Updated scorecard for match ${updatedScorecard.matchId || scorecardId}`,
          entityType: 'scorecard',
          entityId: scorecardId,
        });
      }

      return new Response(JSON.stringify(updatedScorecard), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // DELETE scorecard
    if (request.method === 'DELETE') {
      const auth = await requireAdminMutation(request, env, ['super_admin', 'admin']);
      if (!auth.authorized) {
        return auth.response;
      }

      const existingScorecard = await getScorecardById(env, scorecardId);
      if (!existingScorecard) {
        return new Response(JSON.stringify({ error: 'Scorecard not found' }), {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }

      await deleteScorecardById(env, scorecardId);
      await purgeScorecardCaches(request, existingScorecard);

      return new Response(JSON.stringify({ message: 'Scorecard deleted successfully' }), {
        status: 200,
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
