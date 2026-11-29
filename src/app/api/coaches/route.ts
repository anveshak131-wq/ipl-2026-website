import { NextResponse } from 'next/server';

const OFFICIAL_2027_COACHES: Record<string, any> = {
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

function resolve2027Coach(idOrName?: string | null) {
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

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const teamId = searchParams.get('teamId');

    if (teamId) {
      const coachingStaff = resolve2027Coach(teamId);
      return NextResponse.json(coachingStaff || null);
    }

    const uniqueCoaches = Object.values(OFFICIAL_2027_COACHES).filter(
      (v, i, a) => a.findIndex(t => t.teamId === v.teamId) === i
    );
    return NextResponse.json(uniqueCoaches);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch coaching staff' }, { status: 500 });
  }
}
