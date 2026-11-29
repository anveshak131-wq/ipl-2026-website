/**
 * Probable 11 API (Cloudflare Pages Function)
 * GET /api/probable-11?teamId=rcb
 * POST /api/probable-11 (Admin updates projected 11)
 */

const CANONICAL_PROBABLE_11 = {
  '1': {
    teamId: '1',
    shortName: 'RCB',
    teamName: 'Royal Challengers Bengaluru',
    playerIds: ['78', '143', '79', '135', '144', '225', '192', '201', '147', '80', '182'],
    impactPlayerId: '10',
    tacticalNotes: 'Aggressive opening pair with Kohli & Salt; deep batting depth with Hazlewood leading pace attack.',
  },
  '10': {
    teamId: '10',
    shortName: 'CSK',
    teamName: 'Chennai Super Kings',
    playerIds: ['91', '294', '105', '41', '93', '299', '274', '208', '13', '151', '216'],
    impactPlayerId: '296',
    tacticalNotes: 'Chepauk spin choke engineered through Noor Ahmad and Rahul Chahar, backed by Livingstone & Dube power-hitting.',
  },
  '2': {
    teamId: '2',
    shortName: 'MI',
    teamName: 'Mumbai Indians',
    playerIds: ['84', '36', '82', '85', '160', '227', '222', '291', '246', '81', '125'],
    impactPlayerId: '268',
    tacticalNotes: 'World-class death bowling duo of Bumrah and Arshdeep, anchored by Rohit & De Kock up front.',
  },
  '4': {
    teamId: '4',
    shortName: 'KKR',
    teamName: 'Kolkata Knight Riders',
    playerIds: ['29', '156', '221', '99', '33', '104', '101', '188', '100', '173', '64'],
    impactPlayerId: '211',
    tacticalNotes: 'Twin spin choke with Narine and Varun, reinforced by Rinku & Ramandeep finishing firepower.',
  },
  '3': {
    teamId: '3',
    shortName: 'SRH',
    teamName: 'Sunrisers Hyderabad',
    playerIds: ['88', '142', '90', '86', '267', '301', '306', '261', '265', '150', '145'],
    impactPlayerId: '302',
    tacticalNotes: 'High strike-rate powerplay intent led by Abhishek & Ishan, backed by Klaasen and Cummins pace unit.',
  },
  '7': {
    teamId: '7',
    shortName: 'DC',
    teamName: 'Delhi Capitals',
    playerIds: ['42', '128', '123', '162', '97', '21', '95', '165', '8', '202', '24'],
    impactPlayerId: '285',
    tacticalNotes: 'Explosive middle-order trio of Pant, Stubbs and Miller with Axar Patel commanding the spin department.',
  },
  '4_gt': {
    teamId: '4_gt',
    shortName: 'GT',
    teamName: 'Gujarat Titans',
    playerIds: ['111', '121', '112', '187', '113', '110', '194', '139', '130', '124', '149'],
    impactPlayerId: '229',
    tacticalNotes: 'Buttler & Gill opening dynamo supported by an attack of Rabada, Siraj, and Rashid Khan.',
  },
  '9': {
    teamId: '9',
    shortName: 'LSG',
    teamName: 'Lucknow Super Giants',
    playerIds: ['134', '137', '115', '118', '163', '190', '223', '96', '117', '116', '243'],
    impactPlayerId: '241',
    tacticalNotes: 'Express speed from Mayank Yadav coupled with Pooran-Curran death-overs counter-punch.',
  },
  '5': {
    teamId: '5',
    shortName: 'PBKS',
    teamName: 'Punjab Kings',
    playerIds: ['120', '253', '122', '83', '140', '119', '228', '191', '127', '159', '179'],
    impactPlayerId: '178',
    tacticalNotes: 'Formidable all-round spine powered by Hardik Pandya, Stoinis & Jansen, with Chahal steering spin.',
  },
  '8': {
    teamId: '8',
    shortName: 'RR',
    teamName: 'Rajasthan Royals',
    playerIds: ['106', '283', '107', '108', '195', '92', '319', '287', '288', '48', '9'],
    impactPlayerId: '205',
    tacticalNotes: 'High-octane bowling attack led by Jofra Archer and Mohammed Shami, balanced by Jadeja.',
  },
};

const TEAM_ALIAS_MAP = {
  rcb: '1',
  'royal-challengers-bangalore': '1',
  'royal-challengers-bengaluru': '1',
  csk: '10',
  'chennai-super-kings': '10',
  mi: '2',
  'mumbai-indians': '2',
  kkr: '4',
  'kolkata-knight-riders': '4',
  srh: '3',
  'sunrisers-hyderabad': '3',
  dc: '7',
  'delhi-capitals': '7',
  gt: '4_gt',
  'gujarat-titans': '4_gt',
  lsg: '9',
  'lucknow-super-giants': '9',
  pbks: '5',
  'punjab-kings': '5',
  rr: '8',
  'rajasthan-royals': '8',
};

function resolveTeamKey(raw) {
  if (!raw) return '1';
  const clean = String(raw).trim().toLowerCase();
  if (CANONICAL_PROBABLE_11[clean]) return clean;
  if (TEAM_ALIAS_MAP[clean]) return TEAM_ALIAS_MAP[clean];
  for (const [alias, id] of Object.entries(TEAM_ALIAS_MAP)) {
    if (clean.includes(alias)) return id;
  }
  return clean;
}

export async function onRequestGet(context) {
  try {
    const url = new URL(context.request.url);
    const teamIdParam = url.searchParams.get('teamId');

    if (teamIdParam) {
      const resolved = resolveTeamKey(teamIdParam);
      let data = null;

      // Try KV first
      if (context.env?.IPL_CACHE) {
        try {
          const cached = await context.env.IPL_CACHE.get(`probable11:${resolved}`);
          if (cached) data = JSON.parse(cached);
        } catch (e) {
          console.warn('Error reading from IPL_CACHE:', e);
        }
      }
      if (!data && context.env?.SPORTS_KV) {
        try {
          const cached = await context.env.SPORTS_KV.get(`probable11:${resolved}`);
          if (cached) data = JSON.parse(cached);
        } catch (e) {
          console.warn('Error reading from SPORTS_KV:', e);
        }
      }

      // Fallback to canonical seed
      if (!data) {
        data = CANONICAL_PROBABLE_11[resolved] || CANONICAL_PROBABLE_11['1'];
      }

      return new Response(JSON.stringify(data), {
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'public, max-age=60, stale-while-revalidate=300',
        },
      });
    }

    // Return all teams
    const all = {};
    for (const id of Object.keys(CANONICAL_PROBABLE_11)) {
      let teamData = null;
      if (context.env?.IPL_CACHE) {
        try {
          const cached = await context.env.IPL_CACHE.get(`probable11:${id}`);
          if (cached) teamData = JSON.parse(cached);
        } catch {}
      }
      all[id] = teamData || CANONICAL_PROBABLE_11[id];
    }

    return new Response(JSON.stringify(all), {
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'public, max-age=60, stale-while-revalidate=300',
      },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message || 'Internal error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}

export async function onRequestPost(context) {
  try {
    const authHeader = context.request.headers.get('Authorization');
    // Verify token if present
    if (authHeader && context.env?.SPORTS_KV) {
      const token = authHeader.replace('Bearer ', '').trim();
      const userToken = await context.env.SPORTS_KV.get(`token:${token}`);
      if (userToken) {
        let tokenData;
        try {
          tokenData = JSON.parse(userToken);
        } catch {
          tokenData = { role: 'admin' };
        }
        if (tokenData.role !== 'admin' && tokenData.role !== 'super_admin') {
          return new Response(JSON.stringify({ error: 'Admin access required' }), {
            status: 403,
            headers: { 'Content-Type': 'application/json' },
          });
        }
      }
    }

    const payload = await context.request.json();
    if (!payload.teamId || !Array.isArray(payload.playerIds)) {
      return new Response(JSON.stringify({ error: 'teamId and playerIds array required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const resolved = resolveTeamKey(payload.teamId);
    const existing = CANONICAL_PROBABLE_11[resolved] || {};

    const dataToSave = {
      teamId: resolved,
      shortName: payload.shortName || existing.shortName || 'IPL',
      teamName: payload.teamName || existing.teamName || 'Franchise',
      playerIds: payload.playerIds,
      impactPlayerId: payload.impactPlayerId || existing.impactPlayerId || '',
      tacticalNotes: payload.tacticalNotes || existing.tacticalNotes || '',
      updatedAt: new Date().toISOString(),
      updatedBy: payload.updatedBy || 'admin',
    };

    if (context.env?.IPL_CACHE) {
      await context.env.IPL_CACHE.put(`probable11:${resolved}`, JSON.stringify(dataToSave));
    }
    if (context.env?.SPORTS_KV) {
      await context.env.SPORTS_KV.put(`probable11:${resolved}`, JSON.stringify(dataToSave));
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Probable 11 updated successfully',
        data: dataToSave,
      }),
      {
        headers: { 'Content-Type': 'application/json' },
      }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message || 'Failed to save probable 11' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
