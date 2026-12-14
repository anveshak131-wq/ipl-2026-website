'use client';

import React, { useState, useMemo, useEffect } from 'react';
import type { Player, Match } from '@/types';
import {
  Shield,
  Sparkles,
  Plane,
  Zap,
  ArrowRightLeft,
  AlertTriangle,
  CheckCircle2,
  Users,
  ChevronRight,
  Save,
  RotateCcw,
  Clock,
  History,
  Check,
  Share2,
  Download,
} from 'lucide-react';
import { copyTextToClipboard } from '@/lib/clipboard';
import { downloadPlayingXISummaryImage } from '@/lib/exportPlayingXICard';
import {
  resolveIpl2027Team,
  IPL_2027_TEAMS,
  isPlayerOverseas,
  IPL2027TeamMeta,
} from '@/lib/admin/ipl2027Teams';
import {
  getCanonicalProbable11,
  resolveTeamIdForProbable11,
  TeamProbable11Config,
} from '@/lib/canonicalProbable11';
import { sortPlayersByRoleAndAge } from '@/lib/playerSort';
import PlayerMonogramAvatar from '@/components/admin/players/PlayerMonogramAvatar';
import FlagImage from '@/components/ui/FlagImage';

interface PitchFormationViewProps {
  players: Player[];
  selectedTeamId: string;
  onViewPlayer: (player: Player) => void;
  onSelectTeam?: (teamId: string) => void;
  lastMatch?: Match | null;
  isAdmin?: boolean;
}

export default function PitchFormationView({
  players,
  selectedTeamId,
  onViewPlayer,
  onSelectTeam,
  lastMatch,
  isAdmin = false,
}: PitchFormationViewProps) {
  const isAll = selectedTeamId === 'all';
  const isPool = selectedTeamId === 'pool';
  const metaTeam = resolveIpl2027Team(selectedTeamId);
  const resolvedTeamKey = resolveTeamIdForProbable11(selectedTeamId);

  // Canonical Seed for this team (synchronous fallback)
  const canonicalSeed = useMemo(
    () => getCanonicalProbable11(selectedTeamId),
    [selectedTeamId]
  );

  // Persisted Probable 11 config from Cloudflare KV / API
  const [persistedConfig, setPersistedConfig] = useState<TeamProbable11Config>(canonicalSeed);
  const [copiedXILink, setCopiedXILink] = useState(false);

  // Fetch persisted probable 11 on mount or when team changes
  useEffect(() => {
    let isCancelled = false;
    async function loadProbable11() {
      try {
        const res = await fetch(`/api/teams/probable-11?teamId=${selectedTeamId}`);
        if (res.ok) {
          const data = await res.json();
          if (!isCancelled && data && Array.isArray(data.playerIds)) {
            setPersistedConfig(data);
          }
        }
      } catch (err) {
        // Fallback to canonical seed already in state
      }
    }

    if (!isAll && !isPool) {
      loadProbable11();
    }
    return () => {
      isCancelled = true;
    };
  }, [selectedTeamId, isAll, isPool]);

  // Extract Last Match Playing 11 and Impact Player if available
  const lastMatchData = useMemo(() => {
    if (!lastMatch || !lastMatch.playing11) return null;

    const t1Id = String(lastMatch.team1?.id || '').toLowerCase();
    const t1Short = String(lastMatch.team1?.shortName || '').toUpperCase();
    const t2Id = String(lastMatch.team2?.id || '').toLowerCase();
    const t2Short = String(lastMatch.team2?.shortName || '').toUpperCase();

    const currentShort = (metaTeam?.shortName || '').toUpperCase();
    const currentId = String(metaTeam?.id || selectedTeamId).toLowerCase();

    let isTeam1 = false;
    let isTeam2 = false;

    if (t1Id === currentId || t1Short === currentShort || (metaTeam?.name && lastMatch.team1?.name?.includes(metaTeam.name))) {
      isTeam1 = true;
    } else if (t2Id === currentId || t2Short === currentShort || (metaTeam?.name && lastMatch.team2?.name?.includes(metaTeam.name))) {
      isTeam2 = true;
    }

    if (!isTeam1 && !isTeam2) return null;

    const xiIds = isTeam1 ? lastMatch.playing11.team1 : lastMatch.playing11.team2;
    if (!xiIds || xiIds.length === 0) return null;

    const impactEntry = isTeam1 ? lastMatch.impactPlayer?.team1 : lastMatch.impactPlayer?.team2;
    const impactId = impactEntry?.impact || impactEntry?.playerId;
    const opponent = isTeam1 ? lastMatch.team2 : lastMatch.team1;

    return {
      playerIds: xiIds,
      impactPlayerId: impactId,
      opponentName: opponent?.name || opponent?.shortName || 'Opponent',
      opponentShort: opponent?.shortName || 'OPP',
      matchDate: lastMatch.date,
      matchResult: lastMatch.result,
    };
  }, [lastMatch, metaTeam, selectedTeamId]);

  // Formation Mode: 'last-match' vs 'probable'
  const hasLastMatchXI = Boolean(lastMatchData && lastMatchData.playerIds.length >= 11);
  const [formationMode, setFormationMode] = useState<'last-match' | 'probable'>(
    hasLastMatchXI ? 'last-match' : 'probable'
  );

  // Sync formationMode if lastMatch becomes available/unavailable
  useEffect(() => {
    if (hasLastMatchXI) {
      setFormationMode('last-match');
    } else {
      setFormationMode('probable');
    }
  }, [hasLastMatchXI]);

  // Tactical Impact Player Setup: 'batting' (Finisher/Pinch Hitter) vs 'bowling' (Death Pacer/Spinner)
  const [tacticalMode, setTacticalMode] = useState<'batting' | 'bowling'>('bowling');

  // Manual swap states (for Admin customization or user pitch sandbox)
  const [swappingSlotIndex, setSwappingSlotIndex] = useState<number | null>(null);
  const [isSwappingImpact, setIsSwappingImpact] = useState<boolean>(false);
  const [customSlotPlayerIds, setCustomSlotPlayerIds] = useState<Record<number, string>>({});
  const [customImpactPlayerId, setCustomImpactPlayerId] = useState<string | null>(null);

  // Admin saving states
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'success' | 'error' | null>(null);

  // 1. ALL PLAYERS SELECTION SCREEN
  if (isAll) {
    return (
      <div className="rounded-3xl border border-white/10 bg-gradient-to-b from-slate-900 via-slate-950 to-slate-900 p-6 md:p-8 shadow-2xl relative overflow-hidden space-y-6 animate-fade-in">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-[#f2d39a]/10 text-[#f2d39a] border border-[#f2d39a]/20">
            <Sparkles className="w-3.5 h-3.5" />
            Tactical Pitch Simulator
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Select an IPL Franchise to Simulate Playing XI
          </h2>
          <p className="text-xs sm:text-sm text-white/60">
            Pick a franchise to view its projected 11 positions, official BCCI 4-Overseas Cap compliance, and 12th-man Impact Player strategies.
          </p>
        </div>

        {/* 10 Franchises Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 max-w-4xl mx-auto pt-2">
          {IPL_2027_TEAMS.map((team) => (
            <button
              key={team.id}
              type="button"
              onClick={() => onSelectTeam && onSelectTeam(team.id)}
              className="group p-4 rounded-2xl border border-white/10 bg-slate-900/60 hover:bg-slate-800/80 hover:border-white/30 transition-all text-left flex flex-col justify-between shadow-lg hover:-translate-y-1 relative overflow-hidden"
            >
              <div
                className="absolute right-0 top-0 w-24 h-24 rounded-full blur-2xl opacity-10 pointer-events-none transition-all group-hover:opacity-30"
                style={{ backgroundColor: team.primaryColor || '#dc2626' }}
              />

              <div className="flex items-center justify-between mb-3">
                <span
                  className="px-2.5 py-1 rounded-lg text-xs font-black text-white shadow"
                  style={{ backgroundColor: team.primaryColor || '#475569' }}
                >
                  {team.shortName}
                </span>
                <ChevronRight className="w-4 h-4 text-white/30 group-hover:text-white group-hover:translate-x-1 transition-all" />
              </div>

              <div>
                <div className="text-xs font-bold text-white group-hover:text-[#f2d39a] transition-colors line-clamp-1">
                  {team.name}
                </div>
                <div className="text-[10px] text-white/50 mt-1">
                  Project Playing XI & Subs
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // Active squad players for current view, sorted cleanly with stature and valuation
  const squadPlayers = useMemo(() => {
    const rawFiltered = players.filter((p) => {
      if (isPool) {
        return (
          p.teamId === 'pool' ||
          p.teamId === 'STANDBY_2027' ||
          (p.team || '').toLowerCase().includes('standby') ||
          (p.squadStatus || '').toLowerCase().includes('release')
        );
      }
      const isTeam =
        String(p.teamId) === String(selectedTeamId) ||
        String(p.teamId) === String(metaTeam?.id) ||
        (p.teamShortName && metaTeam && p.teamShortName.toUpperCase() === metaTeam.shortName) ||
        (p.team && metaTeam && p.team.toLowerCase().includes(metaTeam.name.toLowerCase()));
      const st = (p.squadStatus || '').toLowerCase();
      const isReleasedOrExited =
        st.includes('release') ||
        st.includes('retire') ||
        st.includes('mentor') ||
        p.isActiveInSquad === false;
      return isTeam && !isReleasedOrExited;
    });

    return sortPlayersByRoleAndAge(rawFiltered);
  }, [players, selectedTeamId, isPool, metaTeam]);

  // Map of squad player IDs for rapid lookup
  const playerByIdMap = useMemo(() => {
    const map = new Map<string, Player>();
    squadPlayers.forEach((p) => map.set(String(p.id), p));
    // Also index from full players array as fallback
    players.forEach((p) => {
      if (!map.has(String(p.id))) {
        map.set(String(p.id), p);
      }
    });
    return map;
  }, [squadPlayers, players]);

  // Slot Blueprint (Tactical Roles)
  const blueprint = useMemo(
    () => [
      { pos: '1', label: 'Opener 1', roleHint: 'Top Order' },
      { pos: '2', label: 'Opener 2', roleHint: 'Top Order' },
      { pos: '3', label: 'Top Order (No. 3)', roleHint: 'Anchor' },
      { pos: '4', label: 'Middle Order (No. 4)', roleHint: 'Middle' },
      { pos: '5', label: 'Wicket-Keeper / Batter', roleHint: 'WK' },
      { pos: '6', label: 'Power Finisher', roleHint: 'Finisher' },
      { pos: '7', label: 'All-Rounder', roleHint: 'All-Rounder' },
      { pos: '8', label: 'Pace / Spin Bowler', roleHint: 'Lead Attack' },
      { pos: '9', label: 'Strike Fast Bowler', roleHint: 'Strike Pace' },
      { pos: '10', label: 'Pace / Mystery Bowler', roleHint: 'Enforcer' },
      { pos: '11', label: 'Death Bowler Specialist', roleHint: 'Specialist' },
    ],
    []
  );

  // Build the Active Playing XI & Bench
  const { playing11, benchPlayers, xiOverseasCount, isOverseasCompliant } = useMemo(() => {
    const usedIds = new Set<string>();
    const xi: Array<{ pos: string; label: string; roleHint: string; player?: Player }> = [];
    let currentOverseas = 0;

    // 1. Resolve Target Player IDs based on mode
    let targetIds: string[] = [];
    if (formationMode === 'last-match' && lastMatchData?.playerIds) {
      targetIds = lastMatchData.playerIds;
    } else {
      targetIds = persistedConfig.playerIds || canonicalSeed.playerIds || [];
    }

    // 2. Populate each slot
    blueprint.forEach((slot, idx) => {
      // Check for manual swap override
      const customId = customSlotPlayerIds[idx];
      let player: Player | undefined;

      if (customId && playerByIdMap.has(customId)) {
        player = playerByIdMap.get(customId);
      } else if (targetIds[idx] && playerByIdMap.has(targetIds[idx])) {
        player = playerByIdMap.get(targetIds[idx]);
      } else {
        // Fallback pick from remaining squad
        player = squadPlayers.find((p) => !usedIds.has(p.id));
      }

      if (player) {
        usedIds.add(player.id);
        if (isPlayerOverseas(player.nationality)) {
          currentOverseas++;
        }
      }

      xi.push({ ...slot, player });
    });

    // 3. Bench Players are those in squad not included in XI
    const bench = squadPlayers.filter((p) => !usedIds.has(p.id));

    return {
      playing11: xi,
      benchPlayers: bench,
      xiOverseasCount: currentOverseas,
      isOverseasCompliant: currentOverseas <= 4,
    };
  }, [
    formationMode,
    lastMatchData,
    persistedConfig,
    canonicalSeed,
    customSlotPlayerIds,
    playerByIdMap,
    squadPlayers,
    blueprint,
  ]);

  // Resolve Impact Player (12th Man)
  const impactPlayer = useMemo(() => {
    // 1. Manual override
    if (customImpactPlayerId && playerByIdMap.has(customImpactPlayerId)) {
      return playerByIdMap.get(customImpactPlayerId) || null;
    }

    // 2. Last match impact player if in last-match mode
    if (formationMode === 'last-match' && lastMatchData?.impactPlayerId) {
      const p = playerByIdMap.get(lastMatchData.impactPlayerId);
      if (p) return p;
    }

    // 3. Target config impact player in probable mode
    if (formationMode === 'probable') {
      const targetImpactId = persistedConfig.impactPlayerId || canonicalSeed.impactPlayerId;
      if (targetImpactId && playerByIdMap.has(targetImpactId)) {
        return playerByIdMap.get(targetImpactId) || null;
      }
    }

    // 4. Tactical selection from eligible bench players
    const eligibleBench = xiOverseasCount >= 4
      ? benchPlayers.filter((p) => !isPlayerOverseas(p.nationality))
      : benchPlayers;

    if (eligibleBench.length === 0) return benchPlayers[0] || null;

    if (tacticalMode === 'bowling') {
      return (
        eligibleBench.find((p) => (p.role || '').toLowerCase().includes('bowl')) ||
        eligibleBench.find((p) => (p.role || '').toLowerCase().includes('all')) ||
        eligibleBench[0]
      );
    } else {
      return (
        eligibleBench.find((p) => (p.role || '').toLowerCase().includes('bat')) ||
        eligibleBench.find((p) => (p.role || '').toLowerCase().includes('all')) ||
        eligibleBench.find((p) => (p.role || '').toLowerCase().includes('keeper')) ||
        eligibleBench[0]
      );
    }
  }, [
    customImpactPlayerId,
    formationMode,
    lastMatchData,
    persistedConfig,
    canonicalSeed,
    playerByIdMap,
    benchPlayers,
    xiOverseasCount,
    tacticalMode,
  ]);

  // Handle Admin Saving Probable XI to Cloudflare KV & Backend
  const handleSaveProbable11 = async () => {
    setIsSaving(true);
    setSaveStatus(null);
    try {
      const playerIds = playing11.map((slot) => slot.player?.id).filter(Boolean) as string[];
      const impactPlayerId = impactPlayer?.id || '';
      const token =
        typeof window !== 'undefined'
          ? localStorage.getItem('adminToken') || localStorage.getItem('token')
          : null;

      const payload = {
        teamId: metaTeam?.id || resolvedTeamKey,
        shortName: metaTeam?.shortName || 'IPL',
        teamName: metaTeam?.name || 'Franchise',
        playerIds,
        impactPlayerId,
        tacticalNotes: persistedConfig.tacticalNotes || canonicalSeed.tacticalNotes || '',
        updatedBy: 'Admin',
      };

      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      // Save via Next.js API & Cloudflare Pages Function
      const res = await fetch('/api/teams/probable-11', {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const result = await res.json();
        setPersistedConfig(result.data || payload);
        setSaveStatus('success');
        setTimeout(() => setSaveStatus(null), 3500);
      } else {
        setSaveStatus('error');
      }
    } catch (e) {
      console.error('Failed to save probable 11:', e);
      setSaveStatus('error');
    } finally {
      setIsSaving(false);
    }
  };

  // Handle Resetting to Canonical Seed
  const handleResetToCanonical = () => {
    setCustomSlotPlayerIds({});
    setCustomImpactPlayerId(null);
    setPersistedConfig(canonicalSeed);
  };

  // Slot Renderer
  const renderSlot = (slot: { pos: string; label: string; roleHint: string; player?: Player }, slotIndex: number, colorClass: string) => {
    const isOverseas = slot.player ? isPlayerOverseas(slot.player.nationality) : false;

    return (
      <div
        key={slot.pos}
        className={`group p-3 rounded-2xl border text-center transition-all flex flex-col items-center justify-between relative overflow-hidden ${
          slot.player
            ? 'bg-slate-900/80 border-white/10 hover:border-[#f2d39a] hover:-translate-y-1 shadow-lg'
            : 'border-dashed border-white/10 bg-slate-950/40'
        }`}
      >
        {/* Top Position Tag + Swap Trigger */}
        <div className="w-full flex items-center justify-between text-[10px] font-black">
          <span className={colorClass}>#{slot.pos} · {slot.label}</span>
          {slot.player && benchPlayers.length > 0 && formationMode === 'probable' && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setSwappingSlotIndex(slotIndex);
              }}
              className="opacity-0 group-hover:opacity-100 p-1 rounded-md bg-white/10 hover:bg-white/20 text-white/80 transition-all"
              title="Swap with bench player"
            >
              <ArrowRightLeft className="w-2.5 h-2.5" />
            </button>
          )}
        </div>

        {/* Player Avatar */}
        <div
          onClick={() => slot.player && onViewPlayer(slot.player)}
          className="my-2 cursor-pointer transition-transform hover:scale-105"
        >
          {slot.player ? (
            <PlayerMonogramAvatar
              name={slot.player.name}
              teamShortName={metaTeam?.shortName}
              size="sm"
            />
          ) : (
            <div className="h-8 w-8 rounded-lg border border-dashed border-white/20 flex items-center justify-center text-white/30 text-xs">
              +
            </div>
          )}
        </div>

        {/* Player Name & Badges */}
        <div
          onClick={() => slot.player && onViewPlayer(slot.player)}
          className="w-full cursor-pointer"
        >
          <div className="text-xs sm:text-sm font-black text-white truncate max-w-full hover:text-[#f2d39a] transition-colors">
            {slot.player ? slot.player.name : 'Slot Open'}
          </div>

          {slot.player && (
            <div className="text-[10px] text-white/60 mt-0.5 truncate flex items-center justify-center gap-1.5">
              <span>{slot.player.role}</span>
              {isOverseas && (
                <span className="text-sky-300 font-bold bg-sky-500/20 px-1 py-0.2 rounded text-[9px]">
                  ✈️ OS
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    );
  };

  const handleShareXILink = async () => {
    if (typeof window === 'undefined') return;
    const shortLower = (metaTeam?.shortName || selectedTeamId || 'rcb').toLowerCase();
    const shareUrl = `${window.location.origin}/teams/${encodeURIComponent(shortLower)}?tab=tactics`;
    const ok = await copyTextToClipboard(shareUrl);
    if (ok) {
      setCopiedXILink(true);
      setTimeout(() => setCopiedXILink(false), 2000);
    }
  };

  const handleDownloadXICard = () => {
    const shortName = metaTeam?.shortName || 'IPL';
    const teamName = metaTeam?.name || 'IPL Franchise';
    const modeLabel =
      formationMode === 'last-match' && lastMatchData
        ? `Previous Match XI vs ${lastMatchData.opponentName}`
        : 'Projected Playing XI · IPL 2027';

    downloadPlayingXISummaryImage({
      teamName,
      teamShortName: shortName,
      primaryColor: metaTeam?.primaryColor,
      secondaryColor: metaTeam?.secondaryColor,
      modeLabel,
      playing11,
      impactPlayer,
      overseasCount: xiOverseasCount,
    });
  };

  return (
    <div className="rounded-3xl border border-white/10 bg-gradient-to-b from-slate-900 via-slate-950 to-slate-900 p-6 shadow-2xl relative overflow-hidden space-y-6">
      {/* Pitch Header & Mode Toggles */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="px-2.5 py-0.5 rounded-lg text-xs font-black text-white shadow"
              style={{ backgroundColor: metaTeam?.primaryColor || '#dc2626' }}
            >
              {metaTeam?.shortName || (isPool ? 'RAPP' : 'IPL')}
            </span>

            <h3 className="text-lg font-black text-white tracking-tight">
              {metaTeam?.name || (isPool ? '2027 Auction Standby Pool' : 'Franchise')} ·{' '}
              {formationMode === 'last-match' ? 'Official Previous Match XI' : 'Projected Playing XI'}
            </h3>

            {/* In-Season / Pre-Season Status Pill */}
            {formationMode === 'last-match' && lastMatchData ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-300 border border-amber-500/30">
                <History className="w-3 h-3" />
                vs {lastMatchData.opponentName}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#f2d39a]/10 text-[#f2d39a] border border-[#f2d39a]/30">
                <Sparkles className="w-3 h-3" />
                TATA IPL 2027 Probable XI
              </span>
            )}
          </div>

          <p className="text-xs text-white/50 mt-1">
            {formationMode === 'last-match'
              ? `Official 11 players fielded in the previous fixture with BCCI 4-overseas limit compliance.`
              : `Authoritative tactical pitch formation strictly enforcing BCCI 4-Overseas Cap and dual Impact Player strategies.`}
          </p>
        </div>

        {/* Controls: Mode Switcher & Admin Actions */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Dual State Toggle: Previous Match XI vs Next Match Probable XI */}
          {hasLastMatchXI && (
            <div className="inline-flex p-1 rounded-xl bg-slate-950/80 border border-white/10 shadow-inner">
              <button
                type="button"
                onClick={() => setFormationMode('last-match')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-black transition-all ${
                  formationMode === 'last-match'
                    ? 'bg-amber-500 text-slate-950 shadow-md'
                    : 'text-white/60 hover:text-white'
                }`}
              >
                <Zap className="w-3.5 h-3.5" />
                <span>Last Match XI</span>
              </button>
              <button
                type="button"
                onClick={() => setFormationMode('probable')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-black transition-all ${
                  formationMode === 'probable'
                    ? 'bg-[#f2d39a] text-slate-950 shadow-md'
                    : 'text-white/60 hover:text-white'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Probable XI</span>
              </button>
            </div>
          )}

          {/* Admin Persistence Controls */}
          {isAdmin && formationMode === 'probable' && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleSaveProbable11}
                disabled={isSaving}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black transition-all shadow-lg ${
                  saveStatus === 'success'
                    ? 'bg-emerald-500 text-white'
                    : saveStatus === 'error'
                    ? 'bg-red-500 text-white'
                    : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                }`}
                title="Save current lineup to Cloudflare KV"
              >
                {saveStatus === 'success' ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Saved to KV!</span>
                  </>
                ) : (
                  <>
                    <Save className="w-3.5 h-3.5" />
                    <span>{isSaving ? 'Saving...' : 'Save Probable XI'}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleResetToCanonical}
                className="flex items-center gap-1 p-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-white/60 hover:text-white text-xs border border-white/10 transition-all"
                title="Reset to official 2027 canonical seed"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Share & Compliance Chips */}
          <div className="flex flex-wrap items-center gap-1.5">
            {!isAll && !isPool && (
              <>
                <button
                  type="button"
                  onClick={handleShareXILink}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                    copiedXILink
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                      : 'bg-white/5 hover:bg-white/10 text-white/80 hover:text-white border-white/10'
                  }`}
                  title="Copy direct link to this Playing XI & Tactics tab"
                >
                  {copiedXILink ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Link Copied</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="w-3.5 h-3.5 text-sky-400" />
                      <span>Share XI Link</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadXICard}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-white/80 hover:text-white transition-all cursor-pointer"
                  title="Download a clean Playing XI summary image"
                >
                  <Download className="w-3.5 h-3.5 text-[#f2d39a]" />
                  <span>Download XI Card</span>
                </button>
              </>
            )}

            <div
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold ${
                isOverseasCompliant
                  ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                  : 'bg-red-500/20 text-red-300 border-red-500/50 animate-pulse'
              }`}
            >
              <Plane className="w-3.5 h-3.5" />
              <span>✈️ {xiOverseasCount} / 4 Overseas</span>
              {isOverseasCompliant ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 ml-1" />
              ) : (
                <AlertTriangle className="w-3.5 h-3.5 text-red-400 ml-1" />
              )}
            </div>

            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-xs font-bold text-white/80">
              <span>🇮🇳 {11 - xiOverseasCount} / 7 Domestic</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Pitch Formation */}
      <div className="max-w-4xl mx-auto space-y-6 relative z-10">
        {/* Top Order Row (1-3) */}
        <div className="text-center">
          <span className="text-[10px] font-black uppercase tracking-wider text-emerald-400 bg-emerald-950/60 px-3 py-1 rounded-full border border-emerald-500/30">
            🏏 Top Order (1 - 3)
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3">
            {playing11.slice(0, 3).map((slot, idx) => renderSlot(slot, idx, 'text-[#f2d39a]'))}
          </div>
        </div>

        {/* Middle Order & All-Rounders Row (4-7) */}
        <div className="text-center">
          <span className="text-[10px] font-black uppercase tracking-wider text-sky-400 bg-sky-950/60 px-3 py-1 rounded-full border border-sky-500/30">
            ⚡ Middle Order & All-Rounders (4 - 7)
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3">
            {playing11.slice(3, 7).map((slot, idx) => renderSlot(slot, idx + 3, 'text-[#a8e9ef]'))}
          </div>
        </div>

        {/* Bowling Unit Row (8-11) */}
        <div className="text-center">
          <span className="text-[10px] font-black uppercase tracking-wider text-amber-400 bg-amber-950/60 px-3 py-1 rounded-full border border-amber-500/30">
            🎯 Bowling Unit & Pace Attack (8 - 11)
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3">
            {playing11.slice(7, 11).map((slot, idx) => renderSlot(slot, idx + 7, 'text-amber-300'))}
          </div>
        </div>

        {/* 12th MAN: OFFICIAL BCCI IMPACT PLAYER MODULE */}
        <div className="rounded-2xl border border-[#f2d39a]/30 bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 p-4 shadow-xl space-y-3">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-white/10 pb-2.5">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-[#f2d39a]/20 text-[#f2d39a]">
                <Zap className="w-4 h-4" />
              </span>
              <div>
                <h4 className="text-xs font-black uppercase tracking-wider text-[#f2d39a]">
                  BCCI Official Impact Player (12th Man)
                </h4>
                <p className="text-[11px] text-white/50">
                  Tactical substitute activated mid-innings based on match situation
                </p>
              </div>
            </div>

            {/* Tactical Mode Toggle (Only when in probable mode) */}
            {formationMode === 'probable' && (
              <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-950 border border-white/10">
                <button
                  type="button"
                  onClick={() => setTacticalMode('bowling')}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-black transition-all ${
                    tacticalMode === 'bowling'
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                      : 'text-white/50 hover:text-white'
                  }`}
                >
                  🎯 Bowling Setup
                </button>
                <button
                  type="button"
                  onClick={() => setTacticalMode('batting')}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-black transition-all ${
                    tacticalMode === 'batting'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : 'text-white/50 hover:text-white'
                  }`}
                >
                  🏏 Batting Setup
                </button>
              </div>
            )}
          </div>

          {/* Impact Player Display Card */}
          {impactPlayer ? (
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3 rounded-xl bg-slate-900/80 border border-white/10">
              <div
                onClick={() => onViewPlayer(impactPlayer)}
                className="flex items-center gap-3 cursor-pointer group"
              >
                <PlayerMonogramAvatar
                  name={impactPlayer.name}
                  teamShortName={metaTeam?.shortName}
                  size="md"
                />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-black text-white group-hover:text-[#f2d39a] transition-colors">
                      {impactPlayer.name}
                    </span>
                    {impactPlayer.nationality && (
                      <FlagImage nationality={impactPlayer.nationality} size="sm" />
                    )}
                    {isPlayerOverseas(impactPlayer.nationality) ? (
                      <span className="text-[9px] font-bold text-sky-300 bg-sky-500/20 px-1.5 py-0.5 rounded border border-sky-500/30">
                        ✈️ Overseas Impact
                      </span>
                    ) : (
                      <span className="text-[9px] font-bold text-emerald-300 bg-emerald-500/20 px-1.5 py-0.5 rounded border border-emerald-500/30">
                        🇮🇳 Domestic Impact
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-white/60 mt-0.5">
                    {impactPlayer.role} · #{impactPlayer.jerseyNumber || '—'} ·{' '}
                    {tacticalMode === 'bowling' ? 'Pace/Spin Enforcer' : 'Power Surge Finisher'}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {benchPlayers.length > 0 && formationMode === 'probable' && (
                  <button
                    type="button"
                    onClick={() => setIsSwappingImpact(true)}
                    className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white/80 text-xs font-bold transition-all flex items-center gap-1"
                    title="Change Impact Player"
                  >
                    <ArrowRightLeft className="w-3 h-3" />
                    <span className="text-[10px]">Change</span>
                  </button>
                )}

                <div className="text-[10px] text-white/50 bg-black/40 px-3 py-1.5 rounded-lg border border-white/5 max-w-xs">
                  {xiOverseasCount >= 4 ? (
                    <span>
                      ℹ️ <strong>BCCI Rule:</strong> Starting XI has 4 Overseas; Impact Sub <strong>must</strong> be Indian.
                    </span>
                  ) : (
                    <span>
                      ℹ️ <strong>BCCI Rule:</strong> Overseas slot available; Overseas Impact Sub eligible.
                    </span>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="p-3 text-center text-xs text-white/40">
              No bench players available for Impact Player assignment.
            </div>
          )}
        </div>

        {/* Bench Depth Tray */}
        {benchPlayers.length > 0 && (
          <div className="rounded-2xl border border-white/10 bg-slate-950/70 p-4 space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-white/70">
              <span className="flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-white/50" />
                Remaining Bench Depth ({benchPlayers.length} Players)
              </span>
              <span className="text-[11px] text-white/40">Click any bench player to view profile dossier</span>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              {benchPlayers.map((bp) => {
                const isOS = isPlayerOverseas(bp.nationality);
                return (
                  <button
                    key={bp.id}
                    type="button"
                    onClick={() => onViewPlayer(bp)}
                    className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-slate-900 border border-white/10 hover:border-white/30 text-white text-xs font-bold transition-all hover:-translate-y-0.5"
                  >
                    <PlayerMonogramAvatar
                      name={bp.name}
                      teamShortName={metaTeam?.shortName}
                      size="xs"
                    />
                    <span>{bp.name}</span>
                    <span className="text-[10px] text-white/40 font-normal">({bp.role})</span>
                    {isOS && <span className="text-[9px] text-sky-400">✈️</span>}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Manual Slot Swap Modal */}
      {swappingSlotIndex !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-fade-in">
          <div className="w-full max-w-md bg-slate-950 border border-white/10 rounded-2xl p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="text-sm font-black text-white">
                Swap Position #{playing11[swappingSlotIndex]?.pos} ({playing11[swappingSlotIndex]?.label})
              </div>
              <button
                type="button"
                onClick={() => setSwappingSlotIndex(null)}
                className="text-white/50 hover:text-white text-xs font-bold"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-white/60">
              Select a player from the squad bench to take this slot in the tactical Playing XI:
            </p>

            <div className="max-h-60 overflow-y-auto space-y-1.5">
              {benchPlayers.map((benchPlayer) => {
                const isOS = isPlayerOverseas(benchPlayer.nationality);
                return (
                  <button
                    key={benchPlayer.id}
                    type="button"
                    onClick={() => {
                      setCustomSlotPlayerIds((prev) => ({
                        ...prev,
                        [swappingSlotIndex]: benchPlayer.id,
                      }));
                      setSwappingSlotIndex(null);
                    }}
                    className="w-full flex items-center justify-between p-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-left transition-all"
                  >
                    <div className="flex items-center gap-2.5">
                      <PlayerMonogramAvatar
                        name={benchPlayer.name}
                        teamShortName={metaTeam?.shortName}
                        size="xs"
                      />
                      <div>
                        <div className="text-xs font-bold text-white">{benchPlayer.name}</div>
                        <div className="text-[10px] text-white/50">{benchPlayer.role}</div>
                      </div>
                    </div>
                    {isOS && <span className="text-[10px] text-sky-400 font-bold">✈️ Overseas</span>}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Manual Impact Player Swap Modal */}
      {isSwappingImpact && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-fade-in">
          <div className="w-full max-w-md bg-slate-950 border border-white/10 rounded-2xl p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="text-sm font-black text-white">Select BCCI Impact Player (12th Man)</div>
              <button
                type="button"
                onClick={() => setIsSwappingImpact(false)}
                className="text-white/50 hover:text-white text-xs font-bold"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-white/60">
              Choose an eligible bench substitute. Note: If XI already has 4 Overseas players, the Impact Player must be an Indian domestic.
            </p>

            <div className="max-h-60 overflow-y-auto space-y-1.5">
              {benchPlayers.map((benchPlayer) => {
                const isOS = isPlayerOverseas(benchPlayer.nationality);
                const disabled = xiOverseasCount >= 4 && isOS;
                return (
                  <button
                    key={benchPlayer.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                      setCustomImpactPlayerId(benchPlayer.id);
                      setIsSwappingImpact(false);
                    }}
                    className={`w-full flex items-center justify-between p-2.5 rounded-xl border text-left transition-all ${
                      disabled
                        ? 'opacity-40 cursor-not-allowed bg-slate-950 border-white/5'
                        : 'bg-slate-900 hover:bg-slate-800 border-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <PlayerMonogramAvatar
                        name={benchPlayer.name}
                        teamShortName={metaTeam?.shortName}
                        size="xs"
                      />
                      <div>
                        <div className="text-xs font-bold text-white">{benchPlayer.name}</div>
                        <div className="text-[10px] text-white/50">{benchPlayer.role}</div>
                      </div>
                    </div>
                    {isOS ? (
                      <span className="text-[10px] text-sky-400 font-bold">
                        ✈️ {disabled ? 'Cap Exceeded' : 'Overseas'}
                      </span>
                    ) : (
                      <span className="text-[10px] text-emerald-400 font-bold">🇮🇳 Domestic</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
