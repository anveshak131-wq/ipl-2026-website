// Cloudflare Pages Function for Matches API (IPL & WPL Isolated)
import { requireAdminMutation } from '../_adminAuth.js';

const DEFAULT_WPL_2027_MATCHES = [
  { id: 'wpl-2027-m01', matchNumber: 1, dayNumber: 1, dayOfWeek: 'Thu', date: '2027-01-14', displayDate: '14 Jan 2027', time: '7:30 PM', homeTeam: 'Royal Challengers Bengaluru', homeTeamId: '14', homeShort: 'RCB', awayTeam: 'Mumbai Indians', awayTeamId: '13', awayShort: 'MI', venue: 'Vadodara', stage: 'League', status: 'upcoming', league: 'wpl' },
  { id: 'wpl-2027-m02', matchNumber: 2, dayNumber: 2, dayOfWeek: 'Fri', date: '2027-01-15', displayDate: '15 Jan 2027', time: '7:30 PM', homeTeam: 'Gujarat Giants', homeTeamId: '12', homeShort: 'GG', awayTeam: 'UP Warriorz', awayTeamId: '15', awayShort: 'UPW', venue: 'Vadodara', stage: 'League', status: 'upcoming', league: 'wpl' },
  { id: 'wpl-2027-m03', matchNumber: 3, dayNumber: 3, dayOfWeek: 'Sat', date: '2027-01-16', displayDate: '16 Jan 2027', time: '7:30 PM', homeTeam: 'Delhi Capitals', homeTeamId: '11', homeShort: 'DC', awayTeam: 'Royal Challengers Bengaluru', awayTeamId: '14', awayShort: 'RCB', venue: 'Vadodara', stage: 'League', status: 'upcoming', league: 'wpl' },
  { id: 'wpl-2027-m04', matchNumber: 4, dayNumber: 4, dayOfWeek: 'Sun', date: '2027-01-17', displayDate: '17 Jan 2027', time: '7:30 PM', homeTeam: 'UP Warriorz', homeTeamId: '15', homeShort: 'UPW', awayTeam: 'Mumbai Indians', awayTeamId: '13', awayShort: 'MI', venue: 'Vadodara', stage: 'League', status: 'upcoming', league: 'wpl' },
  { id: 'wpl-2027-m05', matchNumber: 5, dayNumber: 5, dayOfWeek: 'Mon', date: '2027-01-18', displayDate: '18 Jan 2027', time: '7:30 PM', homeTeam: 'Gujarat Giants', homeTeamId: '12', homeShort: 'GG', awayTeam: 'Delhi Capitals', awayTeamId: '11', awayShort: 'DC', venue: 'Vadodara', stage: 'League', status: 'upcoming', league: 'wpl' },
  { id: 'wpl-2027-m06', matchNumber: 6, dayNumber: 6, dayOfWeek: 'Tue', date: '2027-01-19', displayDate: '19 Jan 2027', time: '7:30 PM', homeTeam: 'Royal Challengers Bengaluru', homeTeamId: '14', homeShort: 'RCB', awayTeam: 'UP Warriorz', awayTeamId: '15', awayShort: 'UPW', venue: 'Vadodara', stage: 'League', status: 'upcoming', league: 'wpl' },
  { id: 'wpl-2027-m07', matchNumber: 7, dayNumber: 7, dayOfWeek: 'Wed', date: '2027-01-20', displayDate: '20 Jan 2027', time: '7:30 PM', homeTeam: 'Gujarat Giants', homeTeamId: '12', homeShort: 'GG', awayTeam: 'Mumbai Indians', awayTeamId: '13', awayShort: 'MI', venue: 'Vadodara', stage: 'League', status: 'upcoming', league: 'wpl' },
  { id: 'wpl-2027-m08', matchNumber: 8, dayNumber: 8, dayOfWeek: 'Thu', date: '2027-01-21', displayDate: '21 Jan 2027', time: '7:30 PM', homeTeam: 'UP Warriorz', homeTeamId: '15', homeShort: 'UPW', awayTeam: 'Delhi Capitals', awayTeamId: '11', awayShort: 'DC', venue: 'Vadodara', stage: 'League', status: 'upcoming', league: 'wpl' },
  { id: 'wpl-2027-m09', matchNumber: 9, dayNumber: 9, dayOfWeek: 'Fri', date: '2027-01-22', displayDate: '22 Jan 2027', time: '7:30 PM', homeTeam: 'Gujarat Giants', homeTeamId: '12', homeShort: 'GG', awayTeam: 'Royal Challengers Bengaluru', awayTeamId: '14', awayShort: 'RCB', venue: 'Vadodara', stage: 'League', status: 'upcoming', league: 'wpl' },
  { id: 'wpl-2027-m10', matchNumber: 10, dayNumber: 10, dayOfWeek: 'Sat', date: '2027-01-23', displayDate: '23 Jan 2027', time: '7:30 PM', homeTeam: 'Delhi Capitals', homeTeamId: '11', homeShort: 'DC', awayTeam: 'Mumbai Indians', awayTeamId: '13', awayShort: 'MI', venue: 'Vadodara', stage: 'League', status: 'upcoming', league: 'wpl' },
  { id: 'wpl-2027-m11', matchNumber: 11, dayNumber: 11, dayOfWeek: 'Sun', date: '2027-01-24', displayDate: '24 Jan 2027', time: '7:30 PM', homeTeam: 'UP Warriorz', homeTeamId: '15', homeShort: 'UPW', awayTeam: 'Gujarat Giants', awayTeamId: '12', awayShort: 'GG', venue: 'Vadodara', stage: 'League', status: 'upcoming', league: 'wpl' },
  { id: 'wpl-2027-m12', matchNumber: 12, dayNumber: 13, dayOfWeek: 'Tue', date: '2027-01-26', displayDate: '26 Jan 2027', time: '7:30 PM', homeTeam: 'Mumbai Indians', homeTeamId: '13', homeShort: 'MI', awayTeam: 'Royal Challengers Bengaluru', awayTeamId: '14', awayShort: 'RCB', venue: 'Mumbai - CCI', stage: 'League', status: 'upcoming', league: 'wpl' },
  { id: 'wpl-2027-m13', matchNumber: 13, dayNumber: 14, dayOfWeek: 'Wed', date: '2027-01-27', displayDate: '27 Jan 2027', time: '7:30 PM', homeTeam: 'Delhi Capitals', homeTeamId: '11', homeShort: 'DC', awayTeam: 'Gujarat Giants', awayTeamId: '12', awayShort: 'GG', venue: 'Mumbai - CCI', stage: 'League', status: 'upcoming', league: 'wpl' },
  { id: 'wpl-2027-m14', matchNumber: 14, dayNumber: 15, dayOfWeek: 'Thu', date: '2027-01-28', displayDate: '28 Jan 2027', time: '7:30 PM', homeTeam: 'Mumbai Indians', homeTeamId: '13', homeShort: 'MI', awayTeam: 'UP Warriorz', awayTeamId: '15', awayShort: 'UPW', venue: 'Mumbai - CCI', stage: 'League', status: 'upcoming', league: 'wpl' },
  { id: 'wpl-2027-m15', matchNumber: 15, dayNumber: 16, dayOfWeek: 'Fri', date: '2027-01-29', displayDate: '29 Jan 2027', time: '7:30 PM', homeTeam: 'Royal Challengers Bengaluru', homeTeamId: '14', homeShort: 'RCB', awayTeam: 'Delhi Capitals', awayTeamId: '11', awayShort: 'DC', venue: 'Mumbai - CCI', stage: 'League', status: 'upcoming', league: 'wpl' },
  { id: 'wpl-2027-m16', matchNumber: 16, dayNumber: 17, dayOfWeek: 'Sat', date: '2027-01-30', displayDate: '30 Jan 2027', time: '7:30 PM', homeTeam: 'Mumbai Indians', homeTeamId: '13', homeShort: 'MI', awayTeam: 'Gujarat Giants', awayTeamId: '12', awayShort: 'GG', venue: 'Mumbai - CCI', stage: 'League', status: 'upcoming', league: 'wpl' },
  { id: 'wpl-2027-m17', matchNumber: 17, dayNumber: 18, dayOfWeek: 'Sun', date: '2027-01-31', displayDate: '31 Jan 2027', time: '7:30 PM', homeTeam: 'UP Warriorz', homeTeamId: '15', homeShort: 'UPW', awayTeam: 'Royal Challengers Bengaluru', awayTeamId: '14', awayShort: 'RCB', venue: 'Mumbai - CCI', stage: 'League', status: 'upcoming', league: 'wpl' },
  { id: 'wpl-2027-m18', matchNumber: 18, dayNumber: 19, dayOfWeek: 'Mon', date: '2027-02-01', displayDate: '01 Feb 2027', time: '7:30 PM', homeTeam: 'Mumbai Indians', homeTeamId: '13', homeShort: 'MI', awayTeam: 'Delhi Capitals', awayTeamId: '11', awayShort: 'DC', venue: 'Mumbai - CCI', stage: 'League', status: 'upcoming', league: 'wpl' },
  { id: 'wpl-2027-m19', matchNumber: 19, dayNumber: 20, dayOfWeek: 'Tue', date: '2027-02-02', displayDate: '02 Feb 2027', time: '7:30 PM', homeTeam: 'Royal Challengers Bengaluru', homeTeamId: '14', homeShort: 'RCB', awayTeam: 'Gujarat Giants', awayTeamId: '12', awayShort: 'GG', venue: 'Mumbai - CCI', stage: 'League', status: 'upcoming', league: 'wpl' },
  { id: 'wpl-2027-m20', matchNumber: 20, dayNumber: 21, dayOfWeek: 'Wed', date: '2027-02-03', displayDate: '03 Feb 2027', time: '7:30 PM', homeTeam: 'Delhi Capitals', homeTeamId: '11', homeShort: 'DC', awayTeam: 'UP Warriorz', awayTeamId: '15', awayShort: 'UPW', venue: 'Mumbai - CCI', stage: 'League', status: 'upcoming', league: 'wpl' },
  { id: 'wpl-2027-m21', matchNumber: 21, dayNumber: 23, dayOfWeek: 'Fri', date: '2027-02-05', displayDate: '05 Feb 2027', time: '7:30 PM', homeTeam: 'TBD (Eliminator Team 1)', homeTeamId: 'tbd', homeShort: 'TBD', awayTeam: 'TBD (Eliminator Team 2)', awayTeamId: 'tbd', awayShort: 'TBD', venue: 'Mumbai - CCI', stage: 'Eliminator', status: 'upcoming', league: 'wpl' },
  { id: 'wpl-2027-m22', matchNumber: 22, dayNumber: 25, dayOfWeek: 'Sun', date: '2027-02-07', displayDate: '07 Feb 2027', time: '7:30 PM', homeTeam: 'Table Topper (TBD)', homeTeamId: 'tbd', homeShort: 'TBD', awayTeam: 'Eliminator Winner (TBD)', awayTeamId: 'tbd', awayShort: 'TBD', venue: 'Mumbai - CCI', stage: 'Final', status: 'upcoming', league: 'wpl' }
];

function resolveMatchTeamLogo(shortName, name, league, providedLogo) {
  const isWpl = String(league || '').toLowerCase() === 'wpl';
  if (providedLogo && typeof providedLogo === 'string') {
    if (providedLogo.startsWith('http') || providedLogo.startsWith('data:')) return providedLogo;
    if (isWpl && /^\/logos\/wpl_(rcb|mi|dc|gg|upw)_logo_(modern|animated)\.svg$/.test(providedLogo)) return providedLogo;
    if (!isWpl && providedLogo.startsWith('/logos/') && !/^\/logos\/(rcb|mi|dc|csk|kkr|srh|rr|pbks|gt|lsg|tbd)\.svg$/i.test(providedLogo)) {
      return providedLogo;
    }
  }
  const s = `${shortName || ''} ${name || ''}`.toLowerCase();
  if (s.includes('tbd') || s.includes('table topper') || s.includes('eliminator')) return '/logos/tba_logo.svg';
  if (isWpl) {
    if (s.includes('rcb') || s.includes('royal') || s.includes('bengaluru') || s.includes('bangalore')) return '/logos/wpl_rcb_logo_modern.svg';
    if (s.includes('mi') || s.includes('mumbai')) return '/logos/wpl_mi_logo_modern.svg';
    if (s.includes('dc') || s.includes('delhi')) return '/logos/wpl_dc_logo_modern.svg';
    if (s.includes('gg') || s.includes('gujarat')) return '/logos/wpl_gg_logo_modern.svg';
    if (s.includes('upw') || s.includes('up ') || s.includes('warriorz')) return '/logos/wpl_upw_logo_modern.svg';
    return '/logos/tba_logo.svg';
  }
  if (s.includes('rcb') || s.includes('royal') || s.includes('bengaluru') || s.includes('bangalore')) return '/logos/rcb_logo_premium.svg';
  if (s.includes('mi') || s.includes('mumbai')) return '/logos/mi_logo_2026_modern.svg';
  if (s.includes('srh') || s.includes('sunrisers') || s.includes('hyderabad')) return '/logos/srh_logo_2026_modern.svg';
  if (s.includes('gt') || s.includes('gujarat')) return '/logos/gt_logo_2026_modern.svg';
  if (s.includes('pbks') || s.includes('punjab')) return '/logos/pbks_logo_2026_modern.svg';
  if (s.includes('dc') || s.includes('delhi')) return '/logos/dc_logo_2026_modern.svg';
  if (s.includes('lsg') || s.includes('lucknow')) return '/logos/lsg_logo_2026_modern.svg';
  if (s.includes('rr') || s.includes('rajasthan')) return '/logos/rr_logo_2026_modern.svg';
  if (s.includes('kkr') || s.includes('kolkata')) return '/logos/kkr_logo_2026_modern.svg';
  if (s.includes('csk') || s.includes('chennai')) return '/logos/csk_logo_2026_modern.svg';
  return '/logos/tba_logo.svg';
}

const IPL_TEAMS_MAP = {
  '1': { id: '1', name: 'Royal Challengers Bengaluru', shortName: 'RCB', logo: '/logos/rcb_logo_premium.svg' },
  '2': { id: '2', name: 'Mumbai Indians', shortName: 'MI', logo: '/logos/mi_logo_2026_modern.svg' },
  '3': { id: '3', name: 'Sunrisers Hyderabad', shortName: 'SRH', logo: '/logos/srh_logo_2026_modern.svg' },
  '4': { id: '4', name: 'Gujarat Titans', shortName: 'GT', logo: '/logos/gt_logo_2026_modern.svg' },
  '5': { id: '5', name: 'Punjab Kings', shortName: 'PBKS', logo: '/logos/pbks_logo_2026_modern.svg' },
  '6': { id: '6', name: 'Delhi Capitals', shortName: 'DC', logo: '/logos/dc_logo_2026_modern.svg' },
  '7': { id: '7', name: 'Lucknow Super Giants', shortName: 'LSG', logo: '/logos/lsg_logo_2026_modern.svg' },
  '8': { id: '8', name: 'Rajasthan Royals', shortName: 'RR', logo: '/logos/rr_logo_2026_modern.svg' },
  '9': { id: '9', name: 'Kolkata Knight Riders', shortName: 'KKR', logo: '/logos/kkr_logo_2026_modern.svg' },
  '10': { id: '10', name: 'Chennai Super Kings', shortName: 'CSK', logo: '/logos/csk_logo_2026_modern.svg' },
};

function normalizeMatch(m, defaultLeague) {
  if (!m) return m;
  const league = m.league || defaultLeague || 'ipl';
  const isIpl = String(league).toLowerCase() === 'ipl';

  let home = m.homeTeam || m.team1?.name || 'TBD';
  let away = m.awayTeam || m.team2?.name || 'TBD';
  let homeShort = m.homeShort || m.team1?.shortName || 'TBD';
  let awayShort = m.awayShort || m.team2?.shortName || 'TBD';

  const t1Id = String(m.team1Id || m.homeTeamId || m.team1?.id || '');
  const t2Id = String(m.team2Id || m.awayTeamId || m.team2?.id || '');

  if (isIpl) {
    if ((home === 'TBD' || homeShort === 'TBD') && IPL_TEAMS_MAP[t1Id]) {
      home = IPL_TEAMS_MAP[t1Id].name;
      homeShort = IPL_TEAMS_MAP[t1Id].shortName;
    }
    if ((away === 'TBD' || awayShort === 'TBD') && IPL_TEAMS_MAP[t2Id]) {
      away = IPL_TEAMS_MAP[t2Id].name;
      awayShort = IPL_TEAMS_MAP[t2Id].shortName;
    }
  }

  const team1Logo = resolveMatchTeamLogo(homeShort, home, league, m.team1?.logo);
  const team2Logo = resolveMatchTeamLogo(awayShort, away, league, m.team2?.logo);

  return {
    ...m,
    league,
    homeTeam: home,
    awayTeam: away,
    homeShort,
    awayShort,
    team1Short: homeShort,
    team2Short: awayShort,
    team1: {
      id: m.homeTeamId || m.team1?.id || t1Id || 'tbd',
      name: home,
      shortName: homeShort,
      logo: team1Logo
    },
    team2: {
      id: m.awayTeamId || m.team2?.id || t2Id || 'tbd',
      name: away,
      shortName: awayShort,
      logo: team2Logo
    }
  };
}

function getLeague(request, body) {
  const url = new URL(request.url);
  const qLeague = url.searchParams.get('league');
  if (qLeague) return qLeague.toLowerCase();
  if (body && body.league) return String(body.league).toLowerCase();
  const referer = request.headers.get('referer') || '';
  if (referer.toLowerCase().includes('/wpl')) return 'wpl';
  return 'ipl';
}

function getKvKeys(league) {
  return league === 'wpl'
    ? { sportsKey: 'matches:wpl', cacheKey: 'matches:wpl' }
    : { sportsKey: 'matches:ipl', cacheKey: 'matches' };
}

async function readMatchesFromKv(env, league) {
  const { sportsKey, cacheKey } = getKvKeys(league);
  let list = null;
  if (env?.SPORTS_KV) {
    list = await env.SPORTS_KV.get(sportsKey, 'json').catch(() => null);
  }
  if (!Array.isArray(list) && env?.IPL_CACHE) {
    list = await env.IPL_CACHE.get(cacheKey, 'json').catch(() => null);
  }
  if (!Array.isArray(list)) {
    list = league === 'wpl' ? DEFAULT_WPL_2027_MATCHES : [];
  }
  return list;
}

async function writeMatchesToKv(env, league, matches) {
  const { sportsKey, cacheKey } = getKvKeys(league);
  const payload = JSON.stringify(matches);
  if (env?.SPORTS_KV) {
    await env.SPORTS_KV.put(sportsKey, payload).catch(() => {});
  }
  if (env?.IPL_CACHE) {
    await env.IPL_CACHE.put(cacheKey, payload).catch(() => {});
  }
}

export async function onRequest(context) {
  const { request, env } = context;
  const method = request.method.toUpperCase();

  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Content-Type': 'application/json'
  };

  if (method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  try {
    if (method === 'GET') {
      const league = getLeague(request, null);
      let matches = await readMatchesFromKv(env, league);
      if (Array.isArray(matches)) {
        if (league === 'ipl') {
          // Strictly keep true IPL matches, filtering out any contaminated WPL duplicate entries
          matches = matches.filter(m => (m.league || 'ipl').toLowerCase() === 'ipl');
        } else if (league === 'wpl') {
          matches = matches.filter(m => (m.league || '').toLowerCase() === 'wpl');
        }
      }
      const normalized = Array.isArray(matches) ? matches.map(m => normalizeMatch(m, league)) : [];
      return new Response(JSON.stringify(normalized), { status: 200, headers: corsHeaders });
    }

    // Require verified admin authorization for mutations
    const auth = await requireAdminMutation(request, env, ['super_admin', 'admin']);
    if (!auth.authorized) {
      return auth.response;
    }

    const body = await request.json().catch(() => ({}));
    const league = getLeague(request, body);
    let currentMatches = await readMatchesFromKv(env, league);

    if (method === 'POST') {
      if (body.action === 'bulk_replace' && Array.isArray(body.matches)) {
        currentMatches = body.matches.map((m, idx) => ({
          ...m,
          id: m.id || `${league}-2027-m${String(m.matchNumber || idx + 1).padStart(2, '0')}`,
          league
        }));
        await writeMatchesToKv(env, league, currentMatches);
        return new Response(JSON.stringify({ success: true, count: currentMatches.length, matches: currentMatches }), {
          status: 200,
          headers: corsHeaders
        });
      }

      const newMatch = {
        ...body,
        id: body.id || `${league}-2027-m${String(body.matchNumber || currentMatches.length + 1).padStart(2, '0')}-${Date.now()}`,
        league
      };
      currentMatches.push(newMatch);
      await writeMatchesToKv(env, league, currentMatches);
      return new Response(JSON.stringify({ success: true, match: newMatch, matches: currentMatches }), {
        status: 201,
        headers: corsHeaders
      });
    }

    if (method === 'PUT') {
      if (body.action === 'bulk_replace' && Array.isArray(body.matches)) {
        currentMatches = body.matches.map((m, idx) => ({
          ...m,
          id: m.id || `${league}-2027-m${String(m.matchNumber || idx + 1).padStart(2, '0')}`,
          league
        }));
        await writeMatchesToKv(env, league, currentMatches);
        return new Response(JSON.stringify({ success: true, matches: currentMatches }), {
          status: 200,
          headers: corsHeaders
        });
      }

      const targetId = String(body.id || '');
      const idx = currentMatches.findIndex(m => String(m.id) === targetId);
      if (idx !== -1) {
        currentMatches[idx] = { ...currentMatches[idx], ...body, id: currentMatches[idx].id, league };
      } else {
        currentMatches.push({ ...body, id: targetId || `${league}-${Date.now()}`, league });
      }
      await writeMatchesToKv(env, league, currentMatches);
      return new Response(JSON.stringify({ success: true, match: body, matches: currentMatches }), {
        status: 200,
        headers: corsHeaders
      });
    }

    if (method === 'DELETE') {
      const url = new URL(request.url);
      const idParam = url.searchParams.get('id') || body.id;
      if (body.action === 'clear_all' || url.searchParams.get('clearAll') === 'true') {
        currentMatches = [];
      } else if (idParam) {
        currentMatches = currentMatches.filter(m => String(m.id) !== String(idParam));
      }
      await writeMatchesToKv(env, league, currentMatches);
      return new Response(JSON.stringify({ success: true, matches: currentMatches }), {
        status: 200,
        headers: corsHeaders
      });
    }

    return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405, headers: corsHeaders });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message || 'Internal error' }), { status: 500, headers: corsHeaders });
  }
}
