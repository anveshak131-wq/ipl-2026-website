/**
 * Canonical TATA IPL 2027 Probable 11 & Impact Player Configurations
 * Authoritative default formations enforcing the official BCCI 4-Overseas Cap
 * and authentic franchise tactical roles.
 */

export interface TeamProbable11Config {
  teamId: string;
  shortName: string;
  teamName: string;
  playerIds: string[]; // Exactly 11 positions in batting order
  impactPlayerId: string;
  tacticalNotes?: string;
  updatedAt?: string;
  updatedBy?: string;
}

export const CANONICAL_PROBABLE_11: Record<string, TeamProbable11Config> = {
  // Royal Challengers Bengaluru
  '1': {
    teamId: '1',
    shortName: 'RCB',
    teamName: 'Royal Challengers Bengaluru',
    playerIds: [
      '78',  // 1. Virat Kohli (India, Batter)
      '143', // 2. Phil Salt (England, WK / Opener ✈️)
      '79',  // 3. Rajat Patidar (India, Top-order)
      '135', // 4. Devdutt Padikkal (India, Anchor)
      '144', // 5. Jitesh Sharma (India, WK / Middle-order)
      '225', // 6. Tim David (Australia, Power Finisher ✈️)
      '192', // 7. Krunal Pandya (India, Spin All-rounder)
      '201', // 8. Bhuvneshwar Kumar (India, Swing Master)
      '147', // 9. Josh Hazlewood (Australia, Pace Enforcer ✈️)
      '80',  // 10. Yash Dayal (India, Left-arm Seamer)
      '182', // 11. Suyash Sharma (India, Mystery Leg-spinner)
    ],
    impactPlayerId: '10', // Venkatesh Iyer (India, Batting / Bowling All-rounder)
    tacticalNotes: 'Aggressive opening pair with Kohli & Salt; deep batting depth through Krunal & Bhuvi with Hazlewood leading pace attack.',
  },

  // Chennai Super Kings
  '10': {
    teamId: '10',
    shortName: 'CSK',
    teamName: 'Chennai Super Kings',
    playerIds: [
      '91',  // 1. Ruturaj Gaikwad (India, Captain)
      '294', // 2. Dewald Brevis (South Africa, Opener ✈️)
      '105', // 3. Sanju Samson (India, WK / Top-order)
      '41',  // 4. Sarfaraz Khan (India, Middle-order)
      '93',  // 5. Shivam Dube (India, Spin Destroyer)
      '299', // 6. Liam Livingstone (England, Power Finisher ✈️)
      '274', // 7. Jamie Overton (England, Pace All-rounder ✈️)
      '208', // 8. Anshul Kamboj (India, Medium Pacer)
      '13',  // 9. Rahul Chahar (India, Leg-spinner)
      '151', // 10. Noor Ahmad (Afghanistan, Left-arm Wrist Spin ✈️)
      '216', // 11. Mukesh Choudhary (India, Left-arm Fast)
    ],
    impactPlayerId: '296', // Urvil Patel (India, WK / Explosive Batter)
    tacticalNotes: 'Chepauk spin choke engineered through Noor Ahmad and Rahul Chahar, backed by Livingstone & Dube power-hitting.',
  },

  // Mumbai Indians
  '2': {
    teamId: '2',
    shortName: 'MI',
    teamName: 'Mumbai Indians',
    playerIds: [
      '84',  // 1. Rohit Sharma (India, Opener)
      '36',  // 2. Quinton de Kock (South Africa, WK / Opener ✈️)
      '82',  // 3. Suryakumar Yadav (India, 360 Specialist)
      '85',  // 4. Tilak Varma (India, Left-hand Middle-order)
      '160', // 5. Naman Dhir (India, Power Batter)
      '227', // 6. Will Jacks (England, All-rounder ✈️)
      '222', // 7. Sherfane Rutherford (West Indies, Finisher ✈️)
      '291', // 8. Shardul Thakur (India, Pace All-rounder)
      '246', // 9. Mitchell Santner (New Zealand, Spin All-rounder ✈️)
      '81',  // 10. Jasprit Bumrah (India, Lead Strike Pacer)
      '125', // 11. Arshdeep Singh (India, Death Yorker Master)
    ],
    impactPlayerId: '268', // Raj Bawa (India, All-rounder)
    tacticalNotes: 'World-class death bowling duo of Bumrah and Arshdeep, anchored by Rohit & De Kock up front.',
  },

  // Kolkata Knight Riders
  '4': {
    teamId: '4',
    shortName: 'KKR',
    teamName: 'Kolkata Knight Riders',
    playerIds: [
      '29',  // 1. Finn Allen (New Zealand, Opener ✈️)
      '156', // 2. Angkrish Raghuvanshi (India, Top-order)
      '221', // 3. Manish Pandey (India, Anchor)
      '99',  // 4. Rinku Singh (India, Elite Finisher)
      '33',  // 5. Tim Seifert (New Zealand, WK ✈️)
      '104', // 6. Ramandeep Singh (India, Power Finisher)
      '101', // 7. Sunil Narine (West Indies, Mystery Spinner / Pinch Hitter ✈️)
      '188', // 8. Rovman Powell (West Indies, Power Surge ✈️)
      '100', // 9. Varun Chakaravarthy (India, Mystery Spinner)
      '173', // 10. Vaibhav Arora (India, Swing Bowler)
      '64',  // 11. Kartik Tyagi (India, Express Pace)
    ],
    impactPlayerId: '211', // Anukul Roy (India, Left-arm Spinner)
    tacticalNotes: 'Twin spin choke with Narine and Varun, reinforced by Rinku & Ramandeep finishing firepower.',
  },

  // Sunrisers Hyderabad
  '3': {
    teamId: '3',
    shortName: 'SRH',
    teamName: 'Sunrisers Hyderabad',
    playerIds: [
      '88',  // 1. Abhishek Sharma (India, Explosive Opener)
      '142', // 2. Ishan Kishan (India, WK / Opener)
      '90',  // 3. Nitish Kumar Reddy (India, Pace All-rounder)
      '86',  // 4. Heinrich Klaasen (South Africa, Middle-order Destroyer ✈️)
      '267', // 5. Aniket Verma (India, Middle-order)
      '301', // 6. Smaran Ravichandran (India, Finisher)
      '306', // 7. Pat Cummins (Australia, Captain / Bowling AR ✈️)
      '261', // 8. Brydon Carse (England, Fast Bowler ✈️)
      '265', // 9. Nathan Ellis (Australia, Death Specialist ✈️)
      '150', // 10. T Natarajan (India, Yorker King)
      '145', // 11. Khaleel Ahmed (India, Left-arm Pacer)
    ],
    impactPlayerId: '302', // Harsh Dubey (India, Spin All-rounder)
    tacticalNotes: 'High strike-rate powerplay intent led by Abhishek & Ishan, backed by Klaasen and Cummins pace unit.',
  },

  // Delhi Capitals
  '7': {
    teamId: '7',
    shortName: 'DC',
    teamName: 'Delhi Capitals',
    playerIds: [
      '42',  // 1. Prithvi Shaw (India, Explosive Opener)
      '128', // 2. KL Rahul (India, WK / Opener)
      '123', // 3. Rishabh Pant (India, Wicketkeeper-Batter)
      '162', // 4. Sameer Rizvi (India, Power Hitter)
      '97',  // 5. Tristan Stubbs (South Africa, Power Finisher ✈️)
      '21',  // 6. David Miller (South Africa, Elite Finisher ✈️)
      '95',  // 7. Axar Patel (India, Spin All-rounder)
      '165', // 8. Ashutosh Sharma (India, Finisher AR)
      '8',   // 9. Auqib Nabi (India, Pace Bowler)
      '202', // 10. Mukesh Kumar (India, Death Specialist)
      '24',  // 11. Kyle Jamieson (New Zealand, Tall Express Pacer ✈️)
    ],
    impactPlayerId: '285', // Tripurana Vijay (India, Spin All-rounder)
    tacticalNotes: 'Explosive middle-order trio of Pant, Stubbs and Miller with Axar Patel commanding the spin department.',
  },

  // Gujarat Titans
  '4_gt': {
    teamId: '4_gt',
    shortName: 'GT',
    teamName: 'Gujarat Titans',
    playerIds: [
      '111', // 1. Shubman Gill (India, Captain / Opener)
      '121', // 2. Jos Buttler (England, WK / Opener ✈️)
      '112', // 3. Sai Sudharsan (India, Top-order Anchor)
      '187', // 4. Glenn Phillips (New Zealand, Dynamic Middle-order ✈️)
      '113', // 5. Rahul Tewatia (India, Ice-cold Finisher)
      '110', // 6. Rashid Khan (Afghanistan, Premier Spin AR ✈️)
      '194', // 7. Washington Sundar (India, Off-spinner / Batter)
      '139', // 8. Harshal Patel (India, Slower-ball Master)
      '130', // 9. Mohammed Siraj (India, New-ball Striker)
      '124', // 10. Kagiso Rabada (South Africa, Express Pacer ✈️)
      '149', // 11. Prasidh Krishna (India, Hit-the-deck Quick)
    ],
    impactPlayerId: '229', // Sai Kishore (India, Left-arm Spinner)
    tacticalNotes: 'Buttler & Gill opening dynamo supported by an impenetrable bowling attack of Rabada, Siraj, and Rashid Khan.',
  },

  // Lucknow Super Giants
  '9': {
    teamId: '9',
    shortName: 'LSG',
    teamName: 'Lucknow Super Giants',
    playerIds: [
      '134', // 1. Aiden Markram (South Africa, Opener ✈️)
      '7',   // 2. Josh Inglis (Australia, Explosive WK-Opener ✈️)
      '115', // 3. Nicholas Pooran (West Indies, WK / Destroyer ✈️)
      '118', // 4. Ayush Badoni (India, Middle-order Finisher)
      '163', // 5. Abdul Samad (India, Power Batter)
      '190', // 6. Sam Curran (England, Pace All-rounder ✈️)
      '223', // 7. Shahbaz Ahmed (India, Spin All-rounder)
      '96',  // 8. Kuldeep Yadav (India, Premier Wrist Spinner)
      '117', // 9. Mohsin Khan (India, Left-arm Quick)
      '116', // 10. Mayank Yadav (India, 155+ km/h Speed Merchant)
      '243', // 11. Akash Singh (India, Medium Pacer)
    ],
    impactPlayerId: '241', // Arshin Kulkarni (India, Young All-rounder)
    tacticalNotes: 'Explosive top order featuring Markram, Inglis & Pooran (following Mitchell Marsh IPL exit), express pace from Mayank Yadav, and Sam Curran all-round balance.',
  },

  // Punjab Kings
  '5': {
    teamId: '5',
    shortName: 'PBKS',
    teamName: 'Punjab Kings',
    playerIds: [
      '120', // 1. Prabhsimran Singh (India, WK / Opener)
      '253', // 2. Priyansh Arya (India, Aggressive Opener)
      '122', // 3. Shreyas Iyer (India, Captain / Anchor)
      '83',  // 4. Hardik Pandya (India, Dynamic All-rounder)
      '140', // 5. Marcus Stoinis (Australia, Power Surge ✈️)
      '119', // 6. Shashank Singh (India, Clutch Finisher)
      '228', // 7. Azmatullah Omarzai (Afghanistan, Seam AR ✈️)
      '310', // 8. Ben Dwarshuis (Australia, Left-arm Swing / Death Pacer ✈️)
      '127', // 9. Yuzvendra Chahal (India, All-time IPL Wicket Leader)
      '159', // 10. Harpreet Brar (India, Left-arm Tight Spinner)
      '179', // 11. Vijaykumar Vyshak (India, Right-arm Seamer)
    ],
    impactPlayerId: '178', // Yash Thakur (India, Death Pacer)
    tacticalNotes: 'Formidable all-round spine powered by Hardik Pandya, Stoinis & Omarzai, with Dwarshuis steering left-arm pace (following Marco Jansen IPL retirement) alongside Chahal.',
  },

  // Rajasthan Royals
  '8': {
    teamId: '8',
    shortName: 'RR',
    teamName: 'Rajasthan Royals',
    playerIds: [
      '106', // 1. Yashasvi Jaiswal (India, Powerplay Blaster)
      '283', // 2. Vaibhav Sooryavanshi (India, Young Prodigy Opener)
      '107', // 3. Riyan Parag (India, Middle-order Anchor)
      '108', // 4. Dhruv Jurel (India, WK / Clutch Batter)
      '195', // 5. Donovan Ferreira (South Africa, Finisher ✈️)
      '92',  // 6. Ravindra Jadeja (India, Elite All-rounder)
      '319', // 7. Dasun Shanaka (Sri Lanka, Seam All-rounder ✈️)
      '287', // 8. Jofra Archer (England, Express Pace ✈️)
      '288', // 9. Mohammed Shami (India, Seam & Swing Master)
      '48',  // 10. Sandeep Sharma (India, Death Knuckleball Bowler)
      '9',   // 11. Ravi Bishnoi (India, Googly Specialist)
    ],
    impactPlayerId: '205', // Shubham Dubey (India, Power Hitter)
    tacticalNotes: 'High-octane bowling attack led by Jofra Archer and Mohammed Shami, balanced by Ravindra Jadeja all-round masterclass.',
  },
};

// Aliases lookup map
const TEAM_ALIAS_MAP: Record<string, string> = {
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

export function resolveTeamIdForProbable11(rawTeamId?: string | null): string {
  if (!rawTeamId) return '1';
  const clean = String(rawTeamId).trim().toLowerCase();
  if (CANONICAL_PROBABLE_11[clean]) return clean;
  if (TEAM_ALIAS_MAP[clean]) return TEAM_ALIAS_MAP[clean];
  // Substring match
  for (const [alias, id] of Object.entries(TEAM_ALIAS_MAP)) {
    if (clean.includes(alias)) return id;
  }
  return clean;
}

export function getCanonicalProbable11(rawTeamId?: string | null): TeamProbable11Config {
  const resolved = resolveTeamIdForProbable11(rawTeamId);
  return CANONICAL_PROBABLE_11[resolved] || CANONICAL_PROBABLE_11['1'];
}
