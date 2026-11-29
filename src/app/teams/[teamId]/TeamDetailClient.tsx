'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence, MotionConfig, useReducedMotion } from 'framer-motion';
import SmartDescription from '@/components/teams/SmartDescription';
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
import AnimatedSection from '@/components/ui/AnimatedSection';
import CustomEmoji from '@/components/emoji/CustomEmoji';
import UpcomingFixturesWidget from '@/components/teams/UpcomingFixturesWidget';
import TeamNewsFeed from '@/components/teams/TeamNewsFeed';
import SocialMediaLinks from '@/components/teams/SocialMediaLinks';
import TeamHistoryTimeline from '@/components/teams/TeamHistoryTimeline';
import RecentResultsTimeline from '@/components/teams/RecentResultsTimeline';
import TrophyShowcaseGallery from '@/components/teams/TrophyShowcaseGallery';
import { Calendar, Filter } from 'lucide-react';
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
import { AchievementEntry, Team, Player, CoachingStaff, KeyPlayers, Match, Trophy } from '@/types';
import {
  PlayerCardProps,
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
import FlagImage from '@/components/ui/FlagImage';
import { usePlayerUpdates } from '@/hooks/usePlayerUpdates';
import ParticleBackground from '@/components/ui/ParticleBackground';
import FormGuide from '@/components/teams/FormGuide';
import QuickActionsBar from '@/components/teams/QuickActionsBar';
import TrophyCounter from '@/components/teams/TrophyCounter';
import QualifiedBadge from '@/components/ui/QualifiedBadge';
import { getMatchResult } from '@/lib/matchUtils';
import { getMatchAdvisory } from '@/lib/matchAdvisory';
import { isIplReigningChampionTeam } from '@/lib/reigningChampion';
import { resolveIpl2027Team, computeFranchiseRosterHealth } from '@/lib/admin/ipl2027Teams';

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

const PitchFormationView = dynamic(() => import('@/components/admin/players/PitchFormationView'), {
  ssr: false,
  loading: () => <div className="py-16 text-center text-sm text-white/60">Loading tactics pitch…</div>,
}) as any;

const TeamFormationVisualizer = dynamic(() => import('@/components/teams/TeamFormationVisualizer'), {
  ssr: false,
  loading: () => <div className="py-16 text-center text-sm text-white/60">Loading formation…</div>,
}) as any;

const TeamPlayersTab = dynamic(() => import('@/components/teams/TeamPlayersTab'), {
  ssr: false,
  loading: () => <div className="py-16 text-center text-sm text-white/60">Loading players…</div>,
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

// Animated Counter Component
function AnimatedCounter({ value, duration = 2 }: { value: number; duration?: number }) {
  const [count, setCount] = useState(0);
  const [isVisible, setIsVisible] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !isVisible) {
          setIsVisible(true);
        }
      },
      { threshold: 0.5 }
    );

    if (ref.current) {
      observer.observe(ref.current);
    }

    return () => observer.disconnect();
  }, [isVisible]);

  useEffect(() => {
    if (!isVisible) return;

    const startTime = Date.now();
    const startValue = 0;
    const endValue = value;

    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / (duration * 1000), 1);
      
      // Easing function for smooth animation
      const easeOutQuart = 1 - Math.pow(1 - progress, 4);
      const currentValue = Math.floor(startValue + (endValue - startValue) * easeOutQuart);
      
      setCount(currentValue);

      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        setCount(endValue);
      }
    };

    requestAnimationFrame(animate);
  }, [isVisible, value, duration]);

  return <span ref={ref}>{count}</span>;
}

export default function TeamDetailClient({ teamId, league }: TeamDetailClientProps) {
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const [selectedPlayer, setSelectedPlayer] = useState<Player | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [teamData, setTeamData] = useState<Team | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'matches' | 'squad' | 'tactics' | 'players' | 'stats' | 'about'>('overview');
  const [nationalityFilter, setNationalityFilter] = useState<'all' | 'indian' | 'overseas'>('all');
  const [battingStyleFilter, setBattingStyleFilter] = useState<'any' | 'right' | 'left'>('any');
  const [pendingScrollTarget, setPendingScrollTarget] = useState<null | {
    tab: 'overview' | 'matches' | 'squad' | 'tactics' | 'players' | 'stats' | 'about';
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
  const [showPlayerCards, setShowPlayerCards] = useState(false);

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
    
    // Debug logging for first few players
    if (player.name === 'Gautami Naik' || player.name === 'Smriti Mandhana') {
      console.log('Debug - Player:', player.name, 'ID:', player.id);
      console.log('Debug - Available stats:', playerStats.slice(0, 3).map(s => ({ id: s.playerId, name: s.playerName })));
      console.log('Debug - Found stat:', playerStat ? 'YES' : 'NO');
    }
    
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
    
    // Fallback to original stats if no real stats found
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
        // Find published scorecard only (draft = false)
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
        console.log('TeamDetailClient: Starting fetch for teamId:', teamId, 'league:', league);
        
        // Handle different route formats: shortName (RCB, MI), numeric (1, 2), or team prefix (team1, team2)
        const numericId = teamId.replace('team', '');
        const shortNameUpper = teamId.toUpperCase();
        const shortNameLower = teamId.toLowerCase();
        
        // Fetch teams with league filter if provided (and ask API to resolve this teamId)
        const baseTeamsUrl = league
          ? `/api/teams?league=${league}&teamId=${encodeURIComponent(teamId)}`
          : `/api/teams?teamId=${encodeURIComponent(teamId)}`;
        const teamsUrl = `${baseTeamsUrl}${baseTeamsUrl.includes('?') ? '&' : '?'}_=${Date.now()}`;
        console.log('TeamDetailClient: Fetching from URL:', teamsUrl);
        
        const teamsResponse = await fetch(teamsUrl, { cache: 'no-store' });
        if (!teamsResponse.ok) {
          console.error('TeamDetailClient: Teams API response not OK:', teamsResponse.status, teamsResponse.statusText);
          setTeamData(null);
          return;
        }
        
        const allTeams = await teamsResponse.json();
        console.log('TeamDetailClient: Looking for teamId:', teamId, 'shortNameLower:', shortNameLower, 'shortNameUpper:', shortNameUpper, 'league:', league);
        console.log('TeamDetailClient: Available teams:', allTeams.map((t: any) => ({ id: t.id, name: t.name, shortName: t.shortName, league: t.league })));
        
        // First, filter teams by league if specified
        const filteredTeams = league ? allTeams.filter((t: Team) => t.league === league) : allTeams;
        console.log('TeamDetailClient: Filtered teams by league:', filteredTeams.length);
        
        // Try to find team by shortName first (RCB, MI, etc.), then by ID
        let team = filteredTeams.find((t: Team) => {
          if (!t.shortName) return false;
          const tShortNameLower = t.shortName.toLowerCase();
          
          // Exact match - this should work for RCB-W
          if (tShortNameLower === shortNameLower || t.shortName.toUpperCase() === shortNameUpper) {
            console.log('TeamDetailClient: Exact match found:', t.name, 'shortName:', t.shortName, 'league:', t.league);
            return true;
          }
          // Partial match for WPL teams (e.g., "rcb" matches "rcb-w")
          if (tShortNameLower.includes(shortNameLower) || shortNameLower.includes(tShortNameLower.replace('-w', ''))) {
            console.log('TeamDetailClient: Partial match found:', t.name, 'shortName:', t.shortName, 'league:', t.league);
            return true;
          }
          // Match without -W suffix (e.g., "rcb" matches "rcb-w")
          if (tShortNameLower.replace('-w', '') === shortNameLower || shortNameLower === tShortNameLower.replace('-w', '')) {
            console.log('TeamDetailClient: Suffix match found:', t.name, 'shortName:', t.shortName, 'league:', t.league);
            return true;
          }
          return false;
        });
        
        // Fallback to ID matching if shortName not found (for backward compatibility)
        if (!team) {
          console.log('TeamDetailClient: No shortName match, trying ID matching with numericId:', numericId, 'teamId:', teamId);
          team = filteredTeams.find((t: Team) => t.id === numericId || t.id === teamId);
          if (team) {
            console.log('TeamDetailClient: ID match found:', team.name, 'id:', team.id, 'league:', team.league);
          }
        }
        
        console.log('TeamDetailClient: Final team result:', team ? team.name : 'null');
        
        if (team) {
          // Fetch players using api helper for better error handling and ID normalization
          const teamLeague = league || (team.league as 'ipl' | 'wpl') || 'ipl';
          console.log('TeamDetailClient: Fetching players for league:', teamLeague, 'team ID:', team.id);
          
          const allPlayers = await api.getPlayers(undefined, teamLeague);
          console.log('TeamDetailClient: Fetched players:', allPlayers.length);
          
          if (allPlayers.length > 0) {
            const normalizeId = (id: any) => {
              if (!id) return '';
              const idStr = String(id);
              // Remove 'team' prefix if present
              return idStr.replace(/^team/i, '');
            };

            console.log('TeamDetailClient: Sample player teamIds:', allPlayers.slice(0, 5).map(p => ({ 
              name: p.name, 
              teamId: p.teamId, 
              normalizedTeamId: normalizeId(p.teamId)
            })));
            
            const normalizedTeamId = normalizeId(team.id);
            console.log('TeamDetailClient: Normalized team ID:', normalizedTeamId, 'from:', team.id);
            
            const teamIdVariations = [
              String(team.id),
              normalizedTeamId,
              `team${normalizedTeamId}`,
              String(team.id).replace(/^team/i, ''),
              String(team.id).toLowerCase(),
              String(team.id).toUpperCase()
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
              
              // Check if any variation matches
              const matches = teamIdVariations.some(tv => 
                playerTeamIdVariations.some(pv => pv === tv)
              );
              
              if (matches) {
                console.log('TeamDetailClient: Matched player:', p.name, 'playerTeamId:', p.teamId, 'normalized:', normalizedPlayerTeamId, 'to team:', team.id, 'normalized:', normalizedTeamId);
              }
              return matches;
            });
            
            console.log('TeamDetailClient: Matched players count:', teamPlayers.length);
            
            // Use matched players if found, otherwise fall back to team's original players array
            const finalPlayers = teamPlayers.length > 0 
              ? teamPlayers 
              : (team.players || []);
            
            console.log('TeamDetailClient: Final players count:', finalPlayers.length);
            
            const teamWithPlayers = {
              ...team,
              players: sortPlayersByRoleAndAge(finalPlayers)
            };
            setTeamData(teamWithPlayers);
            
          } else {
            console.log('TeamDetailClient: No players found, using empty array');
            const teamWithPlayers = {
              ...team,
              players: []
            };
            setTeamData(teamWithPlayers);
          }
          
          // Fetch coaching staff for this team
          try {
            const coachesResponse = await fetch(`/api/coaches?teamId=${team.id}`);
            if (coachesResponse.ok) {
              const coaches = await coachesResponse.json();
              if (coaches && (coaches.headCoach || coaches.mentor)) {
                setCoachingStaff(coaches);
              } else {
                setCoachingStaff(getDefaultCoachingStaff(team.id || team.shortName));
              }
            } else {
              setCoachingStaff(getDefaultCoachingStaff(team.id || team.shortName));
            }
          } catch (err) {
            console.error('Error fetching coaching staff:', err);
            setCoachingStaff(getDefaultCoachingStaff(team.id || team.shortName));
          }

          // Fetch key players for this team
          try {
            const keyPlayersResponse = await fetch(`/api/key-players?teamId=${team.id}`);
            if (keyPlayersResponse.ok) {
              const raw = await keyPlayersResponse.json();
              if (raw && raw.keyPlayers) {
                const normalized = {
                  captain: raw.keyPlayers.captain || '',
                  viceCaptain: raw.keyPlayers.viceCaptain || '',
                  wicketKeeper: raw.keyPlayers.wicketKeeper || '',
                  batters: raw.keyPlayers.batters || [],
                  allRounders: raw.keyPlayers.allRounders || [],
                  bowlers: raw.keyPlayers.bowlers || [],
                  allRoundXFactorIds: raw.keyPlayers.allRoundXFactorIds || [],
                };
                setKeyPlayers(normalized as any);
              } else {
                setKeyPlayers(null);
              }
            }
          } catch (err) {
            console.error('Error fetching key players:', err);
          }
        } else {
          console.log('TeamDetailClient: No team found, setting teamData to null');
          setTeamData(null);
        }
      } catch (error) {
        console.error('Error fetching team data:', error);
        setTeamData(null);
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

  // Fetch matches and compute season snapshot once team data is available
  useEffect(() => {
    if (!teamData) return;

    const loadMatches = async () => {
      try {
        // Fetch matches with league filter if provided
        const matchesUrl = league ? `/api/matches?league=${league}` : '/api/matches';
        const res = await fetch(matchesUrl);
        if (!res.ok) return;

        const matches = await res.json();
        const teamMatches = matches.filter((m: Match) => m.team1?.id === teamData.id || m.team2?.id === teamData.id);
        setAllMatches(teamMatches);

        const completed = teamMatches.filter((m: Match) => m.status === 'completed' && m.result);
        const upcoming = teamMatches.filter((m: Match) => m.status === 'upcoming');

        // Use getMatchResult function for consistency with FormGuide
        let wins = 0;
        let losses = 0;
        let noResult = 0;

        completed.forEach((m: Match) => {
          const result = getMatchResult(m, teamData.id);
          if (result === 'win') {
            wins += 1;
          } else if (result === 'loss') {
            losses += 1;
          } else {
            noResult += 1;
          }
        });

        const matchesPlayed = completed.length;
        const winPercentage = matchesPlayed > 0 ? Math.round((wins / matchesPlayed) * 100) : 0;

        setSeasonStats({ matchesPlayed, wins, losses, noResult, winPercentage });

        // Last completed match (by date)
        if (completed.length > 0) {
          const sortedCompleted = [...completed].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
          setLastMatch(sortedCompleted[0]);
        }

        // Next upcoming match (by date)
        if (upcoming.length > 0) {
          const sortedUpcoming = [...upcoming].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
          setNextMatch(sortedUpcoming[0]);
        }
      } catch (err) {
        console.error('Error loading matches for team snapshot:', err);
      }
    };

    loadMatches();
    fetchPlayerStats();
  }, [teamData, league]);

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
  const numericId = teamId.replace('team', '');
  const teamLogoPath = getAnimatedLogoPath(teamData.id, teamData.shortName, teamData.league);
  const fallbackLogoPath = getLogoPath(teamData.id);
  const trophies = Array.isArray(teamData.trophies) ? teamData.trophies : [];
  const trophyCount = trophies.length;
  const trophyYears = trophies.map(trophy => trophy.year).filter(Boolean).sort((a, b) => a - b);
  const rosterHealth = computeFranchiseRosterHealth(teamData.id || teamData.shortName, teamData.players || []);

  // Apply squad filters
  const filteredPlayers = (teamData.players || []).filter((p) => {
    let nationalityOk = true;
    if (nationalityFilter === 'indian') {
      nationalityOk = p.nationality === 'India';
    } else if (nationalityFilter === 'overseas') {
      nationalityOk = p.nationality !== 'India';
    }

    let battingOk = true;
    if (battingStyleFilter === 'right') {
      battingOk = p.battingStyle.toLowerCase().includes('right');
    } else if (battingStyleFilter === 'left') {
      battingOk = p.battingStyle.toLowerCase().includes('left');
    }

    return nationalityOk && battingOk;
  });

  const batsmen = filteredPlayers.filter(p => p.role === 'Batsman');
  const wicketkeepers = filteredPlayers.filter(p => p.role === 'Wicket-keeper');
  const allRounders = filteredPlayers.filter(p => p.role === 'All-rounder');
  const bowlers = filteredPlayers.filter(p => p.role === 'Bowler');
  const seasonPlayerRows = buildSeasonPlayerRows(teamData.players || [], playerStats);
  const overallPlayerRows = buildOverallPlayerRows(teamData.players || []);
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
  

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen relative overflow-x-hidden">
        <TeamAuroraBackground primaryColor={primaryColor.solid} secondaryColor={secondaryColor.solid} />
        <Navbar />
        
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
              className="mb-8 flex items-center gap-2 text-gray-400 hover:text-white transition-colors text-sm"
              whileHover={{ x: -4 }}
              whileTap={{ scale: 0.95 }}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Back to Teams
            </motion.button>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
              {/* Left: Team Info */}
              <div className="space-y-8">
                {/* Team Badge */}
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
                      qualified={Boolean((teamData as any).stats?.qualified)}
                      eliminated={Boolean((teamData as any).stats?.eliminated)}
                      season={SEASON_YEAR}
                      showSeason
                    />
                  </div>
                </motion.div>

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
                    const shouldOpen = activeTab !== 'squad' || !showPlayerCards;
                    setActiveTab('squad');
                    setShowPlayerCards(activeTab === 'squad' ? !showPlayerCards : true);
                    if (shouldOpen) {
                      setPendingScrollTarget({ tab: 'squad', section: 'squad' });
                    }
                  }}
                  onFixturesClick={() => {
                    setActiveTab('matches');
                    setPendingScrollTarget({ tab: 'matches', section: 'fixtures' });
                  }}
                  onNewsClick={() => router.push(isWPL ? '/wpl/news' : '/ipl/news')}
                  league={teamLeague}
                  showPlayerCards={activeTab === 'squad' && showPlayerCards}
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
                    Powered by Workers KV
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {[
                    { label: 'Squad Size', value: teamData.players?.length || 0, Icon: UsersIcon },
                    { label: 'Captains', value: teamData.players?.filter(p => p.isCaptain).length || 0, Icon: StarIcon },
                    { label: 'Overseas', value: teamData.players?.filter(p => p.nationality !== 'India').length || 0, Icon: GlobeIcon },
                    { label: 'All-rounders', value: teamData.players?.filter(p => p.role === 'All-rounder').length || 0, Icon: AllRounderIcon }
                  ].map((stat, index) => (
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

                {/* Upcoming Fixtures Widget */}
                <div
                  className="rounded-3xl backdrop-blur-xl p-8 border shadow-xl animate-fade-in scroll-mt-32"
                  data-section="fixtures"
                  style={{
                    background: `linear-gradient(135deg, ${primaryColor.light}, ${secondaryColor.light})`,
                    borderColor: primaryColor.medium,
                    boxShadow: `0 10px 30px ${primaryColor.glow}15`,
                  }}
                >
                  <h3 className="text-2xl font-black mb-6 flex items-center gap-3" style={{ color: primaryColor.textOnLight }}>
                    <CricketBatIcon className="w-8 h-8" color={primaryColor.solid} />
                    Fixtures
                  </h3>
                  <UpcomingFixturesWidget team={teamData} matches={allMatches} onViewScorecard={fetchScorecard} />
                </div>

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
                          <button
                            onClick={() => {
                              setPendingScrollTarget({ tab: 'overview', section: 'fixtures' });
                            }}
                            className="mt-auto px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15 border border-white/10 text-white font-semibold transition-colors text-sm"
                          >
                            See fixtures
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
                className="space-y-10"
              >
                <div
                  className="rounded-3xl backdrop-blur-xl p-8 border shadow-xl"
                  style={{
                    background: `linear-gradient(135deg, ${primaryColor.light}, ${secondaryColor.light})`,
                    borderColor: primaryColor.medium,
                    boxShadow: `0 10px 30px ${primaryColor.glow}15`,
                  }}
                >
                  <UpcomingFixturesWidget team={teamData} matches={allMatches} onViewScorecard={fetchScorecard} />
                </div>
              </motion.div>
            )}

            {(activeTab === 'squad' || activeTab === 'players') && (
              <motion.div 
                key="squad"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.3 }}
                className="space-y-16 scroll-mt-32"
                data-section="squad"
              >
              {/* Team Formation Visualizer */}
              {teamData && teamData.players && teamData.players.length > 0 && (
                <div className="rounded-3xl backdrop-blur-xl p-8 border shadow-xl"
                     style={{
                       background: `linear-gradient(135deg, ${primaryColor.light}, ${secondaryColor.light})`,
                       borderColor: primaryColor.medium,
                       boxShadow: `0 10px 30px ${primaryColor.glow}15`,
                     }}>
                  <TeamFormationVisualizer
                    players={teamData.players}
                    primaryColor={primaryColor.solid}
                    secondaryColor={secondaryColor.solid}
                    league={league}
                  />
                </div>
              )}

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
                
                {/* Recent Results Timeline */}
                {teamData && (
                  <div className="rounded-3xl backdrop-blur-xl p-8 border shadow-xl"
                       style={{
                         background: `linear-gradient(135deg, ${primaryColor.light}, ${secondaryColor.light})`,
                         borderColor: primaryColor.medium,
                         boxShadow: `0 10px 30px ${primaryColor.glow}15`,
                       }}>
                    <h3 className="text-2xl font-black mb-6 flex items-center gap-3" style={{ color: primaryColor.textOnLight }}>
                      <Calendar className="w-8 h-8" color={primaryColor.solid} />
                      Recent Results
                    </h3>
                    <RecentResultsTimeline team={teamData} matches={allMatches} />
                  </div>
                )}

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

      {/* Scorecard Modal */}
      {showScorecardModal && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4" style={{ backgroundColor: 'rgba(0, 0, 0, 0.85)' }}>
          <div className="relative w-full max-w-6xl max-h-[90vh] overflow-y-auto bg-gray-900 rounded-2xl border border-gray-700 shadow-2xl">
            <button
              onClick={() => {
                setShowScorecardModal(false);
                setScorecard(null);
              }}
              className="sticky top-4 right-4 float-right z-10 p-2 bg-gray-800 hover:bg-gray-700 rounded-full transition-colors"
              aria-label="Close scorecard"
            >
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>

            {loadingScorecard ? (
              <div className="p-20 text-center">
                <div className="text-gray-300 mb-3 text-lg font-semibold">Loading scorecard...</div>
              </div>
            ) : scorecard ? (
              <div className="space-y-8 p-6">
                {/* Toss Info */}
                {scorecard.matchInfo?.toss?.winner && (
                  <div className="p-4 bg-blue-500/10 border border-blue-500/30 rounded-xl">
                    <div className="text-blue-400 text-sm font-semibold">Toss</div>
                    <div className="text-white">
                      {scorecard.matchInfo.toss.winner} won the toss and chose to {scorecard.matchInfo.toss.decision}
                    </div>
                  </div>
                )}

                {/* Match Result */}
                {scorecard.result && scorecard.result.winner && (
                  <div className="p-6 bg-gradient-to-r from-green-500/20 to-emerald-600/20 border-2 border-green-500/40 rounded-2xl">
                    <div className="text-green-400 text-sm font-semibold mb-2">Match Result</div>
                    <div className="text-white font-bold text-xl">
                      {scorecard.result.winner}
                      {scorecard.result.margin && ` won by ${scorecard.result.margin}`}
                    </div>
                    {scorecard.result.manOfTheMatch && (
                      <div className="text-yellow-400 mt-2">Player of the Match: {scorecard.result.manOfTheMatch}</div>
                    )}
                  </div>
                )}

                {/* Innings */}
                {scorecard.innings
                  ?.sort((a: any, b: any) => (a.inningsNumber || 1) - (b.inningsNumber || 1))
                  .map((inning: any, idx: number) => {
                    const battingTeamName = inning.battingTeamId === scorecard.matchInfo.team1.id 
                      ? scorecard.matchInfo.team1.name 
                      : scorecard.matchInfo.team2.name;

                    return (
                      <div key={idx} className="bg-gray-800/50 rounded-xl p-6 border border-gray-700">
                        <h3 className="text-xl font-bold text-white mb-4">
                          {battingTeamName} - Innings {inning.inningsNumber || idx + 1}
                        </h3>
                        <div className="text-2xl font-bold text-green-400 mb-4">
                          {inning.totalRuns}/{inning.totalWickets} ({inning.totalOvers} overs)
                        </div>

                        {/* Batting */}
                        {inning.batting && inning.batting.length > 0 && (
                          <div className="mb-6">
                            <h4 className="text-lg font-semibold text-white mb-3">Batting</h4>
                            <div className="overflow-x-auto">
                              <table className="w-full text-sm">
                                <thead className="bg-gray-700/50">
                                  <tr className="text-left text-gray-300">
                                    <th className="p-2">Batter</th>
                                    <th className="p-2 text-center">R</th>
                                    <th className="p-2 text-center">B</th>
                                    <th className="p-2 text-center">4s</th>
                                    <th className="p-2 text-center">6s</th>
                                    <th className="p-2 text-center">SR</th>
                                  </tr>
                                </thead>
                                <tbody className="text-gray-200">
                                  {inning.batting.map((batter: any, i: number) => (
                                    <tr key={i} className="border-t border-gray-700">
                                      <td className="p-2">
                                        <div className="font-semibold">{batter.name}</div>
                                        {batter.dismissal?.details && (
                                          <div className="text-xs text-gray-400">{batter.dismissal.details}</div>
                                        )}
                                      </td>
                                      <td className="p-2 text-center font-bold">{batter.runs}</td>
                                      <td className="p-2 text-center">{batter.balls}</td>
                                      <td className="p-2 text-center">{batter.fours}</td>
                                      <td className="p-2 text-center">{batter.sixes}</td>
                                      <td className="p-2 text-center">{batter.strikeRate?.toFixed(2) || '-'}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        )}

                        {/* Bowling */}
                        {inning.bowling && inning.bowling.length > 0 && (
                          <div>
                            <h4 className="text-lg font-semibold text-white mb-3">Bowling</h4>
                            <div className="overflow-x-auto">
                              <table className="w-full text-sm">
                                <thead className="bg-gray-700/50">
                                  <tr className="text-left text-gray-300">
                                    <th className="p-2">Bowler</th>
                                    <th className="p-2 text-center">O</th>
                                    <th className="p-2 text-center">M</th>
                                    <th className="p-2 text-center">R</th>
                                    <th className="p-2 text-center">W</th>
                                    <th className="p-2 text-center">Econ</th>
                                  </tr>
                                </thead>
                                <tbody className="text-gray-200">
                                  {inning.bowling.map((bowler: any, i: number) => (
                                    <tr key={i} className="border-t border-gray-700">
                                      <td className="p-2 font-semibold">{bowler.name}</td>
                                      <td className="p-2 text-center">{bowler.overs}</td>
                                      <td className="p-2 text-center">{bowler.maidens || 0}</td>
                                      <td className="p-2 text-center">{bowler.runs}</td>
                                      <td className="p-2 text-center font-bold text-red-400">{bowler.wickets}</td>
                                      <td className="p-2 text-center">{bowler.economyRate?.toFixed(2) || '-'}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        )}

                        {/* Fall of Wickets */}
                        {inning.fallOfWickets && inning.fallOfWickets.length > 0 && (
                          <div className="mb-6">
                            <h4 className="text-lg font-semibold text-white mb-3">Fall of Wickets</h4>
                            <div className="overflow-x-auto">
                              <table className="w-full text-sm">
                                <thead className="bg-gray-700/50">
                                  <tr className="text-left text-gray-300">
                                    <th className="p-2">Player</th>
                                    <th className="p-2 text-center">Score</th>
                                    <th className="p-2 text-center">Over</th>
                                  </tr>
                                </thead>
                                <tbody className="text-gray-200">
                                  {inning.fallOfWickets.map((fow: any, i: number) => (
                                    <tr key={i} className="border-t border-gray-700">
                                      <td className="p-2 font-semibold">{fow.player}</td>
                                      <td className="p-2 text-center font-bold text-yellow-400">{fow.score}</td>
                                      <td className="p-2 text-center">{fow.over}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        )}

                        {/* Powerplays */}
                        {inning.powerplays && (
                          <div className="mb-6">
                            <h4 className="text-lg font-semibold text-white mb-3">Powerplays</h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              {inning.powerplays.mandatory && (
                                <div className="bg-gray-700/30 rounded-lg p-4">
                                  <div className="text-sm text-gray-400 mb-1">Mandatory Powerplay</div>
                                  <div className="text-white font-semibold">{inning.powerplays.mandatory.overs || 'N/A'}</div>
                                  <div className="text-green-400 font-bold">{inning.powerplays.mandatory.runs || 0} runs</div>
                                </div>
                              )}
                              {inning.powerplays.optional && (
                                <div className="bg-gray-700/30 rounded-lg p-4">
                                  <div className="text-sm text-gray-400 mb-1">Optional Powerplay</div>
                                  <div className="text-white font-semibold">{inning.powerplays.optional.overs || 'N/A'}</div>
                                  <div className="text-green-400 font-bold">{inning.powerplays.optional.runs || 0} runs</div>
                                </div>
                              )}
                            </div>
                          </div>
                        )}

                        {/* Partnerships */}
                        {inning.partnerships && inning.partnerships.length > 0 && (
                          <div className="mb-6">
                            <h4 className="text-lg font-semibold text-white mb-3">Partnerships</h4>
                            <div className="space-y-3">
                              {inning.partnerships.map((partnership: any, i: number) => (
                                <div key={i} className="bg-gray-700/30 rounded-lg p-4">
                                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    <div>
                                      <div className="text-sm text-gray-400 mb-1">Batsman 1</div>
                                      <div className="text-white font-semibold">{partnership.batsman1}</div>
                                      <div className="text-green-400">{partnership.batsman1Runs} ({partnership.batsman1Balls})</div>
                                    </div>
                                    <div>
                                      <div className="text-sm text-gray-400 mb-1">Batsman 2</div>
                                      <div className="text-white font-semibold">{partnership.batsman2}</div>
                                      <div className="text-green-400">{partnership.batsman2Runs} ({partnership.batsman2Balls})</div>
                                    </div>
                                    <div>
                                      <div className="text-sm text-gray-400 mb-1">Partnership</div>
                                      <div className="text-yellow-400 font-bold text-lg">{partnership.totalRuns} runs</div>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
              </div>
            ) : (
              <div className="p-20 text-center">
                <div className="text-gray-400 mb-3 text-lg">No published scorecard available</div>
                <div className="text-gray-500 text-sm">The scorecard for this match hasn't been published yet.</div>
              </div>
            )}
          </div>
        </div>
      )}
      </div>
    </MotionConfig>
  );
}

// Modern Player Card Component - Redesigned with Best UI/UX
function PlayerCard({ player, primaryColor, secondaryColor, onClick, index, keyPlayers }: PlayerCardProps) {
  const stats = player.stats || {};

  // Derive role tags
  const tags: string[] = [];

  if (keyPlayers) {
    if (keyPlayers.powerHitterIds?.includes(player.id)) {
      tags.push('Power hitter');
    }
    if (keyPlayers.anchorIds?.includes(player.id)) {
      tags.push('Anchor');
    }
    if (keyPlayers.finisherIds?.includes(player.id)) {
      tags.push('Finisher');
    }
    if (keyPlayers.strikeBowlerIds?.includes(player.id)) {
      tags.push('Strike bowler');
    }
    if (keyPlayers.deathSpecialistIds?.includes(player.id)) {
      tags.push('Death specialist');
    }
    if (keyPlayers.allRoundXFactorIds?.includes(player.id)) {
      tags.push('X-factor all-rounder');
    }
  }

  // Key player highlight: high impact with bat or ball
  const isKeyPlayer =
    !!keyPlayers &&
    (
      keyPlayers.powerHitterIds?.includes(player.id) ||
      keyPlayers.anchorIds?.includes(player.id) ||
      keyPlayers.finisherIds?.includes(player.id) ||
      keyPlayers.strikeBowlerIds?.includes(player.id) ||
      keyPlayers.deathSpecialistIds?.includes(player.id) ||
      keyPlayers.allRoundXFactorIds?.includes(player.id)
    );

  // Determine border color based on role (no pink/purple)
  const getBorderColor = () => {
    if (isKeyPlayer) return primaryColor.solid;
    if (player.role === 'Batsman') return '#F59E0B'; // Amber
    if (player.role === 'Bowler') return '#3B82F6'; // Blue
    if (player.role === 'All-rounder') return '#10B981'; // Emerald/Green
    if (player.role === 'Wicket-keeper') return '#F97316'; // Orange
    return primaryColor.solid;
  };

  const borderColor = getBorderColor();

  return (
    <motion.div
      onClick={onClick}
      initial={{ opacity: 0, y: 40, scale: 0.9, rotateX: -5 }}
      whileInView={{ opacity: 1, y: 0, scale: 1, rotateX: 0 }}
      viewport={{ once: true, margin: "-50px" }}
      transition={{ 
        duration: 0.6, 
        delay: index * 0.05, 
        ease: [0.22, 1, 0.36, 1],
        type: "spring",
        stiffness: 100
      }}
      whileHover={{ 
        y: -12, 
        scale: 1.03,
        rotateY: 2,
        transition: { duration: 0.3, ease: "easeOut" }
      }}
      className="group relative overflow-hidden rounded-3xl cursor-pointer transition-all duration-300 border-2"
      style={{
        background: `linear-gradient(135deg, rgba(15, 23, 42, 0.95), rgba(30, 41, 59, 0.95))`,
        borderColor: borderColor,
        boxShadow: isKeyPlayer
          ? `0 8px 32px ${primaryColor.glow}40, 0 0 0 2px ${borderColor}60, inset 0 0 20px ${borderColor}20`
          : `0 4px 20px rgba(0, 0, 0, 0.3), 0 0 0 2px ${borderColor}50`,
      }}
    >
      {/* Animated Gradient Background with Pulse */}
      <motion.div 
        className="absolute inset-0 opacity-0 group-hover:opacity-100"
        style={{
          background: `linear-gradient(135deg, ${primaryColor.solid}15, ${secondaryColor.solid}10, transparent)`,
        }}
        animate={{
          opacity: [0, 0.3, 0]
        }}
        transition={{
          duration: 3,
          repeat: Infinity,
          ease: "easeInOut"
        }}
      />
      
      {/* Animated Border Glow */}
      <motion.div
        className="absolute -inset-0.5 rounded-3xl opacity-0 group-hover:opacity-100 -z-10 blur-md"
        style={{
          background: `linear-gradient(135deg, ${borderColor}, ${borderColor}80, transparent)`,
        }}
        animate={{
          scale: [1, 1.05, 1],
          opacity: [0, 0.6, 0]
        }}
        transition={{
          duration: 2,
          repeat: Infinity,
          ease: "easeInOut"
        }}
      />
      
      {/* Top Accent Line for Key Players */}
      {isKeyPlayer && (
        <motion.div 
          className="absolute top-0 left-0 right-0 h-1 rounded-t-3xl"
          style={{
            background: `linear-gradient(to right, transparent, ${primaryColor.solid}, transparent)`,
          }}
          animate={{
            opacity: [0.5, 1, 0.5],
            scaleX: [0.8, 1, 0.8]
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            ease: "easeInOut"
          }}
        />
      )}
      
      {/* Jersey Number Badge with Enhanced Animation */}
      <motion.div
        className="absolute top-4 right-4 w-16 h-16 rounded-2xl flex items-center justify-center font-bold text-xl z-10"
        style={{
          background: `linear-gradient(135deg, ${primaryColor.solid}, ${secondaryColor.solid})`,
          color: '#FFFFFF',
          boxShadow: `0 4px 16px ${primaryColor.glow}50`,
        }}
        initial={{ scale: 0, rotate: -180 }}
        whileInView={{ scale: 1, rotate: 0 }}
        viewport={{ once: true }}
        transition={{ 
          duration: 0.5, 
          delay: index * 0.05 + 0.2,
          type: "spring",
          stiffness: 200
        }}
        whileHover={{ 
          scale: 1.15, 
          rotate: 10,
          boxShadow: `0 8px 24px ${primaryColor.glow}70`
        }}
      >
        <motion.span
          animate={{
            y: [0, -3, 0]
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            ease: "easeInOut"
        }}
      >
        {player.jerseyNumber > 0 ? player.jerseyNumber : 'N/A'}
        </motion.span>
      </motion.div>

      {/* Player Info Section */}
      <div className="relative z-10 p-6">
        <motion.div 
          className="flex items-start gap-4 mb-4 pr-20"
          initial={{ opacity: 0, x: -20 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: index * 0.05 + 0.3 }}
        >
        {player.nationality && (
            <motion.div
              className="relative"
              initial={{ scale: 0, rotate: -180 }}
              whileInView={{ scale: 1, rotate: 0 }}
              viewport={{ once: true }}
              transition={{ 
                duration: 0.4, 
                delay: index * 0.05 + 0.4,
                type: "spring",
                stiffness: 200
              }}
              whileHover={{ 
                scale: 1.2, 
                rotate: 15,
                transition: { duration: 0.2 }
              }}
            >
              <FlagImage nationality={player.nationality} size="md" />
            </motion.div>
          )}
          <div className="flex-1 min-w-0">
            <motion.h3 
              className="text-xl font-bold mb-1 truncate text-white group-hover:text-white transition-colors"
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: index * 0.05 + 0.35 }}
              whileHover={{ scale: 1.05, x: 5 }}
            >
          {player.name}
            </motion.h3>
            <motion.p 
              className="text-sm font-semibold mb-2"
              style={{ color: borderColor }}
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: index * 0.05 + 0.4 }}
            >
        {player.role}
            </motion.p>
            {player.allrounderType && (
              <motion.span 
                className="inline-block px-3 py-1 rounded-full text-xs font-medium"
                style={{
                  background: `${borderColor}25`,
                  color: borderColor,
                  border: `1px solid ${borderColor}40`,
                }}
                initial={{ opacity: 0, scale: 0.8 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.3, delay: index * 0.05 + 0.45 }}
                whileHover={{ scale: 1.1 }}
              >
                {player.allrounderType}
              </motion.span>
            )}
          </div>
        </motion.div>

        {/* Badges Section with Stagger Animation */}
        <motion.div 
          className="flex flex-wrap gap-2 mb-4"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.4, delay: index * 0.05 + 0.5 }}
        >
        {player.isCaptain && (
            <motion.span 
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold"
              style={{
                background: `${primaryColor.solid}25`,
                color: '#FFD700',
                border: `1px solid ${primaryColor.solid}50`,
              }}
              initial={{ opacity: 0, scale: 0.8, x: -10 }}
              whileInView={{ opacity: 1, scale: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.3, delay: index * 0.05 + 0.55 }}
              whileHover={{ 
                scale: 1.1, 
                y: -2,
                boxShadow: `0 4px 12px ${primaryColor.glow}40`
              }}
            >
              <motion.div
                animate={{ rotate: [0, 360] }}
                transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
              >
                <StarIcon className="w-3.5 h-3.5" color="#FFD700" filled />
              </motion.div>
            Captain
            </motion.span>
        )}
        {player.nationality !== 'India' && (
            <motion.span 
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold"
              style={{
                background: 'rgba(59, 130, 246, 0.25)',
                color: '#93C5FD',
                border: '1px solid rgba(59, 130, 246, 0.5)',
              }}
              initial={{ opacity: 0, scale: 0.8, x: -10 }}
              whileInView={{ opacity: 1, scale: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.3, delay: index * 0.05 + 0.6 }}
              whileHover={{ 
                scale: 1.1, 
                y: -2,
                boxShadow: '0 4px 12px rgba(59, 130, 246, 0.4)'
              }}
            >
              <GlobeIcon className="w-3.5 h-3.5" color="#93C5FD" />
            Foreign
            </motion.span>
        )}
        {isKeyPlayer && (
            <motion.span 
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold"
              style={{
                background: 'rgba(245, 158, 11, 0.25)',
                color: '#FCD34D',
                border: '1px solid rgba(245, 158, 11, 0.5)',
              }}
              animate={{
                boxShadow: [
                  '0 0 0 rgba(245, 158, 11, 0.4)',
                  '0 0 10px rgba(245, 158, 11, 0.6)',
                  '0 0 0 rgba(245, 158, 11, 0.4)'
                ]
              }}
              transition={{
                duration: 0.3,
                delay: index * 0.05 + 0.65,
                boxShadow: {
                  duration: 2,
                  repeat: Infinity,
                  ease: "easeInOut"
                }
              }}
            >
              <motion.div
                animate={{ rotate: [0, 360] }}
                transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
              >
                <StarIcon className="w-3.5 h-3.5" color="#FCD34D" filled />
              </motion.div>
            Key Player
            </motion.span>
        )}
        </motion.div>

        {/* Role Tags with Stagger Animation */}
      {tags.length > 0 && (
          <motion.div 
            className="flex flex-wrap gap-2 mb-4"
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: index * 0.05 + 0.7 }}
          >
            {tags.slice(0, 3).map((tag: string, tagIndex) => (
              <motion.span
              key={tag}
                className="px-3 py-1.5 rounded-full text-xs font-medium"
                style={{
                  background: `${borderColor}20`,
                  color: borderColor,
                  border: `1px solid ${borderColor}40`,
                }}
                initial={{ opacity: 0, scale: 0.8, y: 10 }}
                whileInView={{ opacity: 1, scale: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ 
                  duration: 0.3, 
                  delay: index * 0.05 + 0.75 + tagIndex * 0.1,
                  type: "spring",
                  stiffness: 200
                }}
                whileHover={{ 
                  scale: 1.15, 
                  y: -3,
                  boxShadow: `0 4px 12px ${borderColor}40`
                }}
            >
              {tag}
              </motion.span>
            ))}
          </motion.div>
        )}

        {/* Stats Section with Enhanced Animations */}
        <motion.div 
          className="grid grid-cols-3 gap-3 pt-4 border-t"
          style={{ borderColor: `${borderColor}30` }}
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: index * 0.05 + 0.8 }}
        >
          <motion.div 
            className="text-center group/stat"
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.3, delay: index * 0.05 + 0.85 }}
            whileHover={{ 
              scale: 1.1, 
              y: -5,
              transition: { duration: 0.2, type: "spring", stiffness: 300 }
            }}
          >
            <motion.div 
              className="p-3 rounded-2xl"
              style={{ background: `${primaryColor.solid}15` }}
              whileHover={{
                background: `${primaryColor.solid}25`,
                boxShadow: `0 8px 20px ${primaryColor.glow}30`
              }}
            >
              <motion.p 
                className="text-2xl font-bold mb-1 text-white"
                initial={{ scale: 0 }}
                whileInView={{ scale: 1 }}
                viewport={{ once: true }}
                transition={{ 
                  duration: 0.4, 
                  delay: index * 0.05 + 0.9,
                  type: "spring",
                  stiffness: 200
                }}
              >
                {stats.matches || 0}
              </motion.p>
              <p className="text-xs font-medium text-gray-200 uppercase tracking-wide">
            Matches
          </p>
            </motion.div>
          </motion.div>
          <motion.div 
            className="text-center group/stat"
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.3, delay: index * 0.05 + 0.9 }}
            whileHover={{ 
              scale: 1.1, 
              y: -5,
              transition: { duration: 0.2, type: "spring", stiffness: 300 }
            }}
          >
            <motion.div 
              className="p-3 rounded-2xl"
              style={{ background: `${secondaryColor.solid}15` }}
              whileHover={{
                background: `${secondaryColor.solid}25`,
                boxShadow: `0 8px 20px ${secondaryColor.glow || primaryColor.glow}30`
              }}
            >
              <motion.p 
                className="text-2xl font-bold mb-1 text-white"
                initial={{ scale: 0 }}
                whileInView={{ scale: 1 }}
                viewport={{ once: true }}
                transition={{ 
                  duration: 0.4, 
                  delay: index * 0.05 + 0.95,
                  type: "spring",
                  stiffness: 200
                }}
              >
                {stats.runs || 0}
              </motion.p>
              <p className="text-xs font-medium text-gray-200 uppercase tracking-wide">
            Runs
          </p>
            </motion.div>
          </motion.div>
          <motion.div 
            className="text-center group/stat"
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.3, delay: index * 0.05 + 0.95 }}
            whileHover={{ 
              scale: 1.1, 
              y: -5,
              transition: { duration: 0.2, type: "spring", stiffness: 300 }
            }}
          >
            <motion.div 
              className="p-3 rounded-2xl"
              style={{ background: `${primaryColor.solid}15` }}
              whileHover={{
                background: `${primaryColor.solid}25`,
                boxShadow: `0 8px 20px ${primaryColor.glow}30`
              }}
            >
              <motion.p 
                className="text-2xl font-bold mb-1 text-white"
                initial={{ scale: 0 }}
                whileInView={{ scale: 1 }}
                viewport={{ once: true }}
                transition={{ 
                  duration: 0.4, 
                  delay: index * 0.05 + 1.0,
                  type: "spring",
                  stiffness: 200
                }}
              >
                {stats.wickets || 0}
              </motion.p>
              <p className="text-xs font-medium text-gray-200 uppercase tracking-wide">
            Wickets
          </p>
            </motion.div>
          </motion.div>
        </motion.div>

        {/* Hover Arrow Indicator with Animation */}
      <motion.div 
          className="absolute bottom-4 right-4 w-10 h-10 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100"
          style={{
            background: `linear-gradient(135deg, ${primaryColor.solid}, ${secondaryColor.solid})`,
            boxShadow: `0 4px 16px ${primaryColor.glow}50`,
          }}
          initial={{ scale: 0, rotate: -180 }}
          whileHover={{ 
            x: 5, 
            scale: 1.15,
            boxShadow: `0 8px 24px ${primaryColor.glow}70`
          }}
          transition={{ 
            duration: 0.3,
            type: "spring",
            stiffness: 200
          }}
        >
          <motion.svg 
            className="w-5 h-5 text-white" 
            fill="none" 
            stroke="currentColor" 
            viewBox="0 0 24 24"
            animate={{
              x: [0, 3, 0]
            }}
            transition={{
              duration: 1.5,
              repeat: Infinity,
              ease: "easeInOut"
            }}
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
          </motion.svg>
      </motion.div>
      </div>
    </motion.div>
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

  const displayedPlayerRows = statsScope === 'season' ? seasonPlayerRows : overallPlayerRows;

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
                value:
                  teamData.players?.filter((p: Player) => p.nationality === 'India').length || 0,
              },
              {
                label: 'Foreign Players',
                value:
                  teamData.players?.filter((p: Player) => p.nationality !== 'India').length || 0,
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
                  className={`rounded-full px-4 py-2 text-sm font-semibold transition-all ${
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

        <div className="overflow-x-auto">
          <table className="min-w-full text-sm text-left">
            <thead>
              <tr className="border-b border-white/10 text-gray-300 uppercase tracking-[0.18em] text-[11px]">
                <th className="py-3 pr-4">Player</th>
                <th className="py-3 pr-4">Role</th>
                <th className="py-3 pr-4 text-right">Mat</th>
                <th className="py-3 pr-4 text-right">Runs</th>
                <th className="py-3 pr-4 text-right">Avg</th>
                <th className="py-3 pr-4 text-right">SR</th>
                <th className="py-3 pr-4 text-right">HS</th>
                <th className="py-3 pr-4 text-right">4s/6s</th>
                <th className="py-3 pr-4 text-right">50/100</th>
                <th className="py-3 pr-4 text-right">Wkts</th>
                <th className="py-3 pr-4 text-right">Econ</th>
                <th className="py-3 pr-4 text-right">Bowl SR</th>
                <th className="py-3 text-right">Best</th>
              </tr>
            </thead>
            <tbody>
              {displayedPlayerRows.map((row) => (
                <tr key={`${statsScope}-${row.playerId}`} className="border-b border-white/5">
                  <td className="py-3 pr-4">
                    <div className="font-semibold text-white">{row.playerName}</div>
                  </td>
                  <td className="py-3 pr-4 text-gray-300">{row.role}</td>
                  <td className="py-3 pr-4 text-right text-white">{row.matches}</td>
                  <td className="py-3 pr-4 text-right text-white">{row.runs}</td>
                  <td className="py-3 pr-4 text-right text-white">{row.average.toFixed(2)}</td>
                  <td className="py-3 pr-4 text-right text-white">{row.strikeRate.toFixed(2)}</td>
                  <td className="py-3 pr-4 text-right text-white">{row.highestScore}</td>
                  <td className="py-3 pr-4 text-right text-white">
                    {row.fours}/{row.sixes}
                  </td>
                  <td className="py-3 pr-4 text-right text-white">
                    {row.fifties}/{row.hundreds}
                  </td>
                  <td className="py-3 pr-4 text-right text-white">{row.wickets}</td>
                  <td className="py-3 pr-4 text-right text-white">{row.economy.toFixed(2)}</td>
                  <td className="py-3 pr-4 text-right text-white">{row.bowlingStrikeRate.toFixed(2)}</td>
                  <td className="py-3 text-right text-white">{row.bestBowling}</td>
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
                Foreign Players: <span className="font-bold">{teamData.players?.filter((p: Player) => p.nationality !== 'India').length || 0}</span>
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
