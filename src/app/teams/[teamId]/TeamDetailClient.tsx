'use client';

import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence, MotionConfig, useReducedMotion } from 'framer-motion';
import SmartDescription from '@/components/teams/SmartDescription';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import IplChampionHighlight from '@/components/champions/IplChampionHighlight';
import PlayerProfileModal from '@/components/teams/modern/PlayerProfileModal';
import SquadRosterSection from '@/components/teams/modern/SquadRosterSection';
import { getSafeTeamPalette, sanitizeNoPinkHex } from '@/lib/teamColors';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import AuroraBackground from '@/components/ui/AuroraBackground';
import TeamAuroraBackground from '@/components/ui/TeamAuroraBackground';
import IPLLogo from '@/components/ui/IPLLogo';
import CustomEmoji from '@/components/emoji/CustomEmoji';
import UpcomingFixturesWidget from '@/components/teams/UpcomingFixturesWidget';
import TeamNewsFeed from '@/components/teams/TeamNewsFeed';
import SocialMediaLinks from '@/components/teams/SocialMediaLinks';
import TeamHistoryTimeline from '@/components/teams/TeamHistoryTimeline';
import TrophyShowcaseGallery from '@/components/teams/TrophyShowcaseGallery';
import TeamQuickSwitcher from '@/components/teams/TeamQuickSwitcher';
import TeamH2HMatrix from '@/components/teams/TeamH2HMatrix';
import TeamScorecardModal from '@/components/teams/TeamScorecardModal';
import { ArrowUpDown, Award, Radio, ArrowRight } from 'lucide-react';
import { api } from '@/lib/data';
import { 
  UsersIcon, 
  StarIcon, 
  GlobeIcon, 
  AllRounderIcon, 
  BatsmanIcon, 
  BowlerIcon, 
  WicketKeeperIcon,
  CricketBatIcon,
  TrophyIcon
} from '@/components/ui/CustomIcons';
import { AchievementEntry, Team, Player, CoachingStaff, KeyPlayers, Match } from '@/types';
import {
  KeyPlayersSectionProps,
  StatsTabProps,
  AboutTabProps,
  PlayerPerformanceMetric,
  PlayerStatsScope,
  TeamPlayerStatRow,
} from '@/types/components';
import { sortPlayersByRoleAndAge } from '@/lib/playerSort';
import { getAnimatedLogoPath, getLogoPath } from '@/lib/logoUtils';
import { SEASON_YEAR } from '@/lib/season';
import RCBLottie from '@/components/ui/RCBLottie';
import RCBLionLogo from '@/components/RCBLion/RCBLionLogo';
import { usePlayerUpdates } from '@/hooks/usePlayerUpdates';
import ParticleBackground from '@/components/ui/ParticleBackground';
import FormGuide from '@/components/teams/FormGuide';
import QuickActionsBar from '@/components/teams/QuickActionsBar';
import MatchPredictorCard from '@/components/predictions/MatchPredictorCard';
import TrophyCounter from '@/components/teams/TrophyCounter';
import QualifiedBadge from '@/components/ui/QualifiedBadge';
import { getMatchResult } from '@/lib/matchUtils';
import { getMatchAdvisory } from '@/lib/matchAdvisory';
import { isIplReigningChampionTeam } from '@/lib/reigningChampion';
import { computeFranchiseRosterHealth } from '@/lib/admin/ipl2027Teams';
import {
  buildComputedIplRow,
  formatNetRunRate,
  getIplSeasonTeamIds,
  readIplSavedRows,
  type IplSavedRow,
} from '@/lib/iplPointsTable';

interface TeamDetailClientProps {
  teamId: string;
  league?: 'ipl' | 'wpl';
}

function toStatNumber(value: unknown): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function sortPlayerStatRows(rows: TeamPlayerStatRow[]): TeamPlayerStatRow[] {
  return [...rows].sort(
    (a, b) => b.matches - a.matches || b.runs - a.runs || b.wickets - a.wickets
  );
}

function buildSeasonPlayerRows(squad: Player[], playerStats: TeamPlayerStatRow[]): TeamPlayerStatRow[] {
  const statsById = new Map<string, TeamPlayerStatRow>();
  const statsByName = new Map<string, TeamPlayerStatRow>();

  playerStats.forEach((stat) => {
    if (stat.playerId) statsById.set(String(stat.playerId), stat);
    if (stat.playerName) statsByName.set(String(stat.playerName).toLowerCase(), stat);
  });

  return sortPlayerStatRows(
    squad.map((player) => {
      const stat =
        statsById.get(String(player.id)) ||
        statsByName.get(String(player.name || '').toLowerCase());

      return {
        playerId: String(player.id),
        playerName: player.name,
        role: player.role,
        matches: toStatNumber(stat?.matches),
        innings: toStatNumber(stat?.innings),
        runs: toStatNumber(stat?.runs),
        ballsFaced: toStatNumber(stat?.ballsFaced),
        average: toStatNumber(stat?.average),
        strikeRate: toStatNumber(stat?.strikeRate),
        highestScore: toStatNumber(stat?.highestScore),
        fours: toStatNumber(stat?.fours),
        sixes: toStatNumber(stat?.sixes),
        fifties: toStatNumber(stat?.fifties),
        hundreds: toStatNumber(stat?.hundreds),
        notOuts: toStatNumber(stat?.notOuts),
        wickets: toStatNumber(stat?.wickets),
        bowlingAverage: toStatNumber(stat?.bowlingAverage),
        economy: toStatNumber(stat?.economy),
        bowlingStrikeRate: toStatNumber(stat?.bowlingStrikeRate),
        ballsBowled: toStatNumber(stat?.ballsBowled),
        oversBowled: toStatNumber(stat?.oversBowled),
        maidens: toStatNumber(stat?.maidens),
        bestBowling: stat?.bestBowling || '0/0',
        fourWickets: toStatNumber(stat?.fourWickets),
        fiveWickets: toStatNumber(stat?.fiveWickets),
      };
    })
  );
}

function buildOverallPlayerRows(squad: Player[]): TeamPlayerStatRow[] {
  return sortPlayerStatRows(
    squad.map((player) => {
      const stat = player.stats || {};
      const cs = (player as any).careerStats || {};
      const bat = cs.batting?.IPL || cs.batting?.ipl || cs.batting?.T20 || cs.batting?.t20 || {};
      const bowl = cs.bowling?.IPL || cs.bowling?.ipl || cs.bowling?.T20 || cs.bowling?.t20 || {};

      const matches = toStatNumber(stat.matches ?? bat.Mat ?? bat.M ?? bowl.Mat ?? bowl.M);
      const innings = toStatNumber(stat.battingInnings ?? bat.Inn ?? bat.Inns);
      const runs = toStatNumber(stat.runs ?? bat.Runs ?? bat.runs ?? bat.R);
      const ballsFaced = toStatNumber(stat.ballsFaced ?? bat.BF ?? bat.bf ?? bat.Balls);
      const average = toStatNumber(stat.average ?? stat.battingAverage ?? bat.Avg ?? bat.avg);
      const strikeRate = toStatNumber(stat.strikeRate ?? stat.battingStrikeRate ?? bat.SR ?? bat.sr);
      const highestScore = toStatNumber((stat as any).highest ?? (stat as any).highestScore ?? bat.HS ?? bat.hs);
      const fours = toStatNumber(stat.fours ?? bat['4s'] ?? bat['4S'] ?? bat.fours);
      const sixes = toStatNumber(stat.sixes ?? bat['6s'] ?? bat['6S'] ?? bat.sixes);
      const fifties = toStatNumber(stat.fifties ?? bat['50'] ?? bat['50s']);
      const hundreds = toStatNumber(stat.hundreds ?? bat['100'] ?? bat['100s']);
      const notOuts = toStatNumber(stat.notOuts ?? bat.NO ?? bat.no);

      const wickets = toStatNumber(stat.wickets ?? bowl.Wkts ?? bowl.wkts ?? bowl.W);
      const bowlingAverage = toStatNumber(stat.bowlingAverage ?? bowl.Avg ?? bowl.avg);
      const economy = toStatNumber(stat.economy ?? bowl.Eco ?? bowl.Econ ?? bowl.econ);
      const bowlingStrikeRate = toStatNumber(stat.bowlingStrikeRate ?? bowl.SR ?? bowl.sr);
      const ballsBowled = toStatNumber(stat.balls ?? bowl.B ?? bowl.Balls);
      const oversBowled = ballsBowled > 0 ? parseFloat((ballsBowled / 6).toFixed(1)) : toStatNumber(bowl.Overs ?? bowl.Ov);
      const maidens = toStatNumber(stat.maidens ?? bowl.Mdn ?? bowl.M);
      const bestBowling = stat.bestBowling || bowl.BBI || bowl.bbi || '0/0';
      const fourWickets = toStatNumber(stat.fourWickets ?? bowl['4w'] ?? bowl['4W']);
      const fiveWickets = toStatNumber(stat.fiveWickets ?? bowl['5w'] ?? bowl['5W']);

      return {
        playerId: String(player.id),
        playerName: player.name,
        role: player.role,
        matches,
        innings,
        runs,
        ballsFaced,
        average,
        strikeRate,
        highestScore,
        fours,
        sixes,
        fifties,
        hundreds,
        notOuts,
        wickets,
        bowlingAverage,
        economy,
        bowlingStrikeRate,
        ballsBowled,
        oversBowled,
        maidens,
        bestBowling,
        fourWickets,
        fiveWickets,
      };
    })
  );
}

function getDefaultCoachingStaff(idOrName?: string | null): CoachingStaff | null {
  if (!idOrName) return null;
  const raw = String(idOrName).trim().toLowerCase().replace(/^team[-_]?/i, '');
  const dict: Record<string, CoachingStaff> = {
    '1': { teamId: '1', headCoach: 'Andy Flower', mentor: 'Dinesh Karthik', battingCoach: 'Dinesh Karthik', bowlingCoach: 'Adam Griffith', fieldingCoach: 'Malolan Rangarajan' },
    'rcb': { teamId: '1', headCoach: 'Andy Flower', mentor: 'Dinesh Karthik', battingCoach: 'Dinesh Karthik', bowlingCoach: 'Adam Griffith', fieldingCoach: 'Malolan Rangarajan' },
    '10': { teamId: '10', headCoach: 'Stephen Fleming', mentor: 'MS Dhoni', battingCoach: 'Michael Hussey', bowlingCoach: 'Dwayne Bravo', fieldingCoach: 'Rajiv Kumar' },
    'csk': { teamId: '10', headCoach: 'Stephen Fleming', mentor: 'MS Dhoni', battingCoach: 'Michael Hussey', bowlingCoach: 'Dwayne Bravo', fieldingCoach: 'Rajiv Kumar' },
    '2': { teamId: '2', headCoach: 'Mahela Jayawardene', mentor: 'Sachin Tendulkar', battingCoach: 'Kieron Pollard', bowlingCoach: 'Lasith Malinga', fieldingCoach: 'James Pamment' },
    'mi': { teamId: '2', headCoach: 'Mahela Jayawardene', mentor: 'Sachin Tendulkar', battingCoach: 'Kieron Pollard', bowlingCoach: 'Lasith Malinga', fieldingCoach: 'James Pamment' },
    '4': { teamId: '4', headCoach: 'Chandrakant Pandit', mentor: 'Dwayne Bravo', battingCoach: 'Abhishek Nayar', bowlingCoach: 'Bharat Arun', fieldingCoach: 'Ryan ten Doeschate' },
    'kkr': { teamId: '4', headCoach: 'Chandrakant Pandit', mentor: 'Dwayne Bravo', battingCoach: 'Abhishek Nayar', bowlingCoach: 'Bharat Arun', fieldingCoach: 'Ryan ten Doeschate' },
    '3': { teamId: '3', headCoach: 'Daniel Vettori', mentor: 'Muttiah Muralitharan', battingCoach: 'Hemang Badani', bowlingCoach: 'Dale Steyn', fieldingCoach: 'Ryan Cook' },
    'srh': { teamId: '3', headCoach: 'Daniel Vettori', mentor: 'Muttiah Muralitharan', battingCoach: 'Hemang Badani', bowlingCoach: 'Dale Steyn', fieldingCoach: 'Ryan Cook' },
    '7': { teamId: '7', headCoach: 'Hemang Badani', mentor: 'Venugopal Rao', battingCoach: 'Venugopal Rao', bowlingCoach: 'Munaf Patel', fieldingCoach: 'Biju George' },
    'dc': { teamId: '7', headCoach: 'Hemang Badani', mentor: 'Venugopal Rao', battingCoach: 'Venugopal Rao', bowlingCoach: 'Munaf Patel', fieldingCoach: 'Biju George' },
    '4_gt': { teamId: '4_gt', headCoach: 'Ashish Nehra', mentor: 'Vikram Solanki', battingCoach: 'Parthiv Patel', bowlingCoach: 'Aashish Kapoor', fieldingCoach: 'Narender Negi' },
    'gt': { teamId: '4_gt', headCoach: 'Ashish Nehra', mentor: 'Vikram Solanki', battingCoach: 'Parthiv Patel', bowlingCoach: 'Aashish Kapoor', fieldingCoach: 'Narender Negi' },
    '9': { teamId: '9', headCoach: 'Justin Langer', mentor: 'Zaheer Khan', battingCoach: 'Lance Klusener', bowlingCoach: 'Adam Voges', fieldingCoach: 'Jonty Rhodes' },
    'lsg': { teamId: '9', headCoach: 'Justin Langer', mentor: 'Zaheer Khan', battingCoach: 'Lance Klusener', bowlingCoach: 'Adam Voges', fieldingCoach: 'Jonty Rhodes' },
    '5': { teamId: '5', headCoach: 'Ricky Ponting', mentor: 'Ricky Ponting', battingCoach: 'Brad Haddin', bowlingCoach: 'James Hopes', fieldingCoach: 'Trevor Penney' },
    'pbks': { teamId: '5', headCoach: 'Ricky Ponting', mentor: 'Ricky Ponting', battingCoach: 'Brad Haddin', bowlingCoach: 'James Hopes', fieldingCoach: 'Trevor Penney' },
    '8': { teamId: '8', headCoach: 'Rahul Dravid', mentor: 'Kumar Sangakkara', battingCoach: 'Vikram Rathour', bowlingCoach: 'Shane Bond', fieldingCoach: 'Dishant Yagnik' },
    'rr': { teamId: '8', headCoach: 'Rahul Dravid', mentor: 'Kumar Sangakkara', battingCoach: 'Vikram Rathour', bowlingCoach: 'Shane Bond', fieldingCoach: 'Dishant Yagnik' },
  };

  if (dict[raw]) return dict[raw];
  if (raw.includes('rcb') || raw.includes('bengaluru') || raw.includes('bangalore')) return dict['rcb'];
  if (raw.includes('csk') || raw.includes('chennai')) return dict['csk'];
  if (raw.includes('mi') || raw.includes('mumbai')) return dict['mi'];
  if (raw.includes('kkr') || raw.includes('kolkata')) return dict['kkr'];
  if (raw.includes('srh') || raw.includes('hyderabad')) return dict['srh'];
  if (raw.includes('dc') || raw.includes('delhi')) return dict['dc'];
  if (raw.includes('gt') || raw.includes('gujarat')) return dict['gt'];
  if (raw.includes('lsg') || raw.includes('lucknow')) return dict['lsg'];
  if (raw.includes('pbks') || raw.includes('punjab')) return dict['pbks'];
  if (raw.includes('rr') || raw.includes('rajasthan')) return dict['rr'];
  return null;
}

function isDomesticIndianPlayer(player: Player): boolean {
  const nat = String(player?.nationality || '').trim().toLowerCase();
  return !nat || nat === 'india' || nat === 'ind' || nat === 'indian';
}

function normalizeRoleBucket(player: Player): 'batter' | 'wicketkeeper' | 'allrounder' | 'bowler' {
  const role = String(player?.role || '').toLowerCase();
  if (role.includes('keeper') || role.includes('wk')) return 'wicketkeeper';
  if (role.includes('all')) return 'allrounder';
  if (role.includes('bowl')) return 'bowler';
  return 'batter';
}

type TeamTabId = 'overview' | 'matches' | 'squad' | 'tactics' | 'stats' | 'about';

const VALID_TEAM_TABS = new Set<TeamTabId>(['overview', 'matches', 'squad', 'tactics', 'stats', 'about']);

function parseTeamTab(raw: string | null): TeamTabId {
  const clean = String(raw || '').trim().toLowerCase();
  if (clean === 'players') return 'squad';
  if (VALID_TEAM_TABS.has(clean as TeamTabId)) return clean as TeamTabId;
  return 'overview';
}

interface TeamStandingSummary {
  rank: number;
  points: number;
  netRunRate: number;
  matchesPlayed: number;
  wins: number;
  losses: number;
  qualified: boolean;
  eliminated: boolean;
}

const PitchFormationView = dynamic(() => import('@/components/admin/players/PitchFormationView'), {
  ssr: false,
  loading: () => <div className="py-16 text-center text-sm text-white/60">Loading tactics pitch…</div>,
}) as any;

const PlayerComparisonTool = dynamic(() => import('@/components/teams/PlayerComparisonTool'), { ssr: false }) as any;

const InteractiveStadiumTour = dynamic(() => import('@/components/teams/InteractiveStadiumTour'), {
  ssr: false,
  loading: () => <div className="py-16 text-center text-sm text-white/60">Loading stadium tour…</div>,
}) as any;

const PlayerPerformanceChart = dynamic(() => import('@/components/teams/PlayerPerformanceChart'), {
  ssr: false,
  loading: () => <div className="py-16 text-center text-sm text-white/60">Loading chart…</div>,
}) as any;

function normalizeHexColor(raw: string | undefined, fallback: string): string {
  return sanitizeNoPinkHex(raw, fallback);
}

function createColorVariations(hex: string) {
  const safeHex = normalizeHexColor(hex, '#1D3D8D');
  const r = parseInt(safeHex.slice(1, 3), 16);
  const g = parseInt(safeHex.slice(3, 5), 16);
  const b = parseInt(safeHex.slice(5, 7), 16);
  
  const light = `rgba(${r}, ${g}, ${b}, 0.15)`;
  const medium = `rgba(${r}, ${g}, ${b}, 0.3)`;
  
  return {
    light,
    medium,
    solid: safeHex,
    glow: `rgba(${r}, ${g}, ${b}, 0.5)`,
    text: '#FFFFFF',
    textOnLight: '#FFFFFF',
  };
}

export default function TeamDetailClient({ teamId, league }: TeamDetailClientProps) {
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const [selectedPlayer, setSelectedPlayer] = useState<Player | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [teamData, setTeamData] = useState<Team | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TeamTabId>('overview');
  const [hasInitializedTab, setHasInitializedTab] = useState(false);
  const [pendingScrollTarget, setPendingScrollTarget] = useState<null | {
    tab: TeamTabId;
    section: string;
  }>(null);
  const [seasonStats, setSeasonStats] = useState<{
    matchesPlayed: number;
    wins: number;
    losses: number;
    noResult: number;
    winPercentage: number;
  } | null>(null);
  const [lastMatch, setLastMatch] = useState<Match | null>(null);
  const [nextMatch, setNextMatch] = useState<Match | null>(null);
  const [liveMatch, setLiveMatch] = useState<Match | null>(null);
  const [liveScoreSummary, setLiveScoreSummary] = useState<string | null>(null);
  const [pointsStanding, setPointsStanding] = useState<TeamStandingSummary | null>(null);
  const [allMatches, setAllMatches] = useState<Match[]>([]);
  const [playerStats, setPlayerStats] = useState<TeamPlayerStatRow[]>([]);
  const [seasonTeamStats, setSeasonTeamStats] = useState<any | null>(null);
  const [statsScope, setStatsScope] = useState<PlayerStatsScope>('overall');
  const [coachingStaff, setCoachingStaff] = useState<CoachingStaff | null>(null);
  const [keyPlayers, setKeyPlayers] = useState<KeyPlayers | null>(null);
  const [teamAchievements, setTeamAchievements] = useState<AchievementEntry[]>([]);
  const [achievementsLoading, setAchievementsLoading] = useState(false);
  const [showPlayerComparison, setShowPlayerComparison] = useState(false);
  const [showScorecardModal, setShowScorecardModal] = useState(false);
  const [scorecard, setScorecard] = useState<any>(null);
  const [loadingScorecard, setLoadingScorecard] = useState(false);

  // Sync ?tab= (and default to squad when ?player= is shared) from URL on mount
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get('tab');
    const playerParam = params.get('player');
    if (tabParam) {
      setActiveTab(parseTeamTab(tabParam));
    } else if (playerParam) {
      setActiveTab('squad');
    }
    setHasInitializedTab(true);
  }, []);

  useEffect(() => {
    if (!hasInitializedTab || typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    if (activeTab === 'overview') {
      url.searchParams.delete('tab');
    } else {
      url.searchParams.set('tab', activeTab);
    }
    const nextUrl = `${url.pathname}${url.search}${url.hash}`;
    if (`${window.location.pathname}${window.location.search}${window.location.hash}` !== nextUrl) {
      window.history.replaceState(null, '', nextUrl);
    }
  }, [activeTab, hasInitializedTab]);

  const renderMatchAdvisory = (match: Match | null) => {
    const advisory = getMatchAdvisory(match);
    if (!advisory) return null;
    const tone = (() => {
      switch (advisory.type) {
        case 'abandoned':
          return { border: 'rgba(248,113,113,0.4)', bg: 'rgba(248,113,113,0.12)', accent: '#fca5a5' };
        case 'reduced-overs':
          return { border: 'rgba(96,165,250,0.4)', bg: 'rgba(96,165,250,0.12)', accent: '#93c5fd' };
        case 'no-result':
          return { border: 'rgba(251,191,36,0.45)', bg: 'rgba(251,191,36,0.12)', accent: '#fcd34d' };
        default:
          return { border: 'rgba(148,163,184,0.35)', bg: 'rgba(148,163,184,0.1)', accent: '#cbd5f5' };
      }
    })();

    return (
      <div
        className="mb-3 rounded-lg border px-3 py-2 text-xs"
        style={{ borderColor: tone.border, background: tone.bg }}
      >
        <div className="text-[10px] font-semibold uppercase tracking-wide" style={{ color: tone.accent }}>
          {advisory.title}
        </div>
        {advisory.detail && (
          <div className="text-gray-200/80 mt-1 line-clamp-2">
            {advisory.detail}
          </div>
        )}
      </div>
    );
  };

  useEffect(() => {
    if (!pendingScrollTarget) return;
    if (activeTab !== pendingScrollTarget.tab) return;

    const run = () => {
      const el = document.querySelector(`[data-section="${pendingScrollTarget.section}"]`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      setPendingScrollTarget(null);
    };

    requestAnimationFrame(() => requestAnimationFrame(run));
  }, [activeTab, pendingScrollTarget]);

  const fetchPlayerStats = async () => {
    if (!teamData || !league) return;

    try {
      const statsResponse = await fetch(`/api/stats?league=${league}&type=all&season=${SEASON_YEAR}`);

      if (!statsResponse.ok) {
        console.error('Failed to fetch season stats:', statsResponse.status);
        return;
      }

      const statsData = await statsResponse.json();
      const battingStats = Array.isArray(statsData?.battingStats) ? statsData.battingStats : [];
      const bowlingStats = Array.isArray(statsData?.bowlingStats) ? statsData.bowlingStats : [];
      const teamStatsRows = Array.isArray(statsData?.teamStats) ? statsData.teamStats : [];

      const mergedStatsMap = new Map<string, TeamPlayerStatRow>();

      battingStats.forEach((battingStat: any) => {
        const key = String(battingStat.playerId || battingStat.playerName || '');
        if (!key) return;
        mergedStatsMap.set(key, {
          playerId: String(battingStat.playerId || ''),
          playerName: battingStat.playerName || 'Unknown',
          role: 'Batsman',
          matches: toStatNumber(battingStat.matches),
          innings: toStatNumber(battingStat.innings),
          runs: toStatNumber(battingStat.runs),
          ballsFaced: toStatNumber(battingStat.ballsFaced ?? battingStat.balls),
          average: toStatNumber(battingStat.average),
          strikeRate: toStatNumber(battingStat.strikeRate),
          highestScore: toStatNumber(battingStat.highestScore),
          fours: toStatNumber(battingStat.fours),
          sixes: toStatNumber(battingStat.sixes),
          fifties: toStatNumber(battingStat.fifties),
          hundreds: toStatNumber(battingStat.hundreds),
          notOuts: toStatNumber(battingStat.notOuts),
          wickets: 0,
          bowlingAverage: 0,
          economy: 0,
          bowlingStrikeRate: 0,
          ballsBowled: 0,
          oversBowled: 0,
          maidens: 0,
          bestBowling: '0/0',
          fourWickets: 0,
          fiveWickets: 0,
        });
      });

      bowlingStats.forEach((bowlingStat: any) => {
        const key = String(bowlingStat.playerId || bowlingStat.playerName || '');
        if (!key) return;
        const ballsBowled = toStatNumber(bowlingStat.balls);
        const existing = mergedStatsMap.get(key) || {
          playerId: String(bowlingStat.playerId || ''),
          playerName: bowlingStat.playerName || 'Unknown',
          role: 'Bowler',
          matches: toStatNumber(bowlingStat.matches),
          innings: 0,
          runs: 0,
          ballsFaced: 0,
          average: 0,
          strikeRate: 0,
          highestScore: 0,
          fours: 0,
          sixes: 0,
          fifties: 0,
          hundreds: 0,
          notOuts: 0,
          wickets: 0,
          bowlingAverage: 0,
          economy: 0,
          bowlingStrikeRate: 0,
          ballsBowled: 0,
          oversBowled: 0,
          maidens: 0,
          bestBowling: '0/0',
          fourWickets: 0,
          fiveWickets: 0,
        };

        mergedStatsMap.set(key, {
          ...existing,
          matches: Math.max(existing.matches || 0, toStatNumber(bowlingStat.matches)),
          wickets: toStatNumber(bowlingStat.wickets),
          bowlingAverage: toStatNumber(bowlingStat.average),
          economy: toStatNumber(bowlingStat.economy),
          bowlingStrikeRate: toStatNumber(bowlingStat.strikeRate),
          ballsBowled,
          oversBowled:
            ballsBowled > 0 ? parseFloat((ballsBowled / 6).toFixed(1)) : toStatNumber(bowlingStat.overs),
          maidens: toStatNumber(bowlingStat.maidens),
          bestBowling: bowlingStat.bestBowling || '0/0',
          fourWickets: toStatNumber(bowlingStat.fourWickets),
          fiveWickets: toStatNumber(bowlingStat.fiveWickets),
        });
      });

      setPlayerStats(Array.from(mergedStatsMap.values()));

      const currentTeamStats =
        teamStatsRows.find((stat: any) => String(stat.teamId) === String(teamData.id)) ||
        teamStatsRows.find((stat: any) => String(stat.teamName || '').toLowerCase() === String(teamData.name || '').toLowerCase()) ||
        teamStatsRows.find((stat: any) => String(stat.teamName || '').toLowerCase() === String(teamData.shortName || '').toLowerCase()) ||
        null;

      setSeasonTeamStats(currentTeamStats);
    } catch (error) {
      console.error('Error fetching player stats:', error);
    }
  };

  // Function to get real player stats from scorecards
  const getPlayerRealStats = (player: any) => {
    const playerStat = playerStats.find(stat => 
      stat.playerId === player.id || 
      stat.playerId === String(player.id) ||
      stat.playerName === player.name
    );
    
    if (playerStat) {
      return {
        ...player,
        stats: {
          matches: playerStat.matches || 0,
          runs: playerStat.runs || 0,
          wickets: playerStat.wickets || 0,
          average: playerStat.average || 0,
          strikeRate: playerStat.strikeRate || 0,
          highestScore: playerStat.highestScore || 0,
          fifties: playerStat.fifties || 0,
          hundreds: playerStat.hundreds || 0,
          fours: playerStat.fours || 0,
          sixes: playerStat.sixes || 0,
          bowlingAverage: playerStat.bowlingAverage || 0,
          economy: playerStat.economy || 0,
          bestBowling: playerStat.bestBowling || '0/0'
        }
      };
    }
    
    return player;
  };

  const fetchScorecard = async (matchId: string) => {
    setLoadingScorecard(true);
    try {
      const query = new URLSearchParams({ matchId });
      if (league) {
        query.set('league', league);
      }
      const response = await fetch(`/api/scorecards?${query.toString()}`);
      if (response.ok) {
        const data = await response.json();
        const scorecards = Array.isArray(data) ? data : [];
        const published = scorecards.find((s: any) => s.draft === false);
        setScorecard(published || null);
        setShowScorecardModal(true);
      }
    } catch (error) {
      console.error('Error fetching scorecard:', error);
    } finally {
      setLoadingScorecard(false);
    }
  };

  useEffect(() => {
    let cancelled = false;

    const fetchTeamData = async () => {
      setIsLoading(true);

      try {
        const numericId = teamId.replace('team', '');
        const shortNameUpper = teamId.toUpperCase();
        const shortNameLower = teamId.toLowerCase();
        const targetLeague = league || 'ipl';

        const [teamsResponse, allPlayers] = await Promise.all([
          fetch(`/api/teams?league=${targetLeague}`),
          api.getPlayers(undefined, targetLeague),
        ]);

        if (!teamsResponse.ok) {
          if (!cancelled) setTeamData(null);
          return;
        }

        const allTeamsRaw = await teamsResponse.json();
        const allTeams: Team[] = Array.isArray(allTeamsRaw) ? allTeamsRaw : [];
        const filteredTeams = league ? allTeams.filter((t: Team) => t.league === league) : allTeams;

        let team = filteredTeams.find((t: Team) => {
          if (!t.shortName) return false;
          const tShortNameLower = t.shortName.toLowerCase();
          if (tShortNameLower === shortNameLower || t.shortName.toUpperCase() === shortNameUpper) return true;
          if (tShortNameLower.includes(shortNameLower) || shortNameLower.includes(tShortNameLower.replace('-w', ''))) return true;
          if (tShortNameLower.replace('-w', '') === shortNameLower || shortNameLower === tShortNameLower.replace('-w', '')) return true;
          return false;
        });

        if (!team) {
          team = filteredTeams.find((t: Team) => t.id === numericId || t.id === teamId);
        }

        if (!team) {
          if (!cancelled) setTeamData(null);
          return;
        }

        const normalizeId = (id: any) => (id ? String(id).replace(/^team/i, '') : '');
        const normalizedTeamId = normalizeId(team.id);
        const teamIdVariations = [
          String(team.id),
          normalizedTeamId,
          `team${normalizedTeamId}`,
          String(team.id).replace(/^team/i, ''),
          String(team.id).toLowerCase(),
          String(team.id).toUpperCase(),
        ];

        const teamPlayers = allPlayers.filter((p: Player) => {
          const normalizedPlayerTeamId = normalizeId(p.teamId);
          const playerTeamIdVariations = [
            String(p.teamId),
            normalizedPlayerTeamId,
            `team${normalizedPlayerTeamId}`,
            String(p.teamId).replace(/^team/i, ''),
            String(p.teamId).toLowerCase(),
            String(p.teamId).toUpperCase(),
          ];
          return teamIdVariations.some((tv) => playerTeamIdVariations.includes(tv));
        });

        const finalPlayers = teamPlayers.length > 0 ? teamPlayers : (team.players || []);
        const resolvedTeam: Team = {
          ...team,
          players: sortPlayersByRoleAndAge(finalPlayers),
        };

        if (!cancelled) {
          setTeamData(resolvedTeam);
        }

        const teamLeague = league || (team.league as 'ipl' | 'wpl') || 'ipl';

        // Parallel fetch secondary modules (coaches, key-players, matches)
        const [coachesRes, keyPlayersRes, matchesRes] = await Promise.allSettled([
          fetch(`/api/coaches?teamId=${team.id}`),
          fetch(`/api/key-players?teamId=${team.id}`),
          fetch(`/api/matches?league=${teamLeague}`),
        ]);

        if (cancelled) return;

        // Coaching staff (prefer shortName fallback so GT/LSG/DC/KKR match cleanly)
        let resolvedCoaches: CoachingStaff | null = null;
        if (coachesRes.status === 'fulfilled' && coachesRes.value.ok) {
          try {
            const coaches = await coachesRes.value.json();
            if (coaches && (coaches.headCoach || coaches.mentor)) {
              resolvedCoaches = coaches;
            }
          } catch {}
        }
        setCoachingStaff(resolvedCoaches || getDefaultCoachingStaff(team.shortName || team.id));

        // Key players
        if (keyPlayersRes.status === 'fulfilled' && keyPlayersRes.value.ok) {
          try {
            const raw = await keyPlayersRes.value.json();
            if (raw && raw.keyPlayers) {
              setKeyPlayers({
                captain: raw.keyPlayers.captain || '',
                viceCaptain: raw.keyPlayers.viceCaptain || '',
                wicketKeeper: raw.keyPlayers.wicketKeeper || '',
                batters: raw.keyPlayers.batters || [],
                allRounders: raw.keyPlayers.allRounders || [],
                bowlers: raw.keyPlayers.bowlers || [],
                allRoundXFactorIds: raw.keyPlayers.allRoundXFactorIds || [],
              } as any);
            } else {
              setKeyPlayers(null);
            }
          } catch {}
        }

        // Matches + Live Match + Points Table Rank
        if (matchesRes.status === 'fulfilled' && matchesRes.value.ok) {
          try {
            const matchesRaw = await matchesRes.value.json();
            const matches: Match[] = Array.isArray(matchesRaw) ? matchesRaw : [];
            const teamMatches = matches.filter(
              (m: Match) =>
                m.team1?.id === team!.id ||
                m.team2?.id === team!.id ||
                String(m.team1?.shortName || '').toLowerCase() === String(team!.shortName || '').toLowerCase() ||
                String(m.team2?.shortName || '').toLowerCase() === String(team!.shortName || '').toLowerCase(),
            );
            setAllMatches(teamMatches);

            const completed = teamMatches.filter((m: Match) => m.status === 'completed' && m.result);
            const upcoming = teamMatches.filter((m: Match) => m.status === 'upcoming');
            const activeLive = teamMatches.find((m: Match) => m.status === 'live') || null;
            setLiveMatch(activeLive);

            if (activeLive) {
              fetch(`/api/${teamLeague}-live-score/save?matchId=${encodeURIComponent(activeLive.id)}`)
                .then((r) => (r.ok ? r.json() : null))
                .then((liveData) => {
                  if (cancelled || !liveData) return;
                  const rows = Array.isArray(liveData?.rows) ? liveData.rows : [];
                  const latest = rows[rows.length - 1];
                  const scoreStr =
                    liveData?.score ||
                    (latest?.runs !== undefined && latest?.wickets !== undefined
                      ? `${latest.runs}/${latest.wickets}${latest.overs ? ` (${latest.overs} ov)` : ''}`
                      : null);
                  if (scoreStr) setLiveScoreSummary(String(scoreStr));
                })
                .catch(() => {});
            } else {
              setLiveScoreSummary(null);
            }

            let wins = 0;
            let losses = 0;
            let noResult = 0;
            completed.forEach((m: Match) => {
              const result = getMatchResult(m, team!.id);
              if (result === 'win') wins += 1;
              else if (result === 'loss') losses += 1;
              else noResult += 1;
            });

            const matchesPlayed = completed.length;
            const winPercentage = matchesPlayed > 0 ? Math.round((wins / matchesPlayed) * 100) : 0;
            setSeasonStats({ matchesPlayed, wins, losses, noResult, winPercentage });

            setLastMatch(
              completed.length > 0
                ? [...completed].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0]
                : null,
            );
            setNextMatch(
              upcoming.length > 0
                ? [...upcoming].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())[0]
                : null,
            );

            // Compute league standings rank matching /ipl/points-table
            if (teamLeague === 'ipl' && filteredTeams.length > 0) {
              const savedRows = readIplSavedRows(SEASON_YEAR);
              const seasonIds = new Set(getIplSeasonTeamIds(SEASON_YEAR));
              const currentYear = new Date().getFullYear();

              const standings = filteredTeams
                .filter((t) => seasonIds.has(t.id) || t.id === team!.id)
                .map((t) => {
                  const computed = buildComputedIplRow(t, matches, SEASON_YEAR);
                  const persisted = ((t as Team & { stats?: IplSavedRow }).stats ?? {}) as IplSavedRow;
                  const seasonApi = SEASON_YEAR === currentYear ? persisted : {};
                  const saved = savedRows[t.id] || {};
                  const merged = { ...computed, ...seasonApi, ...saved };
                  return {
                    id: t.id,
                    shortName: t.shortName,
                    matchesPlayed: merged.matchesPlayed ?? 0,
                    wins: merged.wins ?? 0,
                    losses: merged.losses ?? 0,
                    points: merged.points ?? 0,
                    netRunRate: merged.netRunRate ?? 0,
                    qualified: Boolean(merged.qualified),
                    eliminated: Boolean(merged.eliminated),
                  };
                })
                .sort(
                  (a, b) =>
                    b.points - a.points ||
                    b.netRunRate - a.netRunRate ||
                    b.wins - a.wins,
                );

              const idx = standings.findIndex(
                (s) => s.id === team!.id || s.shortName.toLowerCase() === team!.shortName.toLowerCase(),
              );
              if (idx !== -1) {
                const entry = standings[idx];
                setPointsStanding({
                  rank: idx + 1,
                  points: entry.points,
                  netRunRate: entry.netRunRate,
                  matchesPlayed: entry.matchesPlayed,
                  wins: entry.wins,
                  losses: entry.losses,
                  qualified: entry.qualified,
                  eliminated: entry.eliminated,
                });
              } else {
                setPointsStanding(null);
              }
            } else {
              setPointsStanding(null);
            }
          } catch {}
        }
      } catch (error) {
        console.error('Error fetching team data:', error);
        if (!cancelled) setTeamData(null);
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    fetchTeamData();

    return () => {
      cancelled = true;
    };
  }, [teamId, league]);

  useEffect(() => {
    if (!teamData?.id) return;
    let cancelled = false;

    const fetchAchievements = async () => {
      setAchievementsLoading(true);
      try {
        const teamLeague = league || (teamData.league as 'ipl' | 'wpl') || 'ipl';
        const res = await fetch(
          `/api/achievements?league=${teamLeague}&season=${SEASON_YEAR}&teamId=${encodeURIComponent(
            String(teamData.id)
          )}`
        );
        if (!res.ok) throw new Error('Failed to fetch achievements');
        const data = await res.json();
        if (!cancelled) {
          setTeamAchievements(Array.isArray(data) ? data : []);
        }
      } catch (error) {
        console.error('Error fetching team achievements:', error);
        if (!cancelled) setTeamAchievements([]);
      } finally {
        if (!cancelled) setAchievementsLoading(false);
      }
    };

    fetchAchievements();

    return () => {
      cancelled = true;
    };
  }, [teamData?.id, teamData?.league, league]);

  // Real-time player updates - refresh team data when players are updated
  usePlayerUpdates(async (playerId: string) => {
    if (!teamData) return;
    
    try {
      const teamLeague = league || (teamData.league as 'ipl' | 'wpl') || 'ipl';
      const allPlayers = await api.getPlayers(undefined, teamLeague);
      
      // Normalize IDs for matching
      const normalizeId = (id: string | number | undefined): string => {
        if (!id) return '';
        const str = String(id).trim();
        const numMatch = str.replace(/^team/i, '').match(/^\d+$/);
        return numMatch ? numMatch[0] : str.toLowerCase();
      };
      
      const normalizedTeamId = normalizeId(teamData.id);
      const teamIdVariations = [
        String(teamData.id),
        normalizedTeamId,
        `team${normalizedTeamId}`,
        String(teamData.id).replace(/^team/i, ''),
        String(teamData.id).toLowerCase(),
        String(teamData.id).toUpperCase()
      ];
      
      const teamPlayers = allPlayers.filter((p: Player) => {
        const normalizedPlayerTeamId = normalizeId(p.teamId);
        const playerTeamIdVariations = [
          String(p.teamId),
          normalizedPlayerTeamId,
          `team${normalizedPlayerTeamId}`,
          String(p.teamId).replace(/^team/i, ''),
          String(p.teamId).toLowerCase(),
          String(p.teamId).toUpperCase()
        ];
        
        return teamIdVariations.some(tv => 
          playerTeamIdVariations.some(pv => pv === tv)
        );
      });
      
      const finalPlayers = teamPlayers.length > 0 
        ? teamPlayers 
        : (teamData.players || []);
      
      setTeamData(prev => prev ? {
        ...prev,
        players: sortPlayersByRoleAndAge(finalPlayers)
      } : null);
      
      // If the updated player is currently selected in the modal, update it
      if (selectedPlayer && playerId && selectedPlayer.id === playerId) {
        const updatedPlayer = allPlayers.find(p => p.id === playerId);
        if (updatedPlayer) {
          setSelectedPlayer(updatedPlayer);
        }
      }
    } catch (error) {
      console.error('Error refreshing team data after player update:', error);
    }
  }, [teamData?.id, league, selectedPlayer?.id]);

  // Fetch season player & team scorecard stats once team data is loaded
  useEffect(() => {
    if (!teamData) return;
    fetchPlayerStats();
  }, [teamData?.id, league]);

  const sortedTeamAchievements = [...teamAchievements].sort((a, b) => {
    const aTime = new Date(a.matchDate || a.updatedAt || '').getTime();
    const bTime = new Date(b.matchDate || b.updatedAt || '').getTime();
    if (Number.isNaN(aTime) && Number.isNaN(bTime)) return 0;
    if (Number.isNaN(aTime)) return 1;
    if (Number.isNaN(bTime)) return -1;
    return bTime - aTime;
  });

  const getAchievementPlayerName = (entry: AchievementEntry): string => {
    if (!entry.playerId) return teamData?.shortName ? `${teamData.shortName} squad` : 'Team';
    const found = teamData?.players?.find((p) => p.id === entry.playerId);
    return found?.name || 'Player';
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-950 via-gray-900 to-gray-950">
        <AuroraBackground />
        <Navbar />
        <div className="flex items-center justify-center h-96">
          <LoadingSpinner size="lg" />
        </div>
        <Footer />
      </div>
    );
  }

  if (!teamData) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-950 via-gray-900 to-gray-950">
        <AuroraBackground />
        <Navbar />
        <div className="text-center py-20">
          <h1 className="text-2xl font-bold text-white mb-4">Team Not Found</h1>
          <p className="text-gray-400 mb-6">This team does not exist.</p>
          <button
            onClick={() => router.push(league === 'wpl' ? '/wpl/teams' : '/teams')}
            className="px-6 py-2 bg-gradient-to-r from-ipl-blue-dark to-ipl-purple hover:from-ipl-purple hover:to-ipl-gold text-white rounded-lg transition-all duration-300 transform hover:scale-105"
          >
            Back to Teams
          </button>
        </div>
        <Footer />
      </div>
    );
  }

  // Determine league from team data or prop
  const teamLeague = teamData.league || league || 'ipl';
  const isWPL = teamLeague === 'wpl';

  const safePalette = getSafeTeamPalette(teamData);
  const primaryColor = createColorVariations(safePalette.primary);
  const secondaryColor = createColorVariations(safePalette.secondary);
  const teamLogoPath = getAnimatedLogoPath(teamData.id, teamData.shortName, teamData.league);
  const fallbackLogoPath = getLogoPath(teamData.id);
  const trophies = Array.isArray(teamData.trophies) ? teamData.trophies : [];
  const trophyCount = trophies.length;
  const trophyYears = trophies.map(trophy => trophy.year).filter(Boolean).sort((a, b) => a - b);
  const rosterHealth = computeFranchiseRosterHealth(teamData.id || teamData.shortName, teamData.players || []);

  const squadPlayers = teamData.players || [];
  const domesticPlayersCount = squadPlayers.filter(isDomesticIndianPlayer).length;
  const overseasPlayersCount = squadPlayers.length - domesticPlayersCount;

  const batsmen = squadPlayers.filter((p) => normalizeRoleBucket(p) === 'batter');
  const wicketkeepers = squadPlayers.filter((p) => normalizeRoleBucket(p) === 'wicketkeeper');
  const allRounders = squadPlayers.filter((p) => normalizeRoleBucket(p) === 'allrounder');
  const bowlers = squadPlayers.filter((p) => normalizeRoleBucket(p) === 'bowler');

  const seasonPlayerRows = buildSeasonPlayerRows(squadPlayers, playerStats);
  const overallPlayerRows = buildOverallPlayerRows(squadPlayers);
  const chartRows = (statsScope === 'season' && seasonPlayerRows.some(r => r.matches > 0)) ? seasonPlayerRows : overallPlayerRows;
  const chartScopeLabel = (statsScope === 'season' && seasonPlayerRows.some(r => r.matches > 0)) ? `Season ${SEASON_YEAR}` : 'IPL Career Record';
  const chartSourceLabel = (statsScope === 'season' && seasonPlayerRows.some(r => r.matches > 0)) ? 'Published scorecards' : 'Official Cricbuzz Career Stats';
  const chartConfigs: Array<{ metric: PlayerPerformanceMetric; title: string; color: string }> = [
    { metric: 'runs', title: 'Most Runs', color: primaryColor.solid },
    { metric: 'wickets', title: 'Most Wickets', color: secondaryColor.solid },
    { metric: 'sixes', title: 'Most Sixes', color: '#F97316' },
    { metric: 'strikeRate', title: 'Best Batting Strike Rate', color: '#F59E0B' },
    { metric: 'economy', title: 'Best Economy', color: '#10B981' },
    { metric: 'bowlingStrikeRate', title: 'Best Bowling Strike Rate', color: '#38BDF8' },
  ];

  // Overview Team Leaders Strip computations
  const keyCaptainId = (keyPlayers as any)?.captain;
  const teamCaptain =
    squadPlayers.find((p) => p.isCaptain) ||
    squadPlayers.find((p) => keyCaptainId && p.id === keyCaptainId) ||
    null;
  const topRunLeader = [...chartRows].sort((a, b) => b.runs - a.runs)[0] || null;
  const topWicketLeader = [...chartRows].sort((a, b) => b.wickets - a.wickets)[0] || null;

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen relative overflow-x-hidden">
        <TeamAuroraBackground primaryColor={primaryColor.solid} secondaryColor={secondaryColor.solid} />
        <Navbar />
        <TeamQuickSwitcher currentShortName={teamData.shortName} league={teamLeague} activeTab={activeTab} />
        
        <main className="relative">
        {/* Enhanced Hero Section */}
        <section className="relative py-16 md:py-20 border-b border-white/10 overflow-hidden">
          {/* Animated Background Layers */}
          <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/40 to-black/70" />
          <motion.div
            className="absolute inset-0"
            style={{
              background: `linear-gradient(135deg, ${primaryColor.solid}26, ${secondaryColor.solid}20)`,
              backgroundSize: '200% 200%',
            }}
            animate={
              prefersReducedMotion
                ? { backgroundPosition: '0% 0%' }
                : { backgroundPosition: ['0% 0%', '100% 100%', '0% 0%'] }
            }
            transition={
              prefersReducedMotion ? { duration: 0 } : { duration: 18, repeat: Infinity, ease: 'linear' }
            }
          />
          
          {/* Particle System */}
          {!prefersReducedMotion && (
            <ParticleBackground
              primaryColor={primaryColor.solid}
              secondaryColor={secondaryColor.solid}
              particleCount={32}
            />
          )}

          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            {/* Back Button */}
            <motion.button 
              onClick={() => router.push(isWPL ? '/wpl/teams' : '/teams')}
              className="mb-6 flex items-center gap-2 text-gray-400 hover:text-white transition-colors text-sm"
              whileHover={{ x: -4 }}
              whileTap={{ scale: 0.95 }}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Back to Teams
            </motion.button>

            {/* Live Match Banner (Context-Aware Hero Strip) */}
            {liveMatch && (
              <div className="mb-8 rounded-2xl border border-rose-500/40 bg-gradient-to-r from-rose-950/75 via-slate-900/90 to-rose-950/60 p-4 backdrop-blur-xl shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-500/20 border border-rose-400/40 text-rose-300 text-xs font-black uppercase tracking-wider">
                    <Radio className="w-3.5 h-3.5 animate-pulse" />
                    LIVE NOW
                  </span>
                  <div>
                    <p className="text-sm sm:text-base font-bold text-white">
                      {liveMatch.team1?.shortName} vs {liveMatch.team2?.shortName}
                      {liveScoreSummary ? <span className="ml-2 text-amber-300 font-black">· {liveScoreSummary}</span> : null}
                    </p>
                    {liveMatch.venue && (
                      <p className="text-xs text-white/60">{liveMatch.venue}</p>
                    )}
                  </div>
                </div>
                <Link
                  href={isWPL ? '/wpl/live-score' : '/live-score'}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-colors shrink-0"
                >
                  <span>Live Match Center</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
              {/* Left: Team Info */}
              <div className="space-y-8">
                {/* Team Badge + Live Points Table Rank */}
                <div className="flex flex-wrap items-center gap-3">
                  <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-700 bg-gray-900/70 backdrop-blur-sm"
                    style={{
                      boxShadow: `0 4px 20px ${primaryColor.solid}20`,
                    }}
                  >
                    {!isWPL && <IPLLogo size="sm" />}
                    {isWPL && <span className="text-sm font-bold text-purple-400">WPL</span>}
                    <span className="text-sm font-bold text-white">{teamData.shortName}</span>
                    <div className="ml-2">
                      <QualifiedBadge
                        qualified={Boolean(pointsStanding?.qualified || (teamData as any).stats?.qualified)}
                        eliminated={Boolean(pointsStanding?.eliminated || (teamData as any).stats?.eliminated)}
                        season={SEASON_YEAR}
                        showSeason
                      />
                    </div>
                  </motion.div>

                  {pointsStanding && (
                    <Link
                      href={isWPL ? '/wpl/points-table' : '/ipl/points-table'}
                      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 text-xs font-bold text-amber-200 transition-colors"
                      title="View full Points Table"
                    >
                      <Award className="w-3.5 h-3.5 text-amber-400" />
                      <span>
                        #{pointsStanding.rank} in Table · {pointsStanding.points} pts · NRR {formatNetRunRate(pointsStanding.netRunRate)}
                      </span>
                    </Link>
                  )}
                </div>

                {/* Team Name with Animation */}
                <motion.h1 
                  className="text-5xl md:text-6xl font-black text-white leading-tight"
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                  style={{
                    textShadow: `0 4px 30px ${primaryColor.solid}40`,
                  }}
                >
                  {teamData.name}
                </motion.h1>

                {teamLeague === 'ipl' && isIplReigningChampionTeam(teamData) && (
                  <motion.div
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.16 }}
                    className="max-w-xl"
                  >
                    <IplChampionHighlight variant="compact" showLinks={false} />
                  </motion.div>
                )}
                
                {/* Description */}
                <motion.p 
                  className="text-lg text-gray-300 leading-relaxed max-w-xl"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.2 }}
                >
                  {teamData.description}
                </motion.p>

                {/* Form Guide */}
                {allMatches.length > 0 && (
                  <FormGuide 
                    matches={allMatches}
                    teamId={teamData.id}
                    primaryColor={primaryColor.solid}
                  />
                )}

                {/* Trophy Showcase */}
                {trophyCount > 0 && (
                  <TrophyCounter
                    trophyCount={trophyCount}
                    trophyYears={trophyYears}
                    primaryColor={primaryColor.solid}
                    teamName={teamData.shortName}
                  />
                )}

                {/* Quick Actions Bar */}
                <QuickActionsBar
                  primaryColor={primaryColor.solid}
                  onSquadClick={() => {
                    setActiveTab('squad');
                    setPendingScrollTarget({ tab: 'squad', section: 'squad' });
                  }}
                  onFixturesClick={() => {
                    setActiveTab('matches');
                    setPendingScrollTarget({ tab: 'matches', section: 'fixtures' });
                  }}
                  onNewsClick={() => router.push(isWPL ? '/wpl/news' : '/ipl/news')}
                  league={teamLeague}
                  showPlayerCards={false}
                />
              </div>

              {/* Right: Team Logo */}
              <motion.div 
                className="relative flex items-center justify-center"
                initial={{ opacity: 0, scale: 0.8, rotateY: 90 }}
                animate={{ opacity: 1, scale: 1, rotateY: 0 }}
                transition={{ duration: 0.8, delay: 0.3 }}
              >
                <motion.div 
                  className="relative w-80 h-80 md:w-96 md:h-96 flex items-center justify-center"
                  whileHover={prefersReducedMotion ? undefined : { scale: 1.05, rotate: 5 }}
                  transition={{ type: 'spring', stiffness: 300 }}
                >
                  {/* Glow effect behind logo */}
                  <motion.div
                    className="absolute inset-0 rounded-full blur-3xl"
                    style={{
                      background: `radial-gradient(circle, ${primaryColor.solid}40, transparent)`,
                    }}
                    animate={
                      prefersReducedMotion
                        ? { opacity: 0.35, scale: 1 }
                        : { scale: [1, 1.2, 1], opacity: [0.3, 0.6, 0.3] }
                    }
                    transition={prefersReducedMotion ? { duration: 0 } : { duration: 3, repeat: Infinity }}
                  />
                  
                  {teamLogoPath.endsWith('.json') ? (
                    <div className="w-full h-full relative z-10">
                      <RCBLottie className="w-full h-full" />
                    </div>
                  ) : teamLogoPath.endsWith('rcb_logo_premium.svg') ? (
                    <div className="w-full h-full flex items-center justify-center relative z-10">
                      <RCBLionLogo className="w-full h-full" />
                    </div>
                  ) : (
                    <img 
                      src={teamLogoPath}
                      alt={`${teamData.shortName} logo`}
                      className="w-full h-full object-contain relative z-10 drop-shadow-2xl"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = fallbackLogoPath;
                      }}
                    />
                  )}
                </motion.div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* Tab Navigation */}
        <section className="sticky top-16 md:top-20 z-40 border-b border-white/10 bg-black/30 backdrop-blur-2xl">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex gap-2 overflow-x-auto py-3" role="tablist" aria-label="Team sections">
              {[
                { id: 'overview', label: 'Overview' },
                { id: 'matches', label: 'Matches' },
                { id: 'squad', label: 'Squad' },
                { id: 'tactics', label: 'Tactics & XI' },
                { id: 'stats', label: 'Stats' },
                { id: 'about', label: 'About' }
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  role="tab"
                  aria-selected={activeTab === (tab.id as any)}
                  className={`relative shrink-0 px-4 sm:px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-white/20 ${
                    activeTab === (tab.id as any) ? 'text-white' : 'text-white/70 hover:text-white'
                  }`}
                >
                  {activeTab === (tab.id as any) && (
                    <motion.div
                      layoutId="team-tab-indicator"
                      className="absolute inset-0 rounded-xl border"
                      style={{
                        background: `linear-gradient(135deg, ${primaryColor.light}, ${secondaryColor.light})`,
                        borderColor: primaryColor.medium,
                        boxShadow: `0 10px 30px ${primaryColor.glow}10`,
                      }}
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 360, damping: 30 }
                      }
                    />
                  )}
                  {tab.label}
                </button>
              ))}
          </div>
          </div>
        </section>

        {/* Content Sections */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 pt-10">
          <AnimatePresence mode="wait">
            {activeTab === 'overview' && (
              <motion.div
                key="overview"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.3 }}
                className="space-y-10"
              >
                <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
                  <div>
                    <p className="text-xs uppercase tracking-[0.2em] text-white/60">Overview</p>
                    <h2 className="text-2xl md:text-3xl font-black text-white">Team snapshot</h2>
                  </div>
                  <div className="text-sm text-white/60">
                    Season {SEASON_YEAR} Overview
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {[
                    { label: 'Squad Size', value: squadPlayers.length, Icon: UsersIcon },
                    { label: 'Captains', value: squadPlayers.filter(p => p.isCaptain).length, Icon: StarIcon },
                    { label: 'Overseas', value: overseasPlayersCount, Icon: GlobeIcon },
                    { label: 'All-rounders', value: allRounders.length, Icon: AllRounderIcon }
                  ].map((stat) => (
                    <motion.div
                      key={stat.label}
                      className="group relative overflow-hidden rounded-2xl border border-white/10 bg-white/5 backdrop-blur-xl p-5 shadow-xl shadow-black/20"
                      whileHover={prefersReducedMotion ? undefined : { y: -4, scale: 1.02 }}
                      transition={{ type: 'spring', stiffness: 260, damping: 22 }}
                    >
                      <div
                        className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500"
                        style={{
                          background: `radial-gradient(600px 160px at 20% 0%, ${primaryColor.light}, transparent 70%),
                                       radial-gradient(600px 160px at 80% 100%, ${secondaryColor.light}, transparent 70%)`,
                        }}
                      />
                      <div className="relative">
                        <div className="mb-3" style={{ color: primaryColor.solid }}>
                          <stat.Icon className="w-6 h-6" color={primaryColor.solid} />
                        </div>
                        <p className="text-3xl font-black text-white mb-1">{stat.value}</p>
                        <p className="text-xs font-semibold uppercase tracking-wide text-white/60">{stat.label}</p>
                      </div>
                    </motion.div>
                  ))}
                </div>

                {/* 2027 Franchise Purse & Auction Readiness Telemetry */}
                {rosterHealth && (
                  <div className="rounded-3xl border border-white/10 bg-gradient-to-r from-slate-900/90 via-slate-800/80 to-slate-900/90 p-6 md:p-8 backdrop-blur-2xl shadow-2xl relative overflow-hidden space-y-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
                      <div>
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 mb-2">
                          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                          TATA IPL 2027 Franchise Telemetry
                        </div>
                        <h3 className="text-xl md:text-2xl font-black text-white">
                          {rosterHealth.team.name} Auction & Roster Status
                        </h3>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-left sm:text-right">
                          <p className="text-xs uppercase font-bold text-white/50 tracking-wider">Remaining Purse</p>
                          <p className="text-2xl font-black text-emerald-400">{rosterHealth.formattedRemainingPurse}</p>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                      <div className="p-4 rounded-2xl bg-white/[0.04] border border-white/10">
                        <p className="text-xs uppercase font-bold text-white/50">Spent Purse</p>
                        <p className="text-xl font-black text-white mt-1">{rosterHealth.formattedSpentPurse}</p>
                        <p className="text-[11px] text-white/40 mt-0.5">Base: ₹130.00 Cr</p>
                      </div>

                      <div className="p-4 rounded-2xl bg-white/[0.04] border border-white/10">
                        <p className="text-xs uppercase font-bold text-white/50">Auction Open Slots</p>
                        <p className="text-xl font-black text-amber-400 mt-1">{rosterHealth.squadOpenSlots} slots</p>
                        <p className="text-[11px] text-white/40 mt-0.5">Min 18 / Max 25</p>
                      </div>

                      <div className="p-4 rounded-2xl bg-white/[0.04] border border-white/10">
                        <p className="text-xs uppercase font-bold text-white/50">Overseas Quota</p>
                        <p className="text-xl font-black text-cyan-400 mt-1">{rosterHealth.overseasCount} / 8</p>
                        <p className="text-[11px] text-white/40 mt-0.5">{rosterHealth.overseasOpenSlots} slot{rosterHealth.overseasOpenSlots === 1 ? '' : 's'} open</p>
                      </div>

                      <div className="p-4 rounded-2xl bg-white/[0.04] border border-white/10">
                        <p className="text-xs uppercase font-bold text-white/50">Retained Core</p>
                        <p className="text-xl font-black text-white mt-1">{rosterHealth.squadCount} players</p>
                        <p className="text-[11px] text-emerald-400 mt-0.5 font-semibold">2027 Status: Active</p>
                      </div>
                    </div>

                    {/* Role Composition */}
                    <div className="space-y-2 pt-2 border-t border-white/10">
                      <div className="flex items-center justify-between text-xs text-white/70">
                        <span className="font-semibold uppercase tracking-wider text-[11px]">Squad Composition</span>
                        <span>
                          {rosterHealth.roles.batters.count} Batters · {rosterHealth.roles.keepers.count} Keepers · {rosterHealth.roles.allRounders.count} All-rounders · {rosterHealth.roles.bowlers.count} Bowlers
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden flex">
                        <div className="h-full bg-blue-500" style={{ width: `${rosterHealth.roles.batters.percentage}%` }} title={`Batters: ${rosterHealth.roles.batters.count}`} />
                        <div className="h-full bg-amber-500" style={{ width: `${rosterHealth.roles.keepers.percentage}%` }} title={`Keepers: ${rosterHealth.roles.keepers.count}`} />
                        <div className="h-full bg-emerald-500" style={{ width: `${rosterHealth.roles.allRounders.percentage}%` }} title={`All-rounders: ${rosterHealth.roles.allRounders.count}`} />
                        <div className="h-full bg-purple-500" style={{ width: `${rosterHealth.roles.bowlers.percentage}%` }} title={`Bowlers: ${rosterHealth.roles.bowlers.count}`} />
                      </div>
                    </div>
                  </div>
                )}

                {/* Team Leaders & Core Strip */}
                {(teamCaptain || coachingStaff?.headCoach || topRunLeader || topWicketLeader) && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="rounded-2xl border border-white/10 bg-slate-900/65 p-4 backdrop-blur-xl">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-amber-300">Captain</p>
                      <p className="text-base font-black text-white mt-1 truncate">
                        {teamCaptain ? teamCaptain.name : 'TBA'}
                      </p>
                      <p className="text-xs text-white/55 mt-0.5">
                        {teamCaptain?.role || 'Squad Skipper'}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-white/10 bg-slate-900/65 p-4 backdrop-blur-xl">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-sky-300">Head Coach</p>
                      <p className="text-base font-black text-white mt-1 truncate">
                        {coachingStaff?.headCoach || 'TBA'}
                      </p>
                      <p className="text-xs text-white/55 mt-0.5">
                        {coachingStaff?.mentor ? `Mentor: ${coachingStaff.mentor}` : 'Team Management'}
                      </p>
                    </div>
                    <div
                      onClick={() => setActiveTab('stats')}
                      className="cursor-pointer rounded-2xl border border-white/10 bg-slate-900/65 hover:border-white/25 p-4 backdrop-blur-xl transition-colors"
                    >
                      <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">Top Run-Scorer</p>
                      <p className="text-base font-black text-white mt-1 truncate">
                        {topRunLeader && topRunLeader.runs > 0 ? topRunLeader.playerName : '—'}
                      </p>
                      <p className="text-xs text-white/55 mt-0.5">
                        {topRunLeader && topRunLeader.runs > 0
                          ? `${topRunLeader.runs} runs · SR ${topRunLeader.strikeRate.toFixed(1)}`
                          : 'View full batting stats'}
                      </p>
                    </div>
                    <div
                      onClick={() => setActiveTab('stats')}
                      className="cursor-pointer rounded-2xl border border-white/10 bg-slate-900/65 hover:border-white/25 p-4 backdrop-blur-xl transition-colors"
                    >
                      <p className="text-[11px] font-bold uppercase tracking-wider text-cyan-300">Top Wicket-Taker</p>
                      <p className="text-base font-black text-white mt-1 truncate">
                        {topWicketLeader && topWicketLeader.wickets > 0 ? topWicketLeader.playerName : '—'}
                      </p>
                      <p className="text-xs text-white/55 mt-0.5">
                        {topWicketLeader && topWicketLeader.wickets > 0
                          ? `${topWicketLeader.wickets} wkts · Econ ${topWicketLeader.economy.toFixed(2)}`
                          : 'View full bowling stats'}
                      </p>
                    </div>
                  </div>
                )}

                {/* Match & Season Snapshot */}
                {seasonStats && (
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in">
                    {/* Season summary */}
                    <div
                      className="rounded-3xl backdrop-blur-xl p-6 border shadow-xl flex flex-col justify-between"
                      style={{
                        background: `linear-gradient(135deg, ${primaryColor.light}, ${secondaryColor.light})`,
                        borderColor: primaryColor.medium,
                        boxShadow: `0 10px 30px ${primaryColor.glow}15`,
                      }}
                    >
                      <div className="flex items-center justify-between mb-4">
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: primaryColor.textOnLight }}>
                            Season snapshot
                          </p>
                          <h3 className="text-2xl font-black" style={{ color: primaryColor.text }}>
                            {teamData.shortName} 2027
                          </h3>
                        </div>
                        <div className="w-8 h-8 opacity-20">
                          <TrophyIcon className="w-full h-full" color={primaryColor.solid} />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4 mb-4 text-sm">
                        <div>
                          <p className="text-gray-400">Matches</p>
                          <p className="text-xl font-bold text-white">{seasonStats.matchesPlayed}</p>
                        </div>
                        <div>
                          <p className="text-gray-400">Win %</p>
                          <p className="text-xl font-bold text-ipl-gold">{seasonStats.winPercentage}%</p>
                        </div>
                        <div>
                          <p className="text-gray-400">Wins</p>
                          <p className="text-lg font-semibold text-green-400">{seasonStats.wins}</p>
                        </div>
                        <div>
                          <p className="text-gray-400">Losses</p>
                          <p className="text-lg font-semibold text-red-400">{seasonStats.losses}</p>
                        </div>
                      </div>

                      <div className="mt-2">
                        <div className="flex items-center justify-between mb-1 text-xs text-gray-400">
                          <span>Season progress</span>
                          <span>
                            {seasonStats.matchesPlayed} matches · {seasonStats.noResult} NR
                          </span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-black/30 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-green-500 via-ipl-gold to-red-500"
                            style={{ width: `${Math.max(seasonStats.winPercentage, 4)}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Last match */}
                    <div
                      className="rounded-3xl backdrop-blur-xl p-6 border shadow-xl flex flex-col"
                      style={{
                        background: 'linear-gradient(135deg, rgba(15,23,42,0.75), rgba(15,23,42,0.92))',
                        borderColor: 'rgba(148,163,184,0.35)',
                      }}
                    >
                      <p className="text-xs font-semibold uppercase tracking-wide text-gray-300/80 mb-2">Last match</p>
                      {lastMatch ? (
                        <>
                          <p className="text-sm text-gray-300/80 mb-1">
                            {new Date(lastMatch.date).toLocaleDateString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                            })}{' '}
                            · {lastMatch.venue}
                          </p>
                          <p className="text-lg font-semibold text-white mb-1">
                            {lastMatch.team1.shortName} vs {lastMatch.team2.shortName}
                          </p>
                          <p className="text-sm text-gray-200/80 mb-3 max-w-full overflow-hidden truncate whitespace-nowrap">{lastMatch.result || 'Result not available'}</p>
                          <p className="text-xs text-gray-400 mb-3">Status: {lastMatch.status}</p>
                          {renderMatchAdvisory(lastMatch)}
                          {lastMatch.status === 'completed' && (
                            <button
                              onClick={() => fetchScorecard(lastMatch.id)}
                              disabled={loadingScorecard}
                              className="mt-auto px-4 py-2 rounded-lg bg-gradient-to-r from-green-600 to-emerald-600 text-white font-semibold hover:from-green-700 hover:to-emerald-700 transition-all disabled:opacity-50 text-sm"
                            >
                              {loadingScorecard ? 'Loading...' : 'View scorecard'}
                            </button>
                          )}
                        </>
                      ) : (
                        <p className="text-sm text-gray-300/80">No completed matches yet this season.</p>
                      )}
                    </div>

                    {/* Next match */}
                    <div
                      className="rounded-3xl backdrop-blur-xl p-6 border shadow-xl flex flex-col"
                      style={{
                        background: `linear-gradient(135deg, ${primaryColor.light}70, rgba(15,23,42,0.92))`,
                        borderColor: primaryColor.medium,
                        boxShadow: `0 10px 30px ${primaryColor.glow}10`,
                      }}
                    >
                      <p className="text-xs font-semibold uppercase tracking-wide text-gray-300/80 mb-2">Next match</p>
                      {nextMatch ? (
                        <>
                          <p className="text-sm text-gray-300/80 mb-1">
                            {new Date(nextMatch.date).toLocaleDateString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                            })}{' '}
                            · {nextMatch.venue}
                          </p>
                          <p className="text-lg font-semibold text-white mb-1">
                            {nextMatch.team1.shortName} vs {nextMatch.team2.shortName}
                          </p>
                          <p className="text-xs text-gray-400 mb-3">Status: {nextMatch.status}</p>
                          {renderMatchAdvisory(nextMatch)}
                          <div className="mb-3">
                            <MatchPredictorCard
                              match={nextMatch}
                              allMatches={allMatches}
                              variant="compact"
                              matchCenterHref={`/matches/${nextMatch.id}?league=${league}`}
                            />
                          </div>
                          <button
                            onClick={() => {
                              setActiveTab('matches');
                              setPendingScrollTarget({ tab: 'matches', section: 'fixtures' });
                            }}
                            className="mt-auto px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15 border border-white/10 text-white font-semibold transition-colors text-sm"
                          >
                            See all fixtures & H2H
                          </button>
                        </>
                      ) : (
                        <p className="text-sm text-gray-300/80">No upcoming matches scheduled yet.</p>
                      )}
                    </div>
                  </div>
                )}

                {(achievementsLoading || sortedTeamAchievements.length > 0) && (
                  <div
                    className="rounded-3xl backdrop-blur-xl p-8 border shadow-xl"
                    style={{
                      background: 'linear-gradient(135deg, rgba(15,23,42,0.78), rgba(15,23,42,0.92))',
                      borderColor: 'rgba(148,163,184,0.35)',
                    }}
                  >
                    <div className="flex items-center justify-between mb-6">
                      <div className="flex items-center gap-3">
                        <TrophyIcon className="w-7 h-7" color={primaryColor.solid} />
                        <h3 className="text-2xl font-black text-white">Season achievements</h3>
                      </div>
                      <span className="text-xs uppercase tracking-wide text-gray-400">Season {SEASON_YEAR}</span>
                    </div>

                    {achievementsLoading ? (
                      <div className="text-sm text-gray-400">Loading achievements...</div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {sortedTeamAchievements.map((achievement) => (
                          <div
                            key={achievement.id}
                            className="rounded-2xl border border-white/10 bg-white/5 p-4"
                          >
                            <div className="flex items-center justify-between text-xs text-gray-400 mb-2">
                              <span className="uppercase tracking-wide">
                                {achievement.matchLabel || 'Match highlight'}
                              </span>
                              {achievement.matchDate && (
                                <span>
                                  {new Date(achievement.matchDate).toLocaleDateString('en-IN', {
                                    day: 'numeric',
                                    month: 'short',
                                  })}
                                </span>
                              )}
                            </div>
                            <p className="text-base font-semibold text-white mb-1">{achievement.title}</p>
                            <p className="text-xs text-gray-300 mb-2">{getAchievementPlayerName(achievement)}</p>
                            {achievement.value && (
                              <p className="text-sm text-ipl-gold mb-1">{achievement.value}</p>
                            )}
                            {achievement.description && (
                              <p className="text-xs text-gray-300">{achievement.description}</p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </motion.div>
            )}
            {activeTab === 'matches' && (
              <motion.div
                key="matches"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.3 }}
                className="space-y-10 scroll-mt-32"
                data-section="fixtures"
              >
                <div
                  className="rounded-3xl backdrop-blur-xl p-6 sm:p-8 border shadow-xl"
                  style={{
                    background: `linear-gradient(135deg, ${primaryColor.light}, ${secondaryColor.light})`,
                    borderColor: primaryColor.medium,
                    boxShadow: `0 10px 30px ${primaryColor.glow}15`,
                  }}
                >
                  <UpcomingFixturesWidget team={teamData} matches={allMatches} onViewScorecard={fetchScorecard} />
                </div>

                {!isWPL && (
                  <TeamH2HMatrix
                    teamShortName={teamData.shortName}
                    teamId={teamData.id}
                    primaryColor={primaryColor.solid}
                    secondaryColor={secondaryColor.solid}
                  />
                )}
              </motion.div>
            )}

            {activeTab === 'squad' && (
              <motion.div 
                key="squad"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.3 }}
                className="space-y-12 scroll-mt-32"
                data-section="squad"
              >
              {/* Player Comparison Button */}
              {teamData && teamData.players && teamData.players.length > 1 && (
                <div className="flex justify-center gap-4">
                  <motion.button
                    onClick={() => setShowPlayerComparison(true)}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="px-8 py-4 rounded-xl font-bold text-lg"
                    style={{
                      background: `linear-gradient(135deg, ${primaryColor.solid}, ${secondaryColor.solid})`,
                      color: '#FFFFFF',
                      boxShadow: `0 10px 30px ${primaryColor.glow}40`,
                    }}
                  >
                    Compare Players
                  </motion.button>
                </div>
              )}
              
              {/* Redesigned Interactive Squad & Player Panels */}
              <SquadRosterSection
                players={(teamData.players || []).map(getPlayerRealStats)}
                league={teamLeague}
                teamName={teamData.name}
                teamShortName={teamData.shortName}
                primaryColor={primaryColor.solid}
                secondaryColor={secondaryColor.solid}
                keyPlayersConfig={keyPlayers || undefined}
                showSpotlight
              />
              </motion.div>
            )}

            {activeTab === 'tactics' && (
              <motion.div
                key="tactics"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.3 }}
                className="space-y-10"
              >
                <div
                  className="rounded-3xl backdrop-blur-xl p-6 sm:p-8 border shadow-xl"
                  style={{
                    background: `linear-gradient(135deg, ${primaryColor.light}, ${secondaryColor.light})`,
                    borderColor: primaryColor.medium,
                    boxShadow: `0 10px 30px ${primaryColor.glow}15`,
                  }}
                >
                  <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-4">
                    <div>
                      <p className="text-xs uppercase font-bold tracking-[0.2em] text-amber-300">Tactics & Playing XI</p>
                      <h3 className="text-2xl sm:text-3xl font-black text-white">
                        {teamData.name} Projected 11 & Impact Player
                      </h3>
                      <p className="text-xs sm:text-sm text-white/60 mt-1">
                        Tactical formation enforcing the official BCCI 4-Overseas Cap with dual-strategy Impact Sub.
                      </p>
                    </div>
                  </div>

                  <PitchFormationView
                    players={teamData.players || []}
                    selectedTeamId={teamData.id || teamData.shortName || 'rcb'}
                    lastMatch={lastMatch}
                    onViewPlayer={(p: Player) => {
                      setSelectedPlayer(p);
                      setIsModalOpen(true);
                    }}
                  />
                </div>
              </motion.div>
            )}

            {activeTab === 'stats' && (
              <motion.div 
                key="stats"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.3 }}
                className="space-y-10"
              >
              <KeyPlayersSection
                teamData={teamData}
                keyPlayers={keyPlayers}
                primaryColor={primaryColor}
                secondaryColor={secondaryColor}
              />
              <StatsTab 
                teamData={teamData} 
                primaryColor={primaryColor} 
                secondaryColor={secondaryColor}
                batsmen={batsmen}
                bowlers={bowlers}
                allRounders={allRounders}
                wicketkeepers={wicketkeepers}
                playerStats={playerStats}
                seasonTeamStats={seasonTeamStats}
                statsScope={statsScope}
                onStatsScopeChange={setStatsScope}
              />
              
              {teamData && teamData.players && teamData.players.length > 0 && (
                <div className="space-y-6 mt-10">
                  <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
                    <div>
                      <h3 className="text-2xl font-black text-white">Player Leaderboards</h3>
                      <p className="text-sm text-gray-300">
                        Ranked batting and bowling charts aligned to common IPL stat categories.
                      </p>
                    </div>
                    <p className="text-xs uppercase tracking-[0.18em] text-gray-400">
                      {chartScopeLabel}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
                    {chartConfigs.map((chart) => (
                      <div
                        key={chart.metric}
                        className="rounded-3xl backdrop-blur-xl p-8 border shadow-xl"
                        style={{
                          background: `linear-gradient(135deg, ${primaryColor.light}, ${secondaryColor.light})`,
                          borderColor: primaryColor.medium,
                          boxShadow: `0 10px 30px ${primaryColor.glow}15`,
                        }}
                      >
                        <PlayerPerformanceChart
                          rows={chartRows}
                          metric={chart.metric}
                          title={chart.title}
                          color={chart.color}
                          scopeLabel={chartScopeLabel}
                          sourceLabel={chartSourceLabel}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}
              </motion.div>
            )}

            {activeTab === 'about' && (
              <motion.div
                key="about"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.3 }}
                className="space-y-8"
              >
                <AboutTab teamData={teamData} primaryColor={primaryColor} secondaryColor={secondaryColor} coachingStaff={coachingStaff} />

                {/* Trophy Showcase Gallery */}
                {teamData && (
                  <div className="rounded-3xl backdrop-blur-xl p-8 border shadow-xl"
                       style={{
                         background: `linear-gradient(135deg, ${primaryColor.light}, ${secondaryColor.light})`,
                         borderColor: primaryColor.medium,
                         boxShadow: `0 10px 30px ${primaryColor.glow}15`,
                       }}>
                    <TrophyShowcaseGallery
                      team={teamData}
                      primaryColor={primaryColor.solid}
                      secondaryColor={secondaryColor.solid}
                    />
                  </div>
                )}

                {/* Interactive Stadium Tour */}
                {teamData && teamData.homeGrounds && teamData.homeGrounds.length > 0 && (
                  <div className="rounded-3xl backdrop-blur-xl p-8 border shadow-xl"
                       style={{
                         background: `linear-gradient(135deg, ${primaryColor.light}, ${secondaryColor.light})`,
                         borderColor: primaryColor.medium,
                         boxShadow: `0 10px 30px ${primaryColor.glow}15`,
                       }}>
                    <InteractiveStadiumTour
                      team={teamData}
                      primaryColor={primaryColor.solid}
                      secondaryColor={secondaryColor.solid}
                    />
                  </div>
                )}

                {/* Team History Timeline */}
                {teamData && (
                  <div className="rounded-3xl backdrop-blur-xl p-8 border shadow-xl"
                       style={{
                         background: `linear-gradient(135deg, ${primaryColor.light}, ${secondaryColor.light})`,
                         borderColor: primaryColor.medium,
                         boxShadow: `0 10px 30px ${primaryColor.glow}15`,
                       }}>
                    <h3 className="text-2xl font-black mb-6 flex items-center gap-3" style={{ color: primaryColor.textOnLight }}>
                      <TrophyIcon className="w-8 h-8" color={primaryColor.solid} />
                      Team History
                    </h3>
                    <TeamHistoryTimeline team={teamData} primaryColor={primaryColor.solid} />
                  </div>
                )}

                {/* Team News Feed */}
                {teamData && (
                  <div className="rounded-3xl backdrop-blur-xl p-8 border shadow-xl"
                       style={{
                         background: `linear-gradient(135deg, ${primaryColor.light}, ${secondaryColor.light})`,
                         borderColor: primaryColor.medium,
                         boxShadow: `0 10px 30px ${primaryColor.glow}15`,
                       }}>
                    <h3 className="text-2xl font-black mb-6 flex items-center gap-3" style={{ color: primaryColor.textOnLight }}>
                      <CricketBatIcon className="w-8 h-8" color={primaryColor.solid} />
                      Team News
                    </h3>
                    <TeamNewsFeed team={teamData} />
                  </div>
                )}

                {/* Social Media Links */}
                {teamData && (
                  <div className="rounded-3xl backdrop-blur-xl p-8 border shadow-xl"
                       style={{
                         background: `linear-gradient(135deg, ${primaryColor.light}, ${secondaryColor.light})`,
                         borderColor: primaryColor.medium,
                         boxShadow: `0 10px 30px ${primaryColor.glow}15`,
                       }}>
                    <SocialMediaLinks team={teamData} primaryColor={primaryColor.solid} />
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        </main>

        <Footer />

      <PlayerProfileModal
        player={selectedPlayer}
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedPlayer(null);
        }}
        league={teamLeague}
        teamName={teamData.name}
        teamShortName={teamData.shortName}
        primaryColor={primaryColor.solid}
        secondaryColor={secondaryColor.solid}
      />

      {showPlayerComparison && teamData && teamData.players && (
        <PlayerComparisonTool
          players={teamData.players}
          primaryColor={primaryColor.solid}
          onClose={() => setShowPlayerComparison(false)}
        />
      )}

      <TeamScorecardModal
        isOpen={showScorecardModal}
        loading={loadingScorecard}
        scorecard={scorecard}
        onClose={() => {
          setShowScorecardModal(false);
          setScorecard(null);
        }}
      />
      </div>
    </MotionConfig>
  );
}

// Key Players Section (admin-managed)
function KeyPlayersSection({ teamData, keyPlayers, primaryColor, secondaryColor }: KeyPlayersSectionProps) {
  if (!teamData || !teamData.players || !keyPlayers) {
    return null;
  }

  const findPlayerById = (id?: string) => {
    if (!id) return null;
    return (teamData.players as Player[]).find((p) => p.id === id) || null;
  };

  const getPlayersByIds = (ids?: string[]) => {
    if (!ids || !ids.length) return [];
    return ids
      .map((id) => findPlayerById(id))
      .filter((p): p is Player => Boolean(p));
  };

  const roles: { label: string; players: Player[] }[] = [
    { label: 'Power hitter', players: getPlayersByIds(keyPlayers.powerHitterIds) },
    { label: 'Anchor', players: getPlayersByIds(keyPlayers.anchorIds) },
    { label: 'Finisher', players: getPlayersByIds(keyPlayers.finisherIds) },
    { label: 'Strike bowler', players: getPlayersByIds(keyPlayers.strikeBowlerIds) },
    { label: 'Death specialist', players: getPlayersByIds(keyPlayers.deathSpecialistIds) },
    { label: 'X-factor all-rounder', players: getPlayersByIds(keyPlayers.allRoundXFactorIds) },
  ];

  const activeRoles = roles.filter((r) => r.players.length > 0);
  if (activeRoles.length === 0) {
    return null;
  }

  return (
    <div
      className="rounded-3xl backdrop-blur-xl p-8 border shadow-xl animate-fade-in"
      style={{
        background: `linear-gradient(135deg, ${primaryColor.light}, ${secondaryColor.light})`,
        borderColor: primaryColor.medium,
        boxShadow: `0 10px 30px ${primaryColor.glow}15`,
      }}
    >
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <StarIcon className="w-7 h-7" color={primaryColor.solid} filled />
          <h3 className="text-2xl font-black" style={{ color: primaryColor.textOnLight }}>
            Key Players
          </h3>
        </div>
        <p className="text-xs uppercase tracking-wide text-gray-200/80">
          Selected by admin
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {activeRoles.map(({ label, players }) => (
          <div
            key={label}
            className="group rounded-2xl bg-black/10 border border-white/10 p-4 hover:bg-black/20 transition-all duration-300 flex flex-col justify-between"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-gray-200/90">
                {label}
              </span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-ipl-gold/15 text-ipl-gold border border-ipl-gold/40">
                Admin pick
              </span>
            </div>

            <div className="space-y-3">
              {players.map((player) => (
                <div key={player.id} className="border-t border-white/5 pt-2 first:border-t-0 first:pt-0">
                  <p className="text-sm font-semibold text-white mb-1 truncate">{player.name}</p>
                  <p className="text-xs text-gray-300 mb-2">{player.role}</p>
                  <div className="flex items-center justify-between text-[11px] text-gray-300">
                    <span>Runs: <span className="font-semibold text-white">{player.stats.runs}</span></span>
                    <span>Wkts: <span className="font-semibold text-white">{player.stats.wickets}</span></span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// Stats Tab
function StatsTab({
  teamData,
  primaryColor,
  secondaryColor,
  batsmen,
  bowlers,
  allRounders,
  wicketkeepers,
  playerStats = [],
  seasonTeamStats = null,
  statsScope = 'season',
  onStatsScopeChange,
}: StatsTabProps) {
  const [tableView, setTableView] = useState<'all' | 'batting' | 'bowling'>('all');
  const [sortKey, setSortKey] = useState<'playerName' | 'matches' | 'runs' | 'average' | 'strikeRate' | 'highestScore' | 'wickets' | 'economy' | 'bowlingStrikeRate'>('runs');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  if (!teamData) return null;
  const squad: Player[] = (teamData.players || []) as Player[];

  const seasonPlayerRows = buildSeasonPlayerRows(squad, playerStats);
  const overallPlayerRows = buildOverallPlayerRows(squad);

  const aggregateRows = (rows: TeamPlayerStatRow[]) =>
    rows.reduce(
      (acc, row) => {
        acc.matches += row.matches;
        acc.runs += row.runs;
        acc.wickets += row.wickets;
        acc.fours += row.fours;
        acc.sixes += row.sixes;
        acc.fifties += row.fifties;
        acc.hundreds += row.hundreds;
        return acc;
      },
      { matches: 0, runs: 0, wickets: 0, fours: 0, sixes: 0, fifties: 0, hundreds: 0 }
    );

  const overallTotals = aggregateRows(overallPlayerRows);
  const totalFiftyPlus = overallTotals.fifties + overallTotals.hundreds;

  const getLeader = (rows: TeamPlayerStatRow[], field: 'runs' | 'wickets') => {
    const sorted = [...rows].sort((a, b) => b[field] - a[field]);
    const leader = sorted[0];
    return leader && leader[field] > 0 ? leader : null;
  };

  const seasonTopRunScorer = getLeader(seasonPlayerRows, 'runs');
  const seasonTopWicketTaker = getLeader(seasonPlayerRows, 'wickets');
  const overallTopRunScorer = getLeader(overallPlayerRows, 'runs');
  const overallTopWicketTaker = getLeader(overallPlayerRows, 'wickets');

  const rawPlayerRows = statsScope === 'season' ? seasonPlayerRows : overallPlayerRows;
  const handleSortCol = (key: typeof sortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'playerName' || key === 'economy' || key === 'bowlingStrikeRate' ? 'asc' : 'desc');
    }
  };

  const displayedPlayerRows = [...rawPlayerRows].sort((a, b) => {
    if (sortKey === 'playerName') {
      return sortDir === 'asc'
        ? a.playerName.localeCompare(b.playerName)
        : b.playerName.localeCompare(a.playerName);
    }
    const aNum = Number(a[sortKey] || 0);
    const bNum = Number(b[sortKey] || 0);
    // Keep zero economy / bowling SR at bottom when sorting ascending
    if ((sortKey === 'economy' || sortKey === 'bowlingStrikeRate') && sortDir === 'asc') {
      if (aNum === 0 && bNum !== 0) return 1;
      if (bNum === 0 && aNum !== 0) return -1;
    }
    return sortDir === 'asc' ? aNum - bNum : bNum - aNum;
  });

  const seasonSummary = {
    matches: toStatNumber(seasonTeamStats?.matches ?? seasonTeamStats?.matchesPlayed),
    wins: toStatNumber(seasonTeamStats?.wins),
    losses: toStatNumber(seasonTeamStats?.losses),
    noResult: toStatNumber(seasonTeamStats?.noResult ?? seasonTeamStats?.noResults),
    points: toStatNumber(seasonTeamStats?.points),
    netRunRate: toStatNumber(seasonTeamStats?.netRunRate),
    runsScored: toStatNumber(seasonTeamStats?.runsScored),
    runsConceded: toStatNumber(seasonTeamStats?.runsConceded),
    wicketsTaken: toStatNumber(seasonTeamStats?.wicketsTaken),
    wicketsLost: toStatNumber(seasonTeamStats?.wicketsLost),
    oversPlayed: toStatNumber(seasonTeamStats?.oversPlayed ?? seasonTeamStats?.oversFaced),
    oversBowled: toStatNumber(seasonTeamStats?.oversBowled),
  };

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div
          className="rounded-3xl backdrop-blur-xl p-8 border shadow-xl animate-fade-in"
          style={{
            background: `linear-gradient(135deg, ${primaryColor.light}, ${secondaryColor.light})`,
            borderColor: primaryColor.medium,
            boxShadow: `0 10px 30px ${primaryColor.glow}15`,
          }}
        >
          <div className="flex items-center gap-3 mb-6">
            <CricketBatIcon className="w-8 h-8" color={primaryColor.solid} />
            <h3 className="text-2xl font-black" style={{ color: primaryColor.textOnLight }}>
              Squad Composition
            </h3>
          </div>
          <div className="space-y-4">
            {[
              { label: 'Batsmen', value: batsmen.length, Icon: BatsmanIcon },
              { label: 'Bowlers', value: bowlers.length, Icon: BowlerIcon },
              { label: 'All-rounders', value: allRounders.length, Icon: AllRounderIcon },
              { label: 'Wicket-keepers', value: wicketkeepers.length, Icon: WicketKeeperIcon },
            ].map((item, i) => (
              <div
                key={i}
                className="flex justify-between items-center p-4 rounded-xl bg-white/5 hover:bg-white/10 transition-all"
              >
                <span
                  className="font-semibold flex items-center gap-3"
                  style={{ color: primaryColor.textOnLight }}
                >
                  <item.Icon className="w-5 h-5" color={primaryColor.solid} />
                  {item.label}
                </span>
                <span className="text-4xl font-black" style={{ color: primaryColor.text }}>
                  {item.value}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div
          className="rounded-3xl backdrop-blur-xl p-8 border shadow-xl animate-fade-in"
          style={{
            background: `linear-gradient(135deg, ${primaryColor.light}, ${secondaryColor.light})`,
            borderColor: primaryColor.medium,
            animationDelay: '100ms',
            boxShadow: `0 10px 30px ${primaryColor.glow}15`,
          }}
        >
          <div className="flex items-center gap-3 mb-6">
            <GlobeIcon className="w-8 h-8" color={primaryColor.solid} />
            <h3 className="text-2xl font-black" style={{ color: primaryColor.textOnLight }}>
              Player Origin
            </h3>
          </div>
          <div className="space-y-4">
            {[
              {
                label: 'Indian Players',
                value: squad.filter(isDomesticIndianPlayer).length,
              },
              {
                label: 'Foreign Players',
                value: squad.filter((p) => !isDomesticIndianPlayer(p)).length,
              },
            ].map((item, i) => (
              <div
                key={i}
                className="flex justify-between items-center p-4 rounded-xl bg-white/5 hover:bg-white/10 transition-all"
              >
                <span className="font-semibold" style={{ color: primaryColor.textOnLight }}>
                  {item.label}
                </span>
                <span className="text-4xl font-black" style={{ color: primaryColor.text }}>
                  {item.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
        <div
          className="rounded-3xl backdrop-blur-xl p-8 border shadow-xl animate-fade-in"
          style={{
            background: `linear-gradient(135deg, ${primaryColor.light}, ${secondaryColor.light})`,
            borderColor: primaryColor.medium,
            boxShadow: `0 10px 30px ${primaryColor.glow}20`,
          }}
        >
          <div className="flex items-center justify-between gap-4 mb-6">
            <div>
              <h3 className="text-2xl font-black" style={{ color: primaryColor.textOnLight }}>
                Season {SEASON_YEAR} Team Stats
              </h3>
              <p className="text-xs uppercase tracking-wide text-gray-100/75 mt-1">
                Published scorecards only
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
            {[
              { label: 'Matches', value: seasonSummary.matches },
              { label: 'Wins', value: seasonSummary.wins },
              { label: 'Losses', value: seasonSummary.losses },
              { label: 'No Result', value: seasonSummary.noResult },
              { label: 'Points', value: seasonSummary.points },
              { label: 'Net Run Rate', value: seasonSummary.netRunRate ? `${seasonSummary.netRunRate > 0 ? '+' : ''}${seasonSummary.netRunRate.toFixed(2)}` : '0.00' },
              { label: 'Runs Scored', value: seasonSummary.runsScored },
              { label: 'Runs Conceded', value: seasonSummary.runsConceded },
              { label: 'Wkts Taken', value: seasonSummary.wicketsTaken },
              { label: 'Wkts Lost', value: seasonSummary.wicketsLost },
              { label: 'Overs Faced', value: seasonSummary.oversPlayed.toFixed(1) },
              { label: 'Overs Bowled', value: seasonSummary.oversBowled.toFixed(1) },
            ].map((item) => (
              <div key={item.label} className="p-4 rounded-xl bg-black/20 border border-white/10">
                <p className="text-xs uppercase text-gray-300 mb-1">{item.label}</p>
                <p className="text-2xl font-black text-white">{item.value}</p>
              </div>
            ))}
          </div>

          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            {seasonTopRunScorer && (
              <div className="p-4 rounded-xl bg-black/25 border border-white/10 flex flex-col gap-1">
                <p className="text-xs uppercase text-gray-300">Season top run-scorer</p>
                <p className="text-base font-semibold text-white">{seasonTopRunScorer.playerName}</p>
                <p className="text-xs text-gray-300">
                  Runs: <span className="font-semibold text-white">{seasonTopRunScorer.runs}</span> ·
                  Matches: <span className="font-semibold text-white">{seasonTopRunScorer.matches}</span>
                </p>
              </div>
            )}
            {seasonTopWicketTaker && (
              <div className="p-4 rounded-xl bg-black/25 border border-white/10 flex flex-col gap-1">
                <p className="text-xs uppercase text-gray-300">Season top wicket-taker</p>
                <p className="text-base font-semibold text-white">{seasonTopWicketTaker.playerName}</p>
                <p className="text-xs text-gray-300">
                  Wickets: <span className="font-semibold text-white">{seasonTopWicketTaker.wickets}</span> ·
                  Economy: <span className="font-semibold text-white">{seasonTopWicketTaker.economy.toFixed(2)}</span>
                </p>
              </div>
            )}
          </div>
        </div>

        <div
          className="rounded-3xl backdrop-blur-xl p-8 border shadow-xl animate-fade-in"
          style={{
            background: `linear-gradient(135deg, ${primaryColor.light}, ${secondaryColor.light})`,
            borderColor: primaryColor.medium,
            boxShadow: `0 10px 30px ${primaryColor.glow}20`,
          }}
        >
          <div className="flex items-center justify-between gap-4 mb-6">
            <div>
              <h3 className="text-2xl font-black" style={{ color: primaryColor.textOnLight }}>
                Overall Squad Career Stats
              </h3>
              <p className="text-xs uppercase tracking-wide text-gray-100/75 mt-1">
                Aggregated from stored player career records
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
            {[
              { label: 'Player Matches', value: overallTotals.matches },
              { label: 'Career Runs', value: overallTotals.runs },
              { label: 'Career Wickets', value: overallTotals.wickets },
              { label: '50+ Scores', value: totalFiftyPlus },
              { label: 'Hundreds', value: overallTotals.hundreds },
              { label: 'Fours', value: overallTotals.fours },
              { label: 'Sixes', value: overallTotals.sixes },
              { label: 'Squad Size', value: squad.length },
            ].map((item) => (
              <div key={item.label} className="p-4 rounded-xl bg-black/20 border border-white/10">
                <p className="text-xs uppercase text-gray-300 mb-1">{item.label}</p>
                <p className="text-2xl font-black text-white">{item.value}</p>
              </div>
            ))}
          </div>

          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            {overallTopRunScorer && (
              <div className="p-4 rounded-xl bg-black/25 border border-white/10 flex flex-col gap-1">
                <p className="text-xs uppercase text-gray-300">Career top run-scorer in squad</p>
                <p className="text-base font-semibold text-white">{overallTopRunScorer.playerName}</p>
                <p className="text-xs text-gray-300">
                  Runs: <span className="font-semibold text-white">{overallTopRunScorer.runs}</span> ·
                  Matches: <span className="font-semibold text-white">{overallTopRunScorer.matches}</span>
                </p>
              </div>
            )}
            {overallTopWicketTaker && (
              <div className="p-4 rounded-xl bg-black/25 border border-white/10 flex flex-col gap-1">
                <p className="text-xs uppercase text-gray-300">Career top wicket-taker in squad</p>
                <p className="text-base font-semibold text-white">{overallTopWicketTaker.playerName}</p>
                <p className="text-xs text-gray-300">
                  Wickets: <span className="font-semibold text-white">{overallTopWicketTaker.wickets}</span> ·
                  Matches: <span className="font-semibold text-white">{overallTopWicketTaker.matches}</span>
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      <div
        className="rounded-3xl backdrop-blur-xl p-8 border shadow-xl animate-fade-in"
        style={{
          background: `linear-gradient(135deg, ${primaryColor.light}, ${secondaryColor.light})`,
          borderColor: primaryColor.medium,
          boxShadow: `0 10px 30px ${primaryColor.glow}20`,
        }}
      >
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between mb-6">
          <div>
            <h3 className="text-2xl font-black" style={{ color: primaryColor.textOnLight }}>
              Individual Player Stats
            </h3>
            <p className="text-sm text-gray-100/75 mt-1">
              Switch between {SEASON_YEAR} scorecard stats and stored overall career stats for the table and leaderboards.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex rounded-full border border-white/15 bg-black/25 p-1">
              {[
                { key: 'all', label: 'All Stats' },
                { key: 'batting', label: 'Batting' },
                { key: 'bowling', label: 'Bowling' },
              ].map((v) => (
                <button
                  key={v.key}
                  type="button"
                  onClick={() => {
                    const nextView = v.key as 'all' | 'batting' | 'bowling';
                    setTableView(nextView);
                    if (nextView === 'bowling') {
                      setSortKey('wickets');
                      setSortDir('desc');
                    } else if (nextView === 'batting') {
                      setSortKey('runs');
                      setSortDir('desc');
                    }
                  }}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-all ${
                    tableView === v.key ? 'bg-white/20 text-white' : 'text-gray-300 hover:text-white'
                  }`}
                >
                  {v.label}
                </button>
              ))}
            </div>

            <div className="inline-flex rounded-full border border-white/15 bg-black/20 p-1">
              {[
                { key: 'season', label: `Season ${SEASON_YEAR}` },
                { key: 'overall', label: 'Overall' },
              ].map((option) => {
                const active = statsScope === option.key;
                return (
                  <button
                    key={option.key}
                    onClick={() => onStatsScopeChange?.(option.key as PlayerStatsScope)}
                    className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${
                      active ? 'text-white shadow-lg' : 'text-gray-300 hover:text-white'
                    }`}
                    style={{
                      background: active ? `linear-gradient(135deg, ${primaryColor.solid}, ${secondaryColor.solid})` : 'transparent',
                    }}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-sm text-left">
            <thead>
              <tr className="border-b border-white/10 text-gray-300 uppercase tracking-[0.15em] text-[11px]">
                <th onClick={() => handleSortCol('playerName')} className="py-3 pr-4 cursor-pointer hover:text-white">
                  <span className="inline-flex items-center gap-1">
                    Player {sortKey === 'playerName' ? (sortDir === 'asc' ? '▲' : '▼') : <ArrowUpDown className="w-3 h-3 opacity-40" />}
                  </span>
                </th>
                <th className="py-3 pr-4">Role</th>
                <th onClick={() => handleSortCol('matches')} className="py-3 pr-4 text-right cursor-pointer hover:text-white">
                  Mat {sortKey === 'matches' && (sortDir === 'asc' ? '▲' : '▼')}
                </th>
                {tableView !== 'bowling' && (
                  <>
                    <th onClick={() => handleSortCol('runs')} className="py-3 pr-4 text-right cursor-pointer hover:text-white">
                      Runs {sortKey === 'runs' && (sortDir === 'asc' ? '▲' : '▼')}
                    </th>
                    <th onClick={() => handleSortCol('average')} className="py-3 pr-4 text-right cursor-pointer hover:text-white">
                      Avg {sortKey === 'average' && (sortDir === 'asc' ? '▲' : '▼')}
                    </th>
                    <th onClick={() => handleSortCol('strikeRate')} className="py-3 pr-4 text-right cursor-pointer hover:text-white">
                      SR {sortKey === 'strikeRate' && (sortDir === 'asc' ? '▲' : '▼')}
                    </th>
                    <th onClick={() => handleSortCol('highestScore')} className="py-3 pr-4 text-right cursor-pointer hover:text-white">
                      HS {sortKey === 'highestScore' && (sortDir === 'asc' ? '▲' : '▼')}
                    </th>
                    <th className="py-3 pr-4 text-right">4s/6s</th>
                    <th className="py-3 pr-4 text-right">50/100</th>
                  </>
                )}
                {tableView !== 'batting' && (
                  <>
                    <th onClick={() => handleSortCol('wickets')} className="py-3 pr-4 text-right cursor-pointer hover:text-white">
                      Wkts {sortKey === 'wickets' && (sortDir === 'asc' ? '▲' : '▼')}
                    </th>
                    <th onClick={() => handleSortCol('economy')} className="py-3 pr-4 text-right cursor-pointer hover:text-white">
                      Econ {sortKey === 'economy' && (sortDir === 'asc' ? '▲' : '▼')}
                    </th>
                    <th onClick={() => handleSortCol('bowlingStrikeRate')} className="py-3 pr-4 text-right cursor-pointer hover:text-white">
                      Bowl SR {sortKey === 'bowlingStrikeRate' && (sortDir === 'asc' ? '▲' : '▼')}
                    </th>
                    <th className="py-3 text-right">Best</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody>
              {displayedPlayerRows.map((row) => (
                <tr key={`${statsScope}-${row.playerId}`} className="border-b border-white/5 hover:bg-white/[0.03] transition-colors">
                  <td className="py-3 pr-4">
                    <div className="font-semibold text-white">{row.playerName}</div>
                  </td>
                  <td className="py-3 pr-4 text-gray-300">{row.role}</td>
                  <td className="py-3 pr-4 text-right text-white">{row.matches}</td>
                  {tableView !== 'bowling' && (
                    <>
                      <td className="py-3 pr-4 text-right font-semibold text-white">{row.runs}</td>
                      <td className="py-3 pr-4 text-right text-white">{row.average.toFixed(2)}</td>
                      <td className="py-3 pr-4 text-right text-white">{row.strikeRate.toFixed(2)}</td>
                      <td className="py-3 pr-4 text-right text-white">{row.highestScore}</td>
                      <td className="py-3 pr-4 text-right text-white">
                        {row.fours}/{row.sixes}
                      </td>
                      <td className="py-3 pr-4 text-right text-white">
                        {row.fifties}/{row.hundreds}
                      </td>
                    </>
                  )}
                  {tableView !== 'batting' && (
                    <>
                      <td className="py-3 pr-4 text-right font-semibold text-white">{row.wickets}</td>
                      <td className="py-3 pr-4 text-right text-white">{row.economy.toFixed(2)}</td>
                      <td className="py-3 pr-4 text-right text-white">{row.bowlingStrikeRate.toFixed(2)}</td>
                      <td className="py-3 text-right text-white">{row.bestBowling}</td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// About Tab
function AboutTab({ teamData, primaryColor, secondaryColor, coachingStaff }: AboutTabProps) {
  if (!teamData) return null;
  const trophies = Array.isArray(teamData.trophies) ? teamData.trophies : [];
  const trophyCount = trophies.length;
  const homeGrounds = Array.isArray(teamData.homeGrounds) ? teamData.homeGrounds : [];
  const hasCoachingStaff = coachingStaff && (
    coachingStaff.headCoach ||
    coachingStaff.mentor ||
    coachingStaff.battingCoach ||
    coachingStaff.bowlingCoach ||
    coachingStaff.fieldingCoach ||
    coachingStaff.physiotherapist ||
    coachingStaff.teamManager
  );

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="rounded-3xl backdrop-blur-xl p-12 border shadow-xl animate-fade-in"
           style={{
             background: `linear-gradient(135deg, ${primaryColor.light}, ${secondaryColor.light})`,
             borderColor: primaryColor.medium,
             boxShadow: `0 10px 30px ${primaryColor.glow}15`
           }}>
        <div className="flex items-center gap-3 mb-8">
          <TrophyIcon className="w-10 h-10" color={primaryColor.solid} />
          <h3 className="text-4xl font-black" style={{ color: primaryColor.textOnLight }}>About {teamData.name}</h3>
        </div>
        
        <div className="mb-8">
          {/* Smart description component: handles wrapping, read more, and AI suggestions */}
          <SmartDescription text={teamData.description} teamName={teamData.name} primaryColor={primaryColor} />
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
          <div>
            <h4 className="text-2xl font-black mb-6" style={{ color: primaryColor.textOnLight }}>Team Colors</h4>
            <div className="flex gap-6">
              {[
                { label: 'Primary', color: primaryColor.solid },
                { label: 'Secondary', color: secondaryColor.solid }
              ].map((item, i) => (
                <div key={i}>
                  <div className="relative group">
                    <div className="absolute inset-0 rounded-2xl blur-lg opacity-50 group-hover:opacity-75 transition-opacity"
                         style={{ backgroundColor: item.color }} />
                    <div className="relative w-24 h-24 rounded-2xl shadow-2xl border-2 border-white/20 group-hover:scale-110 transition-transform duration-300" 
                         style={{ backgroundColor: item.color }} />
                  </div>
                  <p className="text-sm mt-3 font-semibold uppercase tracking-wider" style={{ color: primaryColor.textOnLight }}>{item.label}</p>
                </div>
              ))}
            </div>
          </div>
          
          <div>
            <h4 className="text-2xl font-black mb-6" style={{ color: primaryColor.textOnLight }}>Quick Facts</h4>
            <ul className="space-y-3 text-lg" style={{ color: primaryColor.textOnLight }}>
              <li className="flex items-center gap-3">
                <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: primaryColor.solid }} />
                Short Name: <span className="font-bold">{teamData.shortName}</span>
              </li>
              <li className="flex items-center gap-3">
                <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: primaryColor.solid }} />
                Squad Size: <span className="font-bold">{teamData.players?.length || 0} Players</span>
              </li>
              <li className="flex items-center gap-3">
                <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: primaryColor.solid }} />
                Foreign Players: <span className="font-bold">{teamData.players?.filter((p: Player) => !isDomesticIndianPlayer(p)).length || 0}</span>
              </li>
              <li className="flex items-center gap-3">
                <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: primaryColor.solid }} />
                Home Ground: <span className="font-bold">{homeGrounds.length > 0 ? homeGrounds.join(', ') : 'TBA'}</span>
              </li>
              <li className="flex items-center gap-3">
                <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: primaryColor.solid }} />
                Trophies: <span className="font-bold">{trophyCount}</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Coaching Staff Information (only show filled roles) */}
      {hasCoachingStaff && (
        <div className="rounded-3xl backdrop-blur-xl p-8 border shadow-xl animate-fade-in"
             style={{
               background: `linear-gradient(135deg, ${primaryColor.light}, ${secondaryColor.light})`,
               borderColor: primaryColor.medium,
               boxShadow: `0 10px 30px ${primaryColor.glow}15`
             }}>
          <div className="flex items-center gap-3 mb-6">
           <CustomEmoji type="target" size={32} />
           <h4 className="text-2xl font-black" style={{ color: primaryColor.textOnLight }}>Coaching Staff</h4>
          </div>
          <dl className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm" style={{ color: primaryColor.textOnLight }}>
            {coachingStaff.headCoach && (
              <div>
                <dt className="font-semibold text-xs uppercase tracking-wide opacity-80">Head Coach</dt>
                <dd className="text-base">{coachingStaff.headCoach}</dd>
              </div>
            )}
            {coachingStaff.mentor && (
              <div>
                <dt className="font-semibold text-xs uppercase tracking-wide opacity-80">Mentor</dt>
                <dd className="text-base">{coachingStaff.mentor}</dd>
              </div>
            )}
            {coachingStaff.battingCoach && (
              <div>
                <dt className="font-semibold text-xs uppercase tracking-wide opacity-80">Batting Coach</dt>
                <dd className="text-base">{coachingStaff.battingCoach}</dd>
              </div>
            )}
            {coachingStaff.bowlingCoach && (
              <div>
                <dt className="font-semibold text-xs uppercase tracking-wide opacity-80">Bowling Coach</dt>
                <dd className="text-base">{coachingStaff.bowlingCoach}</dd>
              </div>
            )}
            {coachingStaff.fieldingCoach && (
              <div>
                <dt className="font-semibold text-xs uppercase tracking-wide opacity-80">Fielding Coach</dt>
                <dd className="text-base">{coachingStaff.fieldingCoach}</dd>
              </div>
            )}
            {coachingStaff.physiotherapist && (
              <div>
                <dt className="font-semibold text-xs uppercase tracking-wide opacity-80">Physiotherapist</dt>
                <dd className="text-base">{coachingStaff.physiotherapist}</dd>
              </div>
            )}
            {coachingStaff.teamManager && (
              <div>
                <dt className="font-semibold text-xs uppercase tracking-wide opacity-80">Team Manager</dt>
                <dd className="text-base">{coachingStaff.teamManager}</dd>
              </div>
            )}
          </dl>
        </div>
      )}

      {/* Trophy Information */}
      {teamData.trophies && teamData.trophies.length > 0 && (
        <div className="rounded-3xl backdrop-blur-xl p-8 border shadow-xl animate-fade-in"
             style={{
               background: `linear-gradient(135deg, ${primaryColor.light}, ${secondaryColor.light})`,
               borderColor: primaryColor.medium,
               boxShadow: `0 10px 30px ${primaryColor.glow}15`
             }}>
          <div className="flex items-center gap-3 mb-8">
           <CustomEmoji type="trophy" size={40} />
           <h4 className="text-2xl font-black" style={{ color: primaryColor.textOnLight }}>Trophy Cabinet</h4>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {teamData.trophies.map((trophy, idx: number) => (
              <div key={idx} className="group p-6 rounded-2xl bg-white/5 hover:bg-white/10 transition-all border border-white/5 hover:border-white/20">
                <div className="flex items-center gap-4">
                  <CustomEmoji type="medal-gold" size={48} />
                  <div className="flex-1">
                    <p className="text-3xl font-black" style={{ color: primaryColor.text }}>{trophy.year}</p>
                    <p className="text-sm font-semibold mt-1" style={{ color: primaryColor.textOnLight }}>{trophy.name}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Home Stadiums are shown via the Interactive Stadium Tour above. */}
    </div>
  );
}
