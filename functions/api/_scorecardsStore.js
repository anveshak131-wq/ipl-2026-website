/**
 * Shared D1 + Edge Cache store for match scorecards.
 * Primary storage: Cloudflare D1 (`scorecards` table in `env.DB`).
 * Legacy fallback: Cloudflare KV (`env.IPL_CACHE` `scorecard_*` keys), with automatic one-time backfill to D1.
 */

const IPL_TEAM_IDS = new Set(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '16', '17', '18', '19', '20']);
const WPL_TEAM_IDS = new Set(['11', '12', '13', '14', '15']);

export function normalizeLeague(value) {
  return value === 'ipl' || value === 'wpl' ? value : null;
}

export function inferLeagueFromScorecard(scorecard) {
  const explicit = normalizeLeague(scorecard?.league);

  const team1Id = String(scorecard?.matchInfo?.team1?.id ?? scorecard?.matchInfo?.team1Id ?? '');
  const team2Id = String(scorecard?.matchInfo?.team2?.id ?? scorecard?.matchInfo?.team2Id ?? '');

  let teamBased = null;
  if (WPL_TEAM_IDS.has(team1Id) || WPL_TEAM_IDS.has(team2Id)) teamBased = 'wpl';
  if (IPL_TEAM_IDS.has(team1Id) || IPL_TEAM_IDS.has(team2Id)) teamBased = teamBased || 'ipl';

  if (explicit && teamBased && explicit !== teamBased) return teamBased;
  if (explicit) return explicit;
  if (teamBased) return teamBased;

  const team1Name = String(scorecard?.matchInfo?.team1?.name || '').toLowerCase();
  const team2Name = String(scorecard?.matchInfo?.team2?.name || '').toLowerCase();
  if (team1Name.includes('(wpl)') || team2Name.includes('(wpl)')) return 'wpl';

  const matchId = String(scorecard?.matchId || scorecard?.matchInfo?.matchId || '').toLowerCase();
  if (matchId.includes('wpl')) return 'wpl';

  return 'ipl';
}

export function getScorecardTimestamp(scorecard) {
  const raw =
    scorecard?.updatedAt ||
    scorecard?.publishedAt ||
    scorecard?.createdAt ||
    scorecard?.matchInfo?.date;
  const ms = raw ? new Date(raw).getTime() : 0;
  return Number.isFinite(ms) ? ms : 0;
}

export async function upsertScorecardInD1(env, scorecard) {
  if (!env?.DB || !scorecard?.id) return false;
  const league = inferLeagueFromScorecard(scorecard);
  const draftInt = scorecard.draft === false ? 0 : 1;
  const updatedAt = scorecard.updatedAt || new Date().toISOString();
  const matchId = String(scorecard.matchId || scorecard.matchInfo?.matchId || scorecard.id);
  await env.DB.prepare(
    `INSERT INTO scorecards (id, match_id, league, draft, payload, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       match_id = excluded.match_id,
       league = excluded.league,
       draft = excluded.draft,
       payload = excluded.payload,
       updated_at = excluded.updated_at`
  )
    .bind(String(scorecard.id), matchId, league, draftInt, JSON.stringify(scorecard), updatedAt)
    .run();
  return true;
}

async function backfillKvScorecardsToD1(env) {
  if (!env?.DB || !env?.IPL_CACHE) return [];
  const results = [];
  let cursor = undefined;
  do {
    const list = await env.IPL_CACHE.list({ prefix: 'scorecard_', cursor });
    for (const item of list.keys) {
      try {
        const raw = await env.IPL_CACHE.get(item.name);
        if (!raw) continue;
        const parsed = JSON.parse(raw);
        if (parsed && parsed.id) {
          await upsertScorecardInD1(env, parsed);
          results.push(parsed);
        }
      } catch {
        // skip malformed KV entries
      }
    }
    cursor = list.list_complete ? undefined : list.cursor;
  } while (cursor);
  return results;
}

export async function getScorecardById(env, scorecardId) {
  if (env?.DB) {
    try {
      const row = await env.DB.prepare('SELECT payload FROM scorecards WHERE id = ?')
        .bind(scorecardId)
        .first();
      if (row?.payload) return JSON.parse(row.payload);
    } catch {
      // fall back to KV if D1 table unavailable
    }
  }

  if (env?.IPL_CACHE) {
    const raw = await env.IPL_CACHE.get(`scorecard_${scorecardId}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (env?.DB) {
        try {
          await upsertScorecardInD1(env, parsed);
        } catch {
          // ignore lazy backfill errors
        }
      }
      return parsed;
    }
  }

  return null;
}

export async function listScorecards(env, { matchId = null, league = null } = {}) {
  if (env?.DB) {
    try {
      let stmt;
      if (matchId && league) {
        stmt = env.DB.prepare(
          'SELECT payload FROM scorecards WHERE match_id = ? AND league = ? ORDER BY updated_at DESC'
        ).bind(matchId, league);
      } else if (matchId) {
        stmt = env.DB.prepare(
          'SELECT payload FROM scorecards WHERE match_id = ? ORDER BY updated_at DESC'
        ).bind(matchId);
      } else if (league) {
        stmt = env.DB.prepare(
          'SELECT payload FROM scorecards WHERE league = ? ORDER BY updated_at DESC'
        ).bind(league);
      } else {
        stmt = env.DB.prepare('SELECT payload FROM scorecards ORDER BY updated_at DESC');
      }

      const { results } = await stmt.all();
      if (results && results.length > 0) {
        return results.map((r) => JSON.parse(r.payload));
      }

      // If D1 table is completely empty, backfill once from legacy KV
      const countRow = await env.DB.prepare('SELECT COUNT(*) AS cnt FROM scorecards').first();
      if ((countRow?.cnt ?? 0) === 0 && env?.IPL_CACHE) {
        let backfilled = await backfillKvScorecardsToD1(env);
        if (matchId) backfilled = backfilled.filter((sc) => sc.matchId === matchId);
        if (league) backfilled = backfilled.filter((sc) => inferLeagueFromScorecard(sc) === league);
        backfilled.sort((a, b) => getScorecardTimestamp(b) - getScorecardTimestamp(a));
        return backfilled;
      }

      return [];
    } catch {
      // fall back to KV if D1 query fails
    }
  }

  if (!env?.IPL_CACHE) return [];
  const scorecards = [];
  let cursor = undefined;
  do {
    const list = await env.IPL_CACHE.list({ prefix: 'scorecard_', cursor });
    for (const item of list.keys) {
      const raw = await env.IPL_CACHE.get(item.name);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (matchId && parsed.matchId !== matchId) continue;
      if (league && inferLeagueFromScorecard(parsed) !== league) continue;
      scorecards.push(parsed);
    }
    cursor = list.list_complete ? undefined : list.cursor;
  } while (cursor);

  scorecards.sort((a, b) => getScorecardTimestamp(b) - getScorecardTimestamp(a));
  return scorecards;
}

export async function deleteScorecardById(env, scorecardId) {
  if (env?.DB) {
    try {
      await env.DB.prepare('DELETE FROM scorecards WHERE id = ?').bind(scorecardId).run();
    } catch {
      // ignore D1 error
    }
  }
  if (env?.IPL_CACHE) {
    await env.IPL_CACHE.delete(`scorecard_${scorecardId}`).catch(() => {});
  }
}

export async function purgeScorecardCaches(request, scorecard) {
  const cache = typeof caches !== 'undefined' ? caches.default : null;
  if (!cache) return;

  const origin = new URL(request.url).origin;
  const league = inferLeagueFromScorecard(scorecard);
  const matchId = scorecard?.matchId ? encodeURIComponent(scorecard.matchId) : '';
  const id = scorecard?.id ? encodeURIComponent(scorecard.id) : '';

  const urls = [
    `${origin}/api/scorecards`,
    `${origin}/api/scorecards?league=${league}`,
  ];
  if (matchId) {
    urls.push(`${origin}/api/scorecards?matchId=${matchId}`);
    urls.push(`${origin}/api/scorecards?matchId=${matchId}&league=${league}`);
  }
  if (id) {
    urls.push(`${origin}/api/scorecards/${id}`);
  }

  await Promise.all(
    urls.map((u) => cache.delete(new Request(u, { method: 'GET' })).catch(() => false))
  );
}
