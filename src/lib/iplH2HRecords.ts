export interface H2HRecord {
  opponentId: string;
  opponentShort: string;
  opponentName: string;
  opponentLogo: string;
  rivalryTitle?: string;
  totalMatches: number;
  wins: number;
  losses: number;
  noResult: number;
  winPercentage: number;
  lastEncounter?: string;
}

// Canonical IPL Head-to-Head Records Matrix across 10 teams
export const IPL_H2H_DATABASE: Record<string, Record<string, { total: number; wins: number; losses: number; nr: number; rivalry?: string }>> = {
  RCB: {
    CSK: { total: 34, wins: 11, losses: 22, nr: 1, rivalry: 'Southern Derby' },
    MI: { total: 33, wins: 14, losses: 19, nr: 0, rivalry: 'Megacity Clash' },
    KKR: { total: 34, wins: 14, losses: 20, nr: 0, rivalry: 'IPL Inaugural Derby' },
    SRH: { total: 24, wins: 11, losses: 13, nr: 0, rivalry: 'Deccan Showdown' },
    DC: { total: 31, wins: 19, losses: 11, nr: 1, rivalry: 'Capital Battle' },
    PBKS: { total: 33, wins: 16, losses: 17, nr: 0, rivalry: 'Northern Rivalry' },
    RR: { total: 31, wins: 16, losses: 13, nr: 2, rivalry: 'Royal Rivalry' },
    GT: { total: 5, wins: 3, losses: 2, nr: 0, rivalry: 'Modern Duel' },
    LSG: { total: 5, wins: 3, losses: 2, nr: 0, rivalry: 'High Voltage Clash' },
  },
  CSK: {
    MI: { total: 37, wins: 17, losses: 20, nr: 0, rivalry: 'El Clásico of IPL' },
    RCB: { total: 34, wins: 22, losses: 11, nr: 1, rivalry: 'Southern Derby' },
    KKR: { total: 31, wins: 19, losses: 11, nr: 1, rivalry: 'East-South Classic' },
    DC: { total: 30, wins: 20, losses: 10, nr: 0, rivalry: 'Yellow vs Blue' },
    PBKS: { total: 29, wins: 16, losses: 13, nr: 0, rivalry: 'Kings Showdown' },
    RR: { total: 29, wins: 16, losses: 13, nr: 0, rivalry: 'Founding Champions' },
    SRH: { total: 21, wins: 15, losses: 6, nr: 0, rivalry: 'Southern Rivalry' },
    GT: { total: 7, wins: 4, losses: 3, nr: 0, rivalry: 'Titans Clash' },
    LSG: { total: 4, wins: 1, losses: 2, nr: 1, rivalry: 'Nawabs vs Super Kings' },
  },
  MI: {
    CSK: { total: 37, wins: 20, losses: 17, nr: 0, rivalry: 'El Clásico of IPL' },
    RCB: { total: 33, wins: 19, losses: 14, nr: 0, rivalry: 'Megacity Clash' },
    KKR: { total: 33, wins: 23, losses: 10, nr: 0, rivalry: 'Coastal Rivalry' },
    DC: { total: 35, wins: 20, losses: 15, nr: 0, rivalry: 'Financial vs Political Capital' },
    PBKS: { total: 32, wins: 17, losses: 15, nr: 0, rivalry: 'Double Super Over Classic' },
    RR: { total: 29, wins: 15, losses: 13, nr: 1, rivalry: 'West Coast Derby' },
    SRH: { total: 23, wins: 13, losses: 10, nr: 0, rivalry: 'Champions Clash' },
    GT: { total: 5, wins: 2, losses: 3, nr: 0, rivalry: 'Gujarat-Maharashtra Derby' },
    LSG: { total: 5, wins: 1, losses: 4, nr: 0, rivalry: 'Super Giants Challenge' },
  },
  KKR: {
    MI: { total: 33, wins: 10, losses: 23, nr: 0, rivalry: 'Eden vs Wankhede' },
    RCB: { total: 34, wins: 20, losses: 14, nr: 0, rivalry: 'IPL Inaugural Derby' },
    CSK: { total: 31, wins: 11, losses: 19, nr: 1, rivalry: 'East-South Classic' },
    DC: { total: 33, wins: 18, losses: 14, nr: 1, rivalry: 'Eastern Corridor' },
    PBKS: { total: 33, wins: 21, losses: 12, nr: 0, rivalry: 'Knights vs Kings' },
    RR: { total: 29, wins: 14, losses: 14, nr: 1, rivalry: 'Purple vs Pink' },
    SRH: { total: 28, wins: 19, losses: 9, nr: 0, rivalry: '2024 Final Rematch' },
    GT: { total: 4, wins: 2, losses: 2, nr: 0, rivalry: 'Rinku 5-Sixes Classic' },
    LSG: { total: 5, wins: 2, losses: 3, nr: 0, rivalry: 'Eastern Derby' },
  },
  SRH: {
    RCB: { total: 24, wins: 13, losses: 11, nr: 0, rivalry: 'Deccan Showdown' },
    CSK: { total: 21, wins: 6, losses: 15, nr: 0, rivalry: 'Southern Rivalry' },
    MI: { total: 23, wins: 10, losses: 13, nr: 0, rivalry: 'Champions Clash' },
    KKR: { total: 28, wins: 9, losses: 19, nr: 0, rivalry: 'Orange vs Purple' },
    DC: { total: 24, wins: 13, losses: 11, nr: 0, rivalry: 'Capital Showdown' },
    PBKS: { total: 23, wins: 16, losses: 7, nr: 0, rivalry: 'Orange Army vs Kings' },
    RR: { total: 20, wins: 11, losses: 9, nr: 0, rivalry: 'Desert vs Deccan' },
    GT: { total: 5, wins: 2, losses: 3, nr: 0, rivalry: 'Orange vs Navy' },
    LSG: { total: 4, wins: 1, losses: 3, nr: 0, rivalry: 'Nawab Clashes' },
  },
  DC: {
    RCB: { total: 31, wins: 11, losses: 19, nr: 1, rivalry: 'Capital Battle' },
    CSK: { total: 30, wins: 10, losses: 20, nr: 0, rivalry: 'Yellow vs Blue' },
    MI: { total: 35, wins: 15, losses: 20, nr: 0, rivalry: 'Political vs Financial' },
    KKR: { total: 33, wins: 14, losses: 18, nr: 1, rivalry: 'Eastern Corridor' },
    PBKS: { total: 32, wins: 16, losses: 16, nr: 0, rivalry: 'Northern Derby' },
    RR: { total: 29, wins: 14, losses: 15, nr: 0, rivalry: 'North-West Derby' },
    SRH: { total: 24, wins: 11, losses: 13, nr: 0, rivalry: 'Capital Showdown' },
    GT: { total: 4, wins: 2, losses: 2, nr: 0, rivalry: 'Titans vs Capitals' },
    LSG: { total: 5, wins: 2, losses: 3, nr: 0, rivalry: 'Yamuna Express Derby' },
  },
  GT: {
    CSK: { total: 7, wins: 3, losses: 4, nr: 0, rivalry: '2023 Final Rematch' },
    MI: { total: 5, wins: 3, losses: 2, nr: 0, rivalry: 'West Coast Duel' },
    RCB: { total: 5, wins: 2, losses: 3, nr: 0, rivalry: 'Modern Duel' },
    KKR: { total: 4, wins: 2, losses: 2, nr: 0, rivalry: 'High Octane Rivalry' },
    RR: { total: 6, wins: 5, losses: 1, nr: 0, rivalry: '2022 Final Rematch' },
    DC: { total: 4, wins: 2, losses: 2, nr: 0, rivalry: 'Titans vs Capitals' },
    PBKS: { total: 5, wins: 3, losses: 2, nr: 0, rivalry: 'Lions vs Titans' },
    SRH: { total: 5, wins: 3, losses: 2, nr: 0, rivalry: 'Navy vs Orange' },
    LSG: { total: 5, wins: 4, losses: 1, nr: 0, rivalry: '2022 Expansion Classico' },
  },
  LSG: {
    CSK: { total: 4, wins: 2, losses: 1, nr: 1, rivalry: 'Nawabs vs Super Kings' },
    MI: { total: 5, wins: 4, losses: 1, nr: 0, rivalry: 'Super Giants Challenge' },
    RCB: { total: 5, wins: 2, losses: 3, nr: 0, rivalry: 'High Voltage Clash' },
    KKR: { total: 5, wins: 3, losses: 2, nr: 0, rivalry: 'Eastern Derby' },
    GT: { total: 5, wins: 1, losses: 4, nr: 0, rivalry: '2022 Expansion Classico' },
    DC: { total: 5, wins: 3, losses: 2, nr: 0, rivalry: 'Yamuna Express Derby' },
    PBKS: { total: 4, wins: 3, losses: 1, nr: 0, rivalry: 'Northern Showdown' },
    RR: { total: 5, wins: 1, losses: 4, nr: 0, rivalry: 'Royals vs Giants' },
    SRH: { total: 4, wins: 3, losses: 1, nr: 0, rivalry: 'Nawab Clashes' },
  },
  PBKS: {
    RCB: { total: 33, wins: 17, losses: 16, nr: 0, rivalry: 'Northern Rivalry' },
    CSK: { total: 29, wins: 13, losses: 16, nr: 0, rivalry: 'Kings Showdown' },
    MI: { total: 32, wins: 15, losses: 17, nr: 0, rivalry: 'Double Super Over Classic' },
    KKR: { total: 33, wins: 12, losses: 21, nr: 0, rivalry: 'Knights vs Kings' },
    DC: { total: 32, wins: 16, losses: 16, nr: 0, rivalry: 'Northern Derby' },
    RR: { total: 28, wins: 12, losses: 16, nr: 0, rivalry: 'Royal Kings Derby' },
    SRH: { total: 23, wins: 7, losses: 16, nr: 0, rivalry: 'Kings vs Orange Army' },
    GT: { total: 5, wins: 2, losses: 3, nr: 0, rivalry: 'Lions vs Titans' },
    LSG: { total: 4, wins: 1, losses: 3, nr: 0, rivalry: 'Northern Showdown' },
  },
  RR: {
    RCB: { total: 31, wins: 13, losses: 16, nr: 2, rivalry: 'Royal Rivalry' },
    CSK: { total: 29, wins: 13, losses: 16, nr: 0, rivalry: 'Founding Champions' },
    MI: { total: 29, wins: 13, losses: 15, nr: 1, rivalry: 'West Coast Derby' },
    KKR: { total: 29, wins: 14, losses: 14, nr: 1, rivalry: 'Pink vs Purple' },
    DC: { total: 29, wins: 15, losses: 14, nr: 0, rivalry: 'North-West Derby' },
    PBKS: { total: 28, wins: 16, losses: 12, nr: 0, rivalry: 'Royal Kings Derby' },
    SRH: { total: 20, wins: 9, losses: 11, nr: 0, rivalry: 'Desert vs Deccan' },
    GT: { total: 6, wins: 1, losses: 5, nr: 0, rivalry: '2022 Final Rematch' },
    LSG: { total: 5, wins: 4, losses: 1, nr: 0, rivalry: 'Royals vs Giants' },
  },
};

const RIVAL_NAME_MAP: Record<string, { name: string; logo: string; id: string }> = {
  RCB: { name: 'Royal Challengers Bengaluru', logo: '/logos/rcb_logo_premium.svg', id: '1' },
  CSK: { name: 'Chennai Super Kings', logo: '/logos/csk_logo_2026_modern.svg', id: '10' },
  MI: { name: 'Mumbai Indians', logo: '/logos/mi_logo_2026_modern.svg', id: '2' },
  KKR: { name: 'Kolkata Knight Riders', logo: '/logos/kkr_logo_2026_modern.svg', id: '4' },
  SRH: { name: 'Sunrisers Hyderabad', logo: '/logos/srh_logo_2026_modern.svg', id: '3' },
  DC: { name: 'Delhi Capitals', logo: '/logos/dc_logo_2026_modern.svg', id: '7' },
  GT: { name: 'Gujarat Titans', logo: '/logos/gt_logo_2026_modern.svg', id: '4_gt' },
  LSG: { name: 'Lucknow Super Giants', logo: '/logos/lsg_logo_2026_modern.svg', id: '9' },
  PBKS: { name: 'Punjab Kings', logo: '/logos/pbks_logo_2026_modern.svg', id: '5' },
  RR: { name: 'Rajasthan Royals', logo: '/logos/rr_logo_2026_modern.svg', id: '8' },
};

export function getTeamH2HRecords(teamCodeOrId?: string): H2HRecord[] {
  if (!teamCodeOrId) return [];
  const raw = String(teamCodeOrId).toUpperCase().trim();
  
  let myCode = 'RCB';
  if (raw.includes('RCB') || raw === '1') myCode = 'RCB';
  else if (raw.includes('CSK') || raw === '10') myCode = 'CSK';
  else if (raw.includes('MI') || raw === '2') myCode = 'MI';
  else if (raw.includes('KKR') || raw === '4') myCode = 'KKR';
  else if (raw.includes('SRH') || raw === '3') myCode = 'SRH';
  else if (raw.includes('DC') || raw === '7') myCode = 'DC';
  else if (raw.includes('GT') || raw === '4_GT') myCode = 'GT';
  else if (raw.includes('LSG') || raw === '9') myCode = 'LSG';
  else if (raw.includes('PBKS') || raw === '5') myCode = 'PBKS';
  else if (raw.includes('RR') || raw === '8') myCode = 'RR';

  const matchups = IPL_H2H_DATABASE[myCode] || {};
  return Object.entries(matchups).map(([oppCode, record]) => {
    const oppMeta = RIVAL_NAME_MAP[oppCode] || { name: oppCode, logo: '', id: oppCode.toLowerCase() };
    const winPercentage = record.total > 0 ? Math.round((record.wins / record.total) * 100) : 0;
    return {
      opponentId: oppMeta.id,
      opponentShort: oppCode,
      opponentName: oppMeta.name,
      opponentLogo: oppMeta.logo,
      rivalryTitle: record.rivalry,
      totalMatches: record.total,
      wins: record.wins,
      losses: record.losses,
      noResult: record.nr,
      winPercentage,
    };
  });
}
