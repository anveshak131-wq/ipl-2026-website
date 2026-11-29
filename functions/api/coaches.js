/**
 * Coaches API - Manage team coaching staff
 * GET: Fetch coaching staff (all or by teamId)
 * POST: Create/update coaching staff for a team
 */

const OFFICIAL_2027_COACHES = {
  '1': {
    teamId: '1',
    headCoach: 'Andy Flower',
    mentor: 'Dinesh Karthik',
    battingCoach: 'Dinesh Karthik',
    bowlingCoach: 'Adam Griffith',
    fieldingCoach: 'Malolan Rangarajan',
    physiotherapist: 'Evan Speechly',
    teamManager: 'Soumyadeep Pyne'
  },
  'rcb': {
    teamId: '1',
    headCoach: 'Andy Flower',
    mentor: 'Dinesh Karthik',
    battingCoach: 'Dinesh Karthik',
    bowlingCoach: 'Adam Griffith',
    fieldingCoach: 'Malolan Rangarajan',
    physiotherapist: 'Evan Speechly',
    teamManager: 'Soumyadeep Pyne'
  },
  '10': {
    teamId: '10',
    headCoach: 'Stephen Fleming',
    mentor: 'MS Dhoni',
    battingCoach: 'Michael Hussey',
    bowlingCoach: 'Dwayne Bravo',
    fieldingCoach: 'Rajiv Kumar',
    physiotherapist: 'Tommy Simsek',
    teamManager: 'Russell Radhakrishnan'
  },
  'csk': {
    teamId: '10',
    headCoach: 'Stephen Fleming',
    mentor: 'MS Dhoni',
    battingCoach: 'Michael Hussey',
    bowlingCoach: 'Dwayne Bravo',
    fieldingCoach: 'Rajiv Kumar',
    physiotherapist: 'Tommy Simsek',
    teamManager: 'Russell Radhakrishnan'
  },
  '2': {
    teamId: '2',
    headCoach: 'Mahela Jayawardene',
    mentor: 'Sachin Tendulkar',
    battingCoach: 'Kieron Pollard',
    bowlingCoach: 'Lasith Malinga',
    fieldingCoach: 'James Pamment',
    physiotherapist: 'Craig Govender',
    teamManager: 'Rahul Sanghvi'
  },
  'mi': {
    teamId: '2',
    headCoach: 'Mahela Jayawardene',
    mentor: 'Sachin Tendulkar',
    battingCoach: 'Kieron Pollard',
    bowlingCoach: 'Lasith Malinga',
    fieldingCoach: 'James Pamment',
    physiotherapist: 'Craig Govender',
    teamManager: 'Rahul Sanghvi'
  },
  '4': {
    teamId: '4',
    headCoach: 'Chandrakant Pandit',
    mentor: 'Dwayne Bravo',
    battingCoach: 'Abhishek Nayar',
    bowlingCoach: 'Bharat Arun',
    fieldingCoach: 'Ryan ten Doeschate',
    physiotherapist: 'Prasanth Panchada',
    teamManager: 'Wayne Bentley'
  },
  'kkr': {
    teamId: '4',
    headCoach: 'Chandrakant Pandit',
    mentor: 'Dwayne Bravo',
    battingCoach: 'Abhishek Nayar',
    bowlingCoach: 'Bharat Arun',
    fieldingCoach: 'Ryan ten Doeschate',
    physiotherapist: 'Prasanth Panchada',
    teamManager: 'Wayne Bentley'
  },
  '3': {
    teamId: '3',
    headCoach: 'Daniel Vettori',
    mentor: 'Muttiah Muralitharan',
    battingCoach: 'Hemang Badani',
    bowlingCoach: 'Dale Steyn',
    fieldingCoach: 'Ryan Cook',
    physiotherapist: 'Theo Kapakoulakis',
    teamManager: 'Srinath Bhashyam'
  },
  'srh': {
    teamId: '3',
    headCoach: 'Daniel Vettori',
    mentor: 'Muttiah Muralitharan',
    battingCoach: 'Hemang Badani',
    bowlingCoach: 'Dale Steyn',
    fieldingCoach: 'Ryan Cook',
    physiotherapist: 'Theo Kapakoulakis',
    teamManager: 'Srinath Bhashyam'
  },
  '7': {
    teamId: '7',
    headCoach: 'Hemang Badani',
    mentor: 'Venugopal Rao',
    battingCoach: 'Venugopal Rao',
    bowlingCoach: 'Munaf Patel',
    fieldingCoach: 'Biju George',
    physiotherapist: 'Dhananjay Kaushik',
    teamManager: 'Gagan Khoda'
  },
  'dc': {
    teamId: '7',
    headCoach: 'Hemang Badani',
    mentor: 'Venugopal Rao',
    battingCoach: 'Venugopal Rao',
    bowlingCoach: 'Munaf Patel',
    fieldingCoach: 'Biju George',
    physiotherapist: 'Dhananjay Kaushik',
    teamManager: 'Gagan Khoda'
  },
  '4_gt': {
    teamId: '4_gt',
    headCoach: 'Ashish Nehra',
    mentor: 'Vikram Solanki',
    battingCoach: 'Parthiv Patel',
    bowlingCoach: 'Aashish Kapoor',
    fieldingCoach: 'Narender Negi',
    physiotherapist: 'Rohit Sawalkar',
    teamManager: 'Satyajit Parab'
  },
  'gt': {
    teamId: '4_gt',
    headCoach: 'Ashish Nehra',
    mentor: 'Vikram Solanki',
    battingCoach: 'Parthiv Patel',
    bowlingCoach: 'Aashish Kapoor',
    fieldingCoach: 'Narender Negi',
    physiotherapist: 'Rohit Sawalkar',
    teamManager: 'Satyajit Parab'
  },
  '9': {
    teamId: '9',
    headCoach: 'Justin Langer',
    mentor: 'Zaheer Khan',
    battingCoach: 'Lance Klusener',
    bowlingCoach: 'Adam Voges',
    fieldingCoach: 'Jonty Rhodes',
    physiotherapist: 'James Pipe',
    teamManager: 'Avinash Vaidya'
  },
  'lsg': {
    teamId: '9',
    headCoach: 'Justin Langer',
    mentor: 'Zaheer Khan',
    battingCoach: 'Lance Klusener',
    bowlingCoach: 'Adam Voges',
    fieldingCoach: 'Jonty Rhodes',
    physiotherapist: 'James Pipe',
    teamManager: 'Avinash Vaidya'
  },
  '5': {
    teamId: '5',
    headCoach: 'Ricky Ponting',
    mentor: 'Ricky Ponting',
    battingCoach: 'Brad Haddin',
    bowlingCoach: 'James Hopes',
    fieldingCoach: 'Trevor Penney',
    physiotherapist: 'Andrew Leipus',
    teamManager: 'Sridharan Sriram'
  },
  'pbks': {
    teamId: '5',
    headCoach: 'Ricky Ponting',
    mentor: 'Ricky Ponting',
    battingCoach: 'Brad Haddin',
    bowlingCoach: 'James Hopes',
    fieldingCoach: 'Trevor Penney',
    physiotherapist: 'Andrew Leipus',
    teamManager: 'Sridharan Sriram'
  },
  '8': {
    teamId: '8',
    headCoach: 'Rahul Dravid',
    mentor: 'Kumar Sangakkara',
    battingCoach: 'Vikram Rathour',
    bowlingCoach: 'Shane Bond',
    fieldingCoach: 'Dishant Yagnik',
    physiotherapist: 'John Gloster',
    teamManager: 'Romesh Powar'
  },
  'rr': {
    teamId: '8',
    headCoach: 'Rahul Dravid',
    mentor: 'Kumar Sangakkara',
    battingCoach: 'Vikram Rathour',
    bowlingCoach: 'Shane Bond',
    fieldingCoach: 'Dishant Yagnik',
    physiotherapist: 'John Gloster',
    teamManager: 'Romesh Powar'
  }
};

function resolve2027Coach(idOrName) {
  if (!idOrName) return null;
  const raw = String(idOrName).trim().toLowerCase().replace(/^team[-_]?/i, '');
  if (OFFICIAL_2027_COACHES[raw]) return OFFICIAL_2027_COACHES[raw];
  if (raw.includes('rcb') || raw.includes('bengaluru') || raw.includes('bangalore')) return OFFICIAL_2027_COACHES['rcb'];
  if (raw.includes('csk') || raw.includes('chennai')) return OFFICIAL_2027_COACHES['csk'];
  if (raw.includes('mi') || raw.includes('mumbai')) return OFFICIAL_2027_COACHES['mi'];
  if (raw.includes('kkr') || raw.includes('kolkata')) return OFFICIAL_2027_COACHES['kkr'];
  if (raw.includes('srh') || raw.includes('hyderabad')) return OFFICIAL_2027_COACHES['srh'];
  if (raw.includes('dc') || raw.includes('delhi')) return OFFICIAL_2027_COACHES['dc'];
  if (raw.includes('gt') || raw.includes('gujarat')) return OFFICIAL_2027_COACHES['gt'];
  if (raw.includes('lsg') || raw.includes('lucknow')) return OFFICIAL_2027_COACHES['lsg'];
  if (raw.includes('pbks') || raw.includes('punjab')) return OFFICIAL_2027_COACHES['pbks'];
  if (raw.includes('rr') || raw.includes('rajasthan')) return OFFICIAL_2027_COACHES['rr'];
  return null;
}

export async function onRequestGet(context) {
  try {
    const { searchParams } = new URL(context.request.url);
    const teamId = searchParams.get('teamId');
    const league = searchParams.get('league');

    if (teamId) {
      // Fetch coaching staff for specific team
      let coachingStaff = null;
      if (context.env?.IPL_CACHE) {
        coachingStaff = await context.env.IPL_CACHE.get(`coaches:${teamId}`, 'json');
      }
      if (!coachingStaff) {
        coachingStaff = resolve2027Coach(teamId);
      }
      return new Response(JSON.stringify(coachingStaff || null), {
        headers: { 'Content-Type': 'application/json' },
      });
    } else {
      // Fetch all coaching staff
      let allTeams = [];
      if (context.env?.IPL_CACHE) {
        allTeams = (await context.env.IPL_CACHE.get('teams', 'json')) || [];
      }
      
      // Ensure all teams have league property
      allTeams = allTeams.map(team => ({
        ...team,
        league: team.league || 'ipl'
      }));
      
      // Filter teams by league if specified
      if (league && (league === 'ipl' || league === 'wpl')) {
        allTeams = allTeams.filter(team => {
          const teamLeague = team.league || 'ipl';
          return teamLeague === league;
        });
      }
      
      const allCoaches = [];
      
      for (const team of allTeams) {
        let staff = null;
        if (context.env?.IPL_CACHE) {
          staff = await context.env.IPL_CACHE.get(`coaches:${team.id}`, 'json');
        }
        if (!staff) {
          staff = resolve2027Coach(team.id || team.shortName);
        }
        if (staff) {
          allCoaches.push(staff);
        }
      }

      return new Response(JSON.stringify(allCoaches), {
        headers: { 'Content-Type': 'application/json' },
      });
    }
  } catch (error) {
    console.error('Error fetching coaches:', error);
    return new Response(JSON.stringify({ error: 'Failed to fetch coaching staff' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}

export async function onRequestPost(context) {
  try {
    // Authentication check
    const authHeader = context.request.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const token = authHeader.replace('Bearer ', '');
    
    // Verify token
    const userToken = await context.env.SPORTS_KV.get(`token:${token}`);
    if (!userToken) {
      return new Response(JSON.stringify({ error: 'Invalid token' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Parse token value
    let tokenData;
    try {
      tokenData = JSON.parse(userToken);
    } catch {
      tokenData = { email: userToken, role: 'admin' };
    }

    // Check if user is admin or super_admin
    if (tokenData.role !== 'admin' && tokenData.role !== 'super_admin') {
      return new Response(JSON.stringify({ error: 'Forbidden: Admin access required' }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Get coaching staff data
    const coachingStaff = await context.request.json();
    
    if (!coachingStaff.teamId) {
      return new Response(JSON.stringify({ error: 'teamId is required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Store coaching staff
    await context.env.IPL_CACHE.put(
      `coaches:${coachingStaff.teamId}`,
      JSON.stringify(coachingStaff)
    );

    // Track admin activity
    try {
      await fetch(`${new URL(context.request.url).origin}/api/admin/users/activity`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': authHeader,
        },
        body: JSON.stringify({
          action: 'update_coaching_staff',
          details: `Updated coaching staff for team ${coachingStaff.teamId}`,
        }),
      });
    } catch (err) {
      console.error('Failed to track activity:', err);
    }

    return new Response(JSON.stringify({ 
      success: true, 
      message: 'Coaching staff updated successfully',
      data: coachingStaff 
    }), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error updating coaches:', error);
    return new Response(JSON.stringify({ error: 'Failed to update coaching staff' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
