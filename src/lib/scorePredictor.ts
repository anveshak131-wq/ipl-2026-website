import type { Match, Player } from '../types';
import { IPL_H2H_DATABASE } from './iplH2HRecords';

export interface PastMatch {
  battingTeam: string;
  bowlingTeam: string;
  venue: string;
  runsScored: number;
}

export interface PredictionResult {
  predictedScore: number;
  range: string;
  factors: {
    teamBattingAverage: number;
    opponentConcededAverage: number;
    venueAverage: number;
    dataPointsUsed: number;
  };
  note?: string;
}

export interface VenuePredictionProfile {
  key: string;
  label: string;
  parFirstInnings: number;
  wplParFirstInnings: number;
  powerplayAvg: number;
  deathAvg: number;
  bowlFirstPct: number;
  chaseWinPct: number;
  pitchStyle: 'Batting Paradise' | 'Balanced' | 'Spin & Grip' | 'Pace & Bounce';
  dewSensitivity: 'High' | 'Moderate' | 'Low';
}

export interface TeamScoreScenario {
  teamShortName: string;
  expectedScore: number;
  low: number;
  high: number;
  ppRange: string;
  midRange: string;
  deathRange: string;
}

export interface PreMatchInsight {
  venueProfile: VenuePredictionProfile;
  parFirstInnings: number;
  parRange: string;
  team1Scenario: TeamScoreScenario;
  team2Scenario: TeamScoreScenario;
  tossPrediction: {
    recommendedDecision: 'bowl' | 'bat';
    bowlFirstPct: number;
    batFirstPct: number;
    confidence: 'High' | 'Moderate' | 'Toss-Up';
    chasingWinEdgePct: number;
    dewRisk: 'High' | 'Moderate' | 'Low';
    isDayMatch: boolean;
    reasons: string[];
  };
  winProbability: {
    team1Pct: number;
    team2Pct: number;
    basisLabel: string;
  };
  dataPointsUsed: number;
}

export interface LiveTelemetryPrediction {
  currentInnings: '1' | '2';
  battingTeamShort: string;
  bowlingTeamShort: string;
  projectedScore: number;
  projectedLow: number;
  projectedHigh: number;
  atCurrentRR: number;
  atParRR: number;
  withDeathSurge: number;
  momentumLabel: 'Surging' | 'Ahead of Par' | 'Steady' | 'Under Pressure';
  team1WinProbPct: number;
  team2WinProbPct: number;
  chaseDifficulty?: 'In Control' | 'Balanced Chase' | 'Steep Ask' | 'Clutch Finish';
  statusNote: string;
}

const VENUE_PROFILES: Array<{ aliases: string[]; profile: VenuePredictionProfile }> = [
  {
    aliases: ['chinnaswamy', 'bengaluru', 'bangalore'],
    profile: {
      key: 'bengaluru',
      label: 'M. Chinnaswamy Stadium',
      parFirstInnings: 202,
      wplParFirstInnings: 164,
      powerplayAvg: 57,
      deathAvg: 63,
      bowlFirstPct: 86,
      chaseWinPct: 58,
      pitchStyle: 'Batting Paradise',
      dewSensitivity: 'High',
    },
  },
  {
    aliases: ['wankhede', 'mumbai'],
    profile: {
      key: 'wankhede',
      label: 'Wankhede Stadium',
      parFirstInnings: 197,
      wplParFirstInnings: 166,
      powerplayAvg: 55,
      deathAvg: 60,
      bowlFirstPct: 88,
      chaseWinPct: 62,
      pitchStyle: 'Batting Paradise',
      dewSensitivity: 'High',
    },
  },
  {
    aliases: ['uppal', 'rajiv gandhi', 'hyderabad'],
    profile: {
      key: 'hyderabad',
      label: 'Rajiv Gandhi Intl. Stadium',
      parFirstInnings: 204,
      wplParFirstInnings: 162,
      powerplayAvg: 58,
      deathAvg: 62,
      bowlFirstPct: 82,
      chaseWinPct: 57,
      pitchStyle: 'Batting Paradise',
      dewSensitivity: 'Moderate',
    },
  },
  {
    aliases: ['eden gardens', 'kolkata'],
    profile: {
      key: 'kolkata',
      label: 'Eden Gardens',
      parFirstInnings: 198,
      wplParFirstInnings: 160,
      powerplayAvg: 56,
      deathAvg: 61,
      bowlFirstPct: 84,
      chaseWinPct: 60,
      pitchStyle: 'Batting Paradise',
      dewSensitivity: 'High',
    },
  },
  {
    aliases: ['narendra modi', 'motera', 'ahmedabad'],
    profile: {
      key: 'ahmedabad',
      label: 'Narendra Modi Stadium',
      parFirstInnings: 194,
      wplParFirstInnings: 160,
      powerplayAvg: 54,
      deathAvg: 58,
      bowlFirstPct: 79,
      chaseWinPct: 56,
      pitchStyle: 'Balanced',
      dewSensitivity: 'High',
    },
  },
  {
    aliases: ['arun jaitley', 'kotla', 'delhi'],
    profile: {
      key: 'delhi',
      label: 'Arun Jaitley Stadium',
      parFirstInnings: 195,
      wplParFirstInnings: 165,
      powerplayAvg: 55,
      deathAvg: 59,
      bowlFirstPct: 78,
      chaseWinPct: 55,
      pitchStyle: 'Batting Paradise',
      dewSensitivity: 'Moderate',
    },
  },
  {
    aliases: ['chidambaram', 'chepauk', 'chennai'],
    profile: {
      key: 'chennai',
      label: 'M. A. Chidambaram Stadium',
      parFirstInnings: 174,
      wplParFirstInnings: 148,
      powerplayAvg: 48,
      deathAvg: 52,
      bowlFirstPct: 58,
      chaseWinPct: 47,
      pitchStyle: 'Spin & Grip',
      dewSensitivity: 'Moderate',
    },
  },
  {
    aliases: ['ekana', 'atal bihari', 'lucknow'],
    profile: {
      key: 'lucknow',
      label: 'BRSABV Ekana Stadium',
      parFirstInnings: 176,
      wplParFirstInnings: 150,
      powerplayAvg: 47,
      deathAvg: 52,
      bowlFirstPct: 62,
      chaseWinPct: 49,
      pitchStyle: 'Spin & Grip',
      dewSensitivity: 'Low',
    },
  },
  {
    aliases: ['sawai mansingh', 'jaipur'],
    profile: {
      key: 'jaipur',
      label: 'Sawai Mansingh Stadium',
      parFirstInnings: 185,
      wplParFirstInnings: 154,
      powerplayAvg: 50,
      deathAvg: 55,
      bowlFirstPct: 74,
      chaseWinPct: 55,
      pitchStyle: 'Balanced',
      dewSensitivity: 'Moderate',
    },
  },
  {
    aliases: ['mullanpur', 'yadavindra', 'mohali', 'punjab cricket'],
    profile: {
      key: 'mullanpur',
      label: 'PCA New Stadium, Mullanpur',
      parFirstInnings: 189,
      wplParFirstInnings: 156,
      powerplayAvg: 52,
      deathAvg: 57,
      bowlFirstPct: 78,
      chaseWinPct: 56,
      pitchStyle: 'Pace & Bounce',
      dewSensitivity: 'High',
    },
  },
  {
    aliases: ['dharamsala', 'himachal'],
    profile: {
      key: 'dharamsala',
      label: 'HPCA Stadium, Dharamsala',
      parFirstInnings: 193,
      wplParFirstInnings: 156,
      powerplayAvg: 53,
      deathAvg: 58,
      bowlFirstPct: 80,
      chaseWinPct: 55,
      pitchStyle: 'Pace & Bounce',
      dewSensitivity: 'High',
    },
  },
  {
    aliases: ['visakhapatnam', 'vizag', 'dr. y.s'],
    profile: {
      key: 'visakhapatnam',
      label: 'ACA-VDCA Stadium, Vizag',
      parFirstInnings: 190,
      wplParFirstInnings: 156,
      powerplayAvg: 52,
      deathAvg: 56,
      bowlFirstPct: 79,
      chaseWinPct: 56,
      pitchStyle: 'Balanced',
      dewSensitivity: 'High',
    },
  },
  {
    aliases: ['barsapara', 'guwahati'],
    profile: {
      key: 'guwahati',
      label: 'Barsapara Stadium, Guwahati',
      parFirstInnings: 186,
      wplParFirstInnings: 154,
      powerplayAvg: 51,
      deathAvg: 56,
      bowlFirstPct: 81,
      chaseWinPct: 57,
      pitchStyle: 'Balanced',
      dewSensitivity: 'High',
    },
  },
  {
    aliases: ['dy patil', 'navi mumbai'],
    profile: {
      key: 'dy-patil',
      label: 'DY Patil Stadium',
      parFirstInnings: 188,
      wplParFirstInnings: 164,
      powerplayAvg: 52,
      deathAvg: 56,
      bowlFirstPct: 82,
      chaseWinPct: 59,
      pitchStyle: 'Batting Paradise',
      dewSensitivity: 'High',
    },
  },
  {
    aliases: ['kotambi', 'bca', 'vadodara'],
    profile: {
      key: 'vadodara',
      label: 'BCA Stadium, Vadodara',
      parFirstInnings: 184,
      wplParFirstInnings: 160,
      powerplayAvg: 50,
      deathAvg: 55,
      bowlFirstPct: 76,
      chaseWinPct: 56,
      pitchStyle: 'Balanced',
      dewSensitivity: 'Moderate',
    },
  },
];

const DEFAULT_VENUE_PROFILE: VenuePredictionProfile = {
  key: 'default',
  label: 'T20 Venue',
  parFirstInnings: 188,
  wplParFirstInnings: 158,
  powerplayAvg: 52,
  deathAvg: 56,
  bowlFirstPct: 78,
  chaseWinPct: 55,
  pitchStyle: 'Balanced',
  dewSensitivity: 'Moderate',
};

export function resolveVenueProfile(venueName?: string | null): VenuePredictionProfile {
  const lower = String(venueName || '').toLowerCase();
  if (!lower) return DEFAULT_VENUE_PROFILE;
  const hit = VENUE_PROFILES.find((entry) => entry.aliases.some((alias) => lower.includes(alias)));
  return hit ? hit.profile : { ...DEFAULT_VENUE_PROFILE, label: venueName || 'T20 Venue' };
}

/**
 * Legacy helper preserved for backward compatibility
 */
export function predictTeamScore(
  targetTeam: string,
  opponent: string,
  venue: string,
  pastMatches: PastMatch[]
): PredictionResult {
  const venueProfile = resolveVenueProfile(venue);
  const baseline = venueProfile.parFirstInnings;

  if (!pastMatches || pastMatches.length === 0) {
    const low = baseline - 10;
    const high = baseline + 10;
    return {
      predictedScore: baseline,
      range: `${low} - ${high}`,
      factors: {
        teamBattingAverage: baseline,
        opponentConcededAverage: baseline,
        venueAverage: baseline,
        dataPointsUsed: 0,
      },
      note: 'Using 2023+ Impact Player venue baseline.',
    };
  }

  const allScores = pastMatches.map((m) => m.runsScored);
  const tournamentAvg = allScores.reduce((a, b) => a + b, 0) / allScores.length;

  const teamMatches = pastMatches.filter((m) => m.battingTeam === targetTeam);
  const teamAvg =
    teamMatches.length > 0
      ? teamMatches.reduce((a, m) => a + m.runsScored, 0) / teamMatches.length
      : tournamentAvg;

  const opponentMatches = pastMatches.filter((m) => m.bowlingTeam === opponent);
  const opponentConcededAvg =
    opponentMatches.length > 0
      ? opponentMatches.reduce((a, m) => a + m.runsScored, 0) / opponentMatches.length
      : tournamentAvg;

  const venueMatches = pastMatches.filter((m) => m.venue.toLowerCase().includes(venueProfile.key));
  const venueAvg =
    venueMatches.length > 0
      ? venueMatches.reduce((a, m) => a + m.runsScored, 0) / venueMatches.length
      : baseline;

  const predictedScore = Math.round(teamAvg * 0.35 + opponentConcededAvg * 0.35 + venueAvg * 0.30);
  return {
    predictedScore,
    range: `${predictedScore - 10} - ${predictedScore + 10}`,
    factors: {
      teamBattingAverage: Math.round(teamAvg),
      opponentConcededAverage: Math.round(opponentConcededAvg),
      venueAverage: Math.round(venueAvg),
      dataPointsUsed: pastMatches.length,
    },
  };
}

/**
 * Extract completed innings samples from Match[] for live calibration
 */
export function buildPastMatchSamples(matches: Match[]): PastMatch[] {
  const samples: PastMatch[] = [];
  for (const m of matches || []) {
    if (!m || m.status !== 'completed') continue;
    const t1 = m.team1?.shortName;
    const t2 = m.team2?.shortName;
    if (!t1 || !t2) continue;

    if (m.score?.team1?.runs && m.score.team1.runs > 40) {
      samples.push({ battingTeam: t1, bowlingTeam: t2, venue: m.venue || '', runsScored: m.score.team1.runs });
    } else if (m.team1Score) {
      const parsed = Number(String(m.team1Score).split('/')[0]);
      if (Number.isFinite(parsed) && parsed > 40) {
        samples.push({ battingTeam: t1, bowlingTeam: t2, venue: m.venue || '', runsScored: parsed });
      }
    }

    if (m.score?.team2?.runs && m.score.team2.runs > 40) {
      samples.push({ battingTeam: t2, bowlingTeam: t1, venue: m.venue || '', runsScored: m.score.team2.runs });
    } else if (m.team2Score) {
      const parsed = Number(String(m.team2Score).split('/')[0]);
      if (Number.isFinite(parsed) && parsed > 40) {
        samples.push({ battingTeam: t2, bowlingTeam: t1, venue: m.venue || '', runsScored: parsed });
      }
    }
  }
  return samples;
}

/**
 * T20 WASP / DLS-inspired remaining scoring resource fraction (0 to 1)
 */
export function getT20ResourceRemainingFraction(
  ballsRemaining: number,
  wicketsLost: number,
  maxOvers = 20
): number {
  const totalBalls = Math.max(6, maxOvers * 6);
  const clampedBalls = Math.max(0, Math.min(totalBalls, ballsRemaining));
  const clampedWickets = Math.max(0, Math.min(10, wicketsLost));
  if (clampedBalls === 0 || clampedWickets >= 10) return 0;

  const overFrac = clampedBalls / totalBalls;
  // Wicket capacity factors: losing early wickets trims acceleration ceiling non-linearly
  const wicketWeights = [1.0, 0.96, 0.90, 0.82, 0.72, 0.60, 0.46, 0.32, 0.19, 0.08];
  const wicketFactor = wicketWeights[clampedWickets] ?? 0.08;

  // Convex curve reflects back-end T20 death-over acceleration
  const curve = Math.pow(overFrac, 0.82);
  return Math.max(0, Math.min(1, curve * wicketFactor));
}

function parseTeamRatingBonus(players?: Player[]): number {
  if (!players || players.length === 0) return 0;
  let totalBatSr = 0;
  let batters = 0;
  for (const p of players.slice(0, 14)) {
    const sr = Number(p.stats?.strikeRate || (p.stats as { t20StrikeRate?: number } | undefined)?.t20StrikeRate || 0);
    if (sr > 80 && sr < 260) {
      totalBatSr += sr;
      batters += 1;
    }
  }
  if (batters === 0) return 0;
  const avgSr = totalBatSr / batters;
  // Map strike rate deviation from 134 to +-6 runs adjustment
  return Math.max(-6, Math.min(7, Math.round((avgSr - 134) * 0.25)));
}

function buildScenario(
  teamShortName: string,
  expectedScore: number,
  profile: VenuePredictionProfile
): TeamScoreScenario {
  const clamped = Math.max(110, Math.min(255, Math.round(expectedScore)));
  const low = clamped - 9;
  const high = clamped + 9;
  const ratio = clamped / Math.max(120, profile.parFirstInnings);
  const pp = Math.round(profile.powerplayAvg * ratio);
  const death = Math.round(profile.deathAvg * ratio);
  const mid = Math.max(45, clamped - pp - death);

  return {
    teamShortName,
    expectedScore: clamped,
    low,
    high,
    ppRange: `${pp - 4}–${pp + 5}`,
    midRange: `${mid - 6}–${mid + 6}`,
    deathRange: `${death - 5}–${death + 6}`,
  };
}

function isDayFixture(time?: string): boolean {
  if (!time) return false;
  const hour = Number(String(time).split(':')[0]);
  return Number.isFinite(hour) && hour >= 12 && hour <= 16;
}

export function predictPreMatchInsight(params: {
  match: Match;
  allMatches?: Match[];
  weather?: {
    temperature?: number;
    humidity?: number;
    description?: string;
    aiPrediction?: { dewFactor?: number };
  } | null;
  team1Players?: Player[];
  team2Players?: Player[];
}): PreMatchInsight {
  const { match, allMatches = [], weather, team1Players, team2Players } = params;
  const venueProfile = resolveVenueProfile(match.venue);
  const isWpl = match.league === 'wpl';
  const baseVenuePar = isWpl ? venueProfile.wplParFirstInnings : venueProfile.parFirstInnings;

  const team1Short = match.team1?.shortName || 'Team 1';
  const team2Short = match.team2?.shortName || 'Team 2';

  const pastSamples = buildPastMatchSamples(allMatches.filter((m) => m.league === match.league));
  const team1BatSamples = pastSamples.filter((s) => s.battingTeam === team1Short);
  const team2BatSamples = pastSamples.filter((s) => s.battingTeam === team2Short);
  const venueSamples = pastSamples.filter((s) =>
    s.venue.toLowerCase().includes(venueProfile.key === 'default' ? '___' : venueProfile.key)
  );

  // Calibrated venue baseline blended lightly with actual season data if available
  const venueBlendedPar =
    venueSamples.length >= 3
      ? Math.round(
          baseVenuePar * 0.65 +
            (venueSamples.reduce((a, b) => a + b.runsScored, 0) / venueSamples.length) * 0.35
        )
      : baseVenuePar;

  const dayMatch = isDayFixture(match.time);
  const humidity = Number(weather?.humidity);
  const weatherDewFactor = Number(weather?.aiPrediction?.dewFactor);

  // Dew risk calculation
  let dewRisk: 'High' | 'Moderate' | 'Low' = dayMatch ? 'Low' : venueProfile.dewSensitivity;
  if (!dayMatch) {
    if ((Number.isFinite(humidity) && humidity >= 68) || (Number.isFinite(weatherDewFactor) && weatherDewFactor >= 70)) {
      dewRisk = 'High';
    } else if (Number.isFinite(humidity) && humidity < 45) {
      dewRisk = 'Low';
    }
  }

  // Slight weather adjustment to par score
  let weatherParDelta = dayMatch ? -3 : dewRisk === 'High' ? 3 : 0;
  if (weather?.description?.toLowerCase().includes('rain') || weather?.description?.toLowerCase().includes('overcast')) {
    weatherParDelta -= 4;
  }

  const t1RosterDelta = parseTeamRatingBonus(team1Players);
  const t2RosterDelta = parseTeamRatingBonus(team2Players);

  const t1FormDelta =
    team1BatSamples.length >= 2
      ? Math.max(
          -8,
          Math.min(8, Math.round((team1BatSamples.reduce((a, b) => a + b.runsScored, 0) / team1BatSamples.length - baseVenuePar) * 0.3))
        )
      : 0;
  const t2FormDelta =
    team2BatSamples.length >= 2
      ? Math.max(
          -8,
          Math.min(8, Math.round((team2BatSamples.reduce((a, b) => a + b.runsScored, 0) / team2BatSamples.length - baseVenuePar) * 0.3))
        )
      : 0;

  const adjustedPar = Math.round(venueBlendedPar + weatherParDelta);
  const team1Scenario = buildScenario(team1Short, adjustedPar + t1RosterDelta + t1FormDelta, venueProfile);
  const team2Scenario = buildScenario(team2Short, adjustedPar + t2RosterDelta + t2FormDelta, venueProfile);

  // Toss Decision Model
  let bowlFirstPct = venueProfile.bowlFirstPct;
  if (dayMatch) {
    bowlFirstPct -= 20;
  } else if (dewRisk === 'High') {
    bowlFirstPct += 5;
  } else if (dewRisk === 'Low') {
    bowlFirstPct -= 7;
  }
  bowlFirstPct = Math.max(32, Math.min(92, Math.round(bowlFirstPct)));
  const batFirstPct = 100 - bowlFirstPct;
  const recommendedDecision: 'bowl' | 'bat' = bowlFirstPct >= 50 ? 'bowl' : 'bat';

  const confidence: 'High' | 'Moderate' | 'Toss-Up' =
    Math.abs(bowlFirstPct - 50) >= 24 ? 'High' : Math.abs(bowlFirstPct - 50) >= 10 ? 'Moderate' : 'Toss-Up';

  const chasingWinEdgePct = Math.max(
    -10,
    Math.min(15, venueProfile.chaseWinPct - 50 + (dewRisk === 'High' && !dayMatch ? 4 : dayMatch ? -4 : 0))
  );

  const reasons: string[] = [];
  if (dayMatch) {
    reasons.push(`Afternoon fixture (${match.time || '15:30'} IST) minimizes 2nd-innings dew.`);
  } else if (dewRisk === 'High') {
    reasons.push(
      Number.isFinite(humidity)
        ? `High evening humidity (${Math.round(humidity)}%) makes gripping the wet ball difficult after over 10.`
        : `High evening dew expectation at ${venueProfile.label} boosts chasing efficiency.`
    );
  }
  reasons.push(
    `${venueProfile.label} (${venueProfile.pitchStyle}): chasing sides win ~${venueProfile.chaseWinPct}% in modern T20s.`
  );
  if (!isWpl) {
    reasons.push('Impact Player depth increases chase survivability even for 195+ targets.');
  }

  // Pre-match Win Probability (H2H + roster + toss adjustment if toss already happened)
  let team1WinShare = 50;
  let basisLabel = 'Pre-match Form & Venue';

  if (!isWpl) {
    const h2h = IPL_H2H_DATABASE[team1Short.toUpperCase()]?.[team2Short.toUpperCase()];
    if (h2h && h2h.total > 0) {
      const h2hPct = (h2h.wins / h2h.total) * 100;
      team1WinShare = Math.round(50 * 0.65 + h2hPct * 0.35);
      basisLabel = `H2H (${h2h.wins}-${h2h.losses}) + Venue Model`;
    }
  }

  team1WinShare += Math.round((t1RosterDelta - t2RosterDelta) * 0.6);

  // If toss already occurred, apply chasing/venue bias
  const actualToss = match.matchState?.toss;
  if (actualToss?.winner && actualToss?.decision) {
    const chasingTeam: 'team1' | 'team2' =
      actualToss.decision === 'bowl'
        ? actualToss.winner
        : actualToss.winner === 'team1'
          ? 'team2'
          : 'team1';
    const edgeShift = Math.round(chasingWinEdgePct * 0.55);
    team1WinShare += chasingTeam === 'team1' ? edgeShift : -edgeShift;
    basisLabel = `Post-Toss Adjusted (${chasingTeam === 'team1' ? team1Short : team2Short} chasing)`;
  }

  const team1Pct = Math.max(25, Math.min(75, team1WinShare));
  const team2Pct = 100 - team1Pct;

  return {
    venueProfile,
    parFirstInnings: adjustedPar,
    parRange: `${adjustedPar - 8}–${adjustedPar + 8}`,
    team1Scenario,
    team2Scenario,
    tossPrediction: {
      recommendedDecision,
      bowlFirstPct,
      batFirstPct,
      confidence,
      chasingWinEdgePct,
      dewRisk,
      isDayMatch: dayMatch,
      reasons: reasons.slice(0, 3),
    },
    winProbability: {
      team1Pct,
      team2Pct,
      basisLabel,
    },
    dataPointsUsed: pastSamples.length,
  };
}

export function predictLiveMatchTelemetry(params: {
  match: Match;
  preMatch: PreMatchInsight;
  currentInnings: '1' | '2';
  battingTeamKey: 'team1' | 'team2';
  innings1Runs: number;
  innings1Wickets: number;
  innings1LegalBalls: number;
  innings2Runs: number;
  innings2Wickets: number;
  innings2LegalBalls: number;
  maxOvers?: number;
  lastSixRuns?: number;
}): LiveTelemetryPrediction {
  const {
    match,
    preMatch,
    currentInnings,
    battingTeamKey,
    innings1Runs,
    innings1Wickets,
    innings1LegalBalls,
    innings2Runs,
    innings2Wickets,
    innings2LegalBalls,
    maxOvers = 20,
    lastSixRuns = 8,
  } = params;

  const team1Short = match.team1?.shortName || 'Team 1';
  const team2Short = match.team2?.shortName || 'Team 2';
  const totalBalls = Math.max(6, maxOvers * 6);
  const battingTeamShort = battingTeamKey === 'team1' ? team1Short : team2Short;
  const bowlingTeamShort = battingTeamKey === 'team1' ? team2Short : team1Short;
  const basePar = Math.round(preMatch.parFirstInnings * (maxOvers / 20));

  if (currentInnings === '1') {
    const ballsRemaining = Math.max(0, totalBalls - innings1LegalBalls);
    const crr = innings1LegalBalls > 0 ? (innings1Runs / innings1LegalBalls) * 6 : basePar / maxOvers;
    const atCurrentRR = Math.round(crr * maxOvers);

    const resFrac = getT20ResourceRemainingFraction(ballsRemaining, innings1Wickets, maxOvers);
    const resUsed = Math.max(0.05, 1 - resFrac);
    const expectedFromRemaining = Math.round(basePar * resFrac);

    // Blend current scoring pace vs WASP resource expectation
    const paceRatio = innings1LegalBalls >= 12 ? Math.max(0.68, Math.min(1.38, innings1Runs / Math.max(8, basePar * resUsed))) : 1;
    const momentumBlend = 0.55 + 0.45 * paceRatio;
    const projectedScore =
      ballsRemaining === 0
        ? innings1Runs
        : Math.max(innings1Runs, Math.round(innings1Runs + expectedFromRemaining * momentumBlend));

    const atParRR = Math.max(innings1Runs, Math.round(innings1Runs + (basePar / maxOvers) * (ballsRemaining / 6)));
    const deathBoostFactor = innings1Wickets <= 4 ? 1.18 : innings1Wickets <= 6 ? 1.05 : 0.85;
    const withDeathSurge = Math.max(
      projectedScore,
      Math.round(innings1Runs + expectedFromRemaining * Math.max(paceRatio, 1) * deathBoostFactor)
    );

    const spread = Math.max(4, Math.round(10 * resFrac));
    const momentumLabel: LiveTelemetryPrediction['momentumLabel'] =
      lastSixRuns >= 12 || paceRatio >= 1.14
        ? 'Surging'
        : paceRatio >= 1.0
          ? 'Ahead of Par'
          : innings1Wickets >= 4 && innings1LegalBalls <= 60
            ? 'Under Pressure'
            : 'Steady';

    // Convert projected 1st innings vs venue par + wickets into Team 1 vs Team 2 Win Prob
    const runAdvantage = projectedScore - basePar;
    const battingWinProb = Math.max(18, Math.min(82, Math.round(50 + runAdvantage * 0.9 - preMatch.tossPrediction.chasingWinEdgePct * 0.35)));
    const team1WinProbPct = battingTeamKey === 'team1' ? battingWinProb : 100 - battingWinProb;

    return {
      currentInnings: '1',
      battingTeamShort,
      bowlingTeamShort,
      projectedScore,
      projectedLow: Math.max(innings1Runs, projectedScore - spread),
      projectedHigh: projectedScore + spread,
      atCurrentRR,
      atParRR,
      withDeathSurge,
      momentumLabel,
      team1WinProbPct,
      team2WinProbPct: 100 - team1WinProbPct,
      statusNote: `Par at ${preMatch.venueProfile.label} is ${basePar}. ${battingTeamShort} tracking ${
        projectedScore >= basePar ? `+${projectedScore - basePar} ahead` : `${basePar - projectedScore} behind`
      } par.`,
    };
  }

  // 2nd Innings Chase Telemetry
  const target = innings1Runs + 1;
  const needed = Math.max(0, target - innings2Runs);
  const ballsRemaining = Math.max(0, totalBalls - innings2LegalBalls);
  const wicketsLeft = Math.max(0, 10 - innings2Wickets);

  const crr = innings2LegalBalls > 0 ? (innings2Runs / innings2LegalBalls) * 6 : 0;
  const rrr = ballsRemaining > 0 ? (needed / ballsRemaining) * 6 : needed > 0 ? 36 : 0;
  const resFrac = getT20ResourceRemainingFraction(ballsRemaining, innings2Wickets, maxOvers);

  // Expected runs chasing side can score from current state using venue par + dew bonus
  const dewChaseBoost = 1 + Math.max(0, preMatch.tossPrediction.chasingWinEdgePct) * 0.008;
  const expectedChaseCapacity = Math.round(basePar * dewChaseBoost * resFrac);
  const projectedScore =
    needed === 0
      ? innings2Runs
      : ballsRemaining === 0 || wicketsLeft === 0
        ? innings2Runs
        : Math.round(innings2Runs + expectedChaseCapacity * (innings2LegalBalls >= 12 ? Math.max(0.75, Math.min(1.25, crr / 9.2)) : 1));

  let battingWinProb = 50;
  if (needed === 0) {
    battingWinProb = 100;
  } else if (ballsRemaining === 0 || wicketsLeft === 0) {
    battingWinProb = 0;
  } else {
    const cushion = expectedChaseCapacity - needed;
    const rrrPenalty = Math.max(-30, (9.6 - rrr) * 3.8);
    const wicketBonus = (wicketsLeft - 5) * 4.5;
    const raw = 50 + cushion * 0.95 + rrrPenalty * 0.55 + wicketBonus * 0.5 + preMatch.tossPrediction.chasingWinEdgePct * 0.35;
    battingWinProb = Math.max(4, Math.min(96, Math.round(raw)));
  }

  const team1WinProbPct = battingTeamKey === 'team1' ? battingWinProb : 100 - battingWinProb;
  const team2WinProbPct = 100 - team1WinProbPct;

  const chaseDifficulty: LiveTelemetryPrediction['chaseDifficulty'] =
    rrr <= 7.5 || battingWinProb >= 72
      ? 'In Control'
      : rrr <= 10.5 && wicketsLeft >= 5
        ? 'Balanced Chase'
        : ballsRemaining <= 18 && Math.abs(battingWinProb - 50) <= 18
          ? 'Clutch Finish'
          : 'Steep Ask';

  const momentumLabel: LiveTelemetryPrediction['momentumLabel'] =
    lastSixRuns >= 12 || (rrr > 0 && crr >= rrr)
      ? 'Surging'
      : battingWinProb >= 55
        ? 'Ahead of Par'
        : battingWinProb < 35
          ? 'Under Pressure'
          : 'Steady';

  return {
    currentInnings: '2',
    battingTeamShort,
    bowlingTeamShort,
    projectedScore,
    projectedLow: Math.max(innings2Runs, projectedScore - 7),
    projectedHigh: projectedScore + 7,
    atCurrentRR: Math.round(crr * maxOvers),
    atParRR: target,
    withDeathSurge: Math.round(innings2Runs + expectedChaseCapacity * 1.15),
    momentumLabel,
    team1WinProbPct,
    team2WinProbPct,
    chaseDifficulty,
    statusNote:
      needed === 0
        ? `${battingTeamShort} completed the chase.`
        : `${battingTeamShort} need ${needed} off ${ballsRemaining} balls (RRR ${rrr.toFixed(2)}, ${wicketsLeft} wkts left).`,
  };
}
