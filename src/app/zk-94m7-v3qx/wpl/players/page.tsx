'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Search, Plus, RefreshCw, Trash2, Edit2, Shield, Download,
  ExternalLink, Link2Off, Sparkles, User, Check, X, ChevronDown, ChevronUp, BarChart2, RotateCcw
} from 'lucide-react';
import { adminFetchWithCsrfRetry } from '@/lib/admin/csrf';
import { getCricbuzzProfileUrl } from '@/lib/admin/cricbuzzLink';
import WplPlayersExportStudio from '@/components/admin/wpl/WplPlayersExportStudio';

interface Player {
  id: string;
  name: string;
  role: string;
  allrounderType?: string;
  teamId: string;
  team: string;
  league: string;
  isCaptain?: boolean;
  nationality: string;
  battingStyle: string;
  bowlingStyle: string;
  jerseyNumber?: string;
  age?: number | string;
  dateOfBirth?: string;
  squadStatus?: string;
  cricbuzzId?: string;
  cricbuzzUrl?: string;
  updatedAt?: string;
  careerStats?: {
    batting?: Record<string, any>;
    bowling?: Record<string, any>;
  };
  auction?: {
    fee?: string;
    type?: string;
  };
}

const WPL_TEAMS = [
  { id: '14', slug: 'rcb-w', name: 'Royal Challengers Bengaluru', short: 'RCB-W', color: 'from-red-600/30 via-red-950/40 to-slate-950', border: 'border-red-500/40', badge: 'bg-red-500/20 text-red-300' },
  { id: '13', slug: 'mi-w', name: 'Mumbai Indians', short: 'MI-W', color: 'from-blue-600/30 via-blue-950/40 to-slate-950', border: 'border-blue-500/40', badge: 'bg-blue-500/20 text-blue-300' },
  { id: '11', slug: 'dc-w', name: 'Delhi Capitals', short: 'DC-W', color: 'from-indigo-600/30 via-indigo-950/40 to-slate-950', border: 'border-indigo-500/40', badge: 'bg-indigo-500/20 text-indigo-300' },
  { id: '12', slug: 'gg', name: 'Gujarat Giants', short: 'GG', color: 'from-amber-600/30 via-amber-950/40 to-slate-950', border: 'border-amber-500/40', badge: 'bg-amber-500/20 text-amber-300' },
  { id: '15', slug: 'upw', name: 'UP Warriorz', short: 'UPW', color: 'from-yellow-500/30 via-purple-950/40 to-slate-950', border: 'border-yellow-500/40', badge: 'bg-yellow-500/20 text-yellow-300' }
];

function playerMatchesTeam(player: Player, team: typeof WPL_TEAMS[0]): boolean {
  const pId = String(player.id || '').toLowerCase();
  const pTeamId = String(player.teamId || '').toLowerCase().trim();
  const pTeam = String(player.team || '').toLowerCase().trim();

  if (team.slug === 'rcb-w' && (pId.includes('wpl_rcb') || pId.includes('wpl-rcb'))) return true;
  if (team.slug === 'mi-w' && (pId.includes('wpl_mi') || pId.includes('wpl-mi'))) return true;
  if (team.slug === 'dc-w' && (pId.includes('wpl_dc') || pId.includes('wpl-dc'))) return true;
  if (team.slug === 'gg' && (pId.includes('wpl_gg') || pId.includes('wpl-gg'))) return true;
  if (team.slug === 'upw' && (pId.includes('wpl_upw') || pId.includes('wpl-upw'))) return true;

  if (pTeamId === team.id || pTeamId === team.slug) return true;
  if (pTeam === team.name.toLowerCase() || pTeam === team.short.toLowerCase()) return true;

  return false;
}

export default function WplPlayersCleanOpsPage() {
  const [players, setPlayers] = useState<Player[]>([]);
  const [selectedTeamId, setSelectedTeamId] = useState<string>('14');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRealigning, setIsRealigning] = useState<boolean>(false);
  const [expandedStatsPlayerId, setExpandedStatsPlayerId] = useState<string | null>(null);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingPlayer, setEditingPlayer] = useState<Player | null>(null);
  const [cricbuzzUrlInput, setCricbuzzUrlInput] = useState<string>('');
  const [isScraping, setIsScraping] = useState<boolean>(false);
  const [scrapeError, setScrapeError] = useState<string | null>(null);
  const [scrapeSuccess, setScrapeSuccess] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [activeModalTab, setActiveModalTab] = useState<'profile' | 'stats'>('profile');

  const WPL_PLAYERS_STORAGE_KEY = 'sportsup99_wpl_players_v2';

  // Form State
  const [formData, setFormData] = useState<Partial<Player>>({
    name: '',
    role: 'All-rounder',
    allrounderType: 'Batting Allrounder',
    teamId: '14',
    team: 'Royal Challengers Bengaluru',
    league: 'wpl',
    nationality: 'India',
    battingStyle: 'Right-hand bat',
    bowlingStyle: 'Right-arm medium-fast',
    jerseyNumber: 'N/A',
    age: 25,
    dateOfBirth: '',
    squadStatus: 'Active Squad',
    cricbuzzUrl: '',
    auction: { fee: '₹50 Lakh' },
    careerStats: { batting: {}, bowling: {} }
  });

  const loadPlayers = async () => {
    setIsLoading(true);
    try {
      // 1. Load from localStorage first to prevent UI flash and preserve offline / edge data
      let localPlayers: Player[] = [];
      if (typeof window !== 'undefined') {
        try {
          const cached = localStorage.getItem(WPL_PLAYERS_STORAGE_KEY) || localStorage.getItem('sportsup99_wpl_players_v1');
          if (cached) {
            const parsed = JSON.parse(cached);
            if (Array.isArray(parsed) && parsed.length > 0) {
              localPlayers = parsed;
              setPlayers(localPlayers);
            }
          }
        } catch (e) {}
      }

      // 2. Fetch fresh from server with cache-busting
      const res = await fetch(`/api/players?league=wpl&_t=${Date.now()}`, {
        cache: 'no-store',
        headers: { 'Cache-Control': 'no-cache, no-store' }
      });

      if (res.ok) {
        const remoteData = await res.json();
        if (Array.isArray(remoteData) && remoteData.length > 0) {
          // Merge remote data with local enhancements cleanly using updatedAt and richer stats
          const merged = remoteData.map((remoteP: Player) => {
            const localP = localPlayers.find((lp) =>
              String(lp.id) === String(remoteP.id) ||
              (lp.name && remoteP.name && lp.name.trim().toLowerCase() === remoteP.name.trim().toLowerCase())
            );
            if (!localP) return remoteP;

            const localBatKeys = Object.keys(localP.careerStats?.batting || {});
            const localBowlKeys = Object.keys(localP.careerStats?.bowling || {});
            const localTotal = localBatKeys.length + localBowlKeys.length;

            const remoteBatKeys = Object.keys(remoteP.careerStats?.batting || {});
            const remoteBowlKeys = Object.keys(remoteP.careerStats?.bowling || {});
            const remoteTotal = remoteBatKeys.length + remoteBowlKeys.length;

            const localTs = localP.updatedAt ? Date.parse(localP.updatedAt) : 0;
            const remoteTs = remoteP.updatedAt ? Date.parse(remoteP.updatedAt) : 0;
            const localIsStrictlyNewer = Boolean(localTs && localTs > remoteTs);

            const careerStats = (localIsStrictlyNewer && localTotal > 0) || (remoteTotal === 0 && localTotal > 0)
              ? localP.careerStats
              : (remoteTotal > 0 ? remoteP.careerStats : (localP.careerStats || { batting: {}, bowling: {} }));

            const base = localIsStrictlyNewer ? remoteP : localP;
            const head = localIsStrictlyNewer ? localP : remoteP;

            return {
              ...base,
              ...head,
              careerStats,
              cricbuzzUrl: head.cricbuzzUrl || base.cricbuzzUrl || '',
              cricbuzzId: head.cricbuzzId || base.cricbuzzId || '',
              stats: {
                ...((base as any).stats || {}),
                ...((head as any).stats || {})
              }
            };
          });

          // Retain any locally added squad additions
          const remoteIds = new Set(remoteData.map((p: any) => String(p.id)));
          const extraLocal = localPlayers.filter((lp) =>
            !remoteIds.has(String(lp.id)) &&
            !remoteData.some(rp => rp.name && lp.name && rp.name.trim().toLowerCase() === lp.name.trim().toLowerCase())
          );
          const finalPlayers = [...merged, ...extraLocal];

          setPlayers(finalPlayers);
          if (typeof window !== 'undefined') {
            try {
              localStorage.setItem(WPL_PLAYERS_STORAGE_KEY, JSON.stringify(finalPlayers));
              localStorage.setItem('sportsup99_wpl_players_v1', JSON.stringify(finalPlayers));
            } catch (e) {}
          }
        }
      }
    } catch (e) {
      console.error('Failed to load squad records', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadPlayers();
  }, []);

  const [showExportStudio, setShowExportStudio] = useState(false);

  const handleRealignSquads = async () => {
    if (!confirm('This will synchronize all 5 WPL franchise squads to their authentic official rosters. Continue?')) return;
    setIsRealigning(true);
    try {
      if (typeof window !== 'undefined') {
        localStorage.removeItem(WPL_PLAYERS_STORAGE_KEY);
      }
      const res = await adminFetchWithCsrfRetry('/api/players?league=wpl', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'realign', league: 'wpl' })
      });
      const payload = await res.json();
      if (payload.success && Array.isArray(payload.players)) {
        setPlayers(payload.players);
        if (typeof window !== 'undefined') {
          localStorage.setItem(WPL_PLAYERS_STORAGE_KEY, JSON.stringify(payload.players));
        }
        alert('✓ Squads successfully re-aligned to official franchise rosters!');
      } else {
        await loadPlayers();
      }
    } catch (e: any) {
      alert('Error realigning squads: ' + e.message);
    } finally {
      setIsRealigning(false);
    }
  };

  const activeTeam = useMemo(() => {
    return WPL_TEAMS.find((t) => t.id === selectedTeamId) || WPL_TEAMS[0];
  }, [selectedTeamId]);

  const teamPlayers = useMemo(() => {
    return players.filter((p) => {
      const belongs = playerMatchesTeam(p, activeTeam);
      if (!belongs) return false;

      const matchesSearch = !searchQuery || p.name.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesRole = roleFilter === 'ALL' || p.role.toLowerCase() === roleFilter.toLowerCase();
      return matchesSearch && matchesRole;
    });
  }, [players, activeTeam, searchQuery, roleFilter]);

  const handleOpenAddPlayer = () => {
    setEditingPlayer(null);
    setCricbuzzUrlInput('');
    setScrapeError(null);
    setScrapeSuccess(null);
    setSaveError(null);
    setActiveModalTab('profile');
    setFormData({
      name: '',
      role: 'All-rounder',
      allrounderType: 'Batting Allrounder',
      teamId: activeTeam.id,
      team: activeTeam.name,
      league: 'wpl',
      nationality: 'India',
      battingStyle: 'Right-hand bat',
      bowlingStyle: 'Right-arm medium-fast',
      jerseyNumber: 'N/A',
      age: 25,
      dateOfBirth: '',
      squadStatus: 'Active Squad',
      cricbuzzUrl: '',
      auction: { fee: '₹50 Lakh' },
      careerStats: { batting: {}, bowling: {} }
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (p: Player) => {
    // Look up freshest record from state
    const current = players.find((pl) =>
      String(pl.id) === String(p.id) ||
      (pl.name && p.name && pl.name.trim().toLowerCase() === p.name.trim().toLowerCase())
    ) || p;

    setEditingPlayer(current);
    let initialUrl = current.cricbuzzUrl || '';
    let initialId = current.cricbuzzId || '';
    if (current.name?.toLowerCase().includes('perry') && (initialUrl.includes('8734') || initialId === '8734' || !initialUrl)) {
      initialUrl = 'https://www.cricbuzz.com/profiles/9115/ellyse-perry';
      initialId = '9115';
    } else if (current.name?.toLowerCase().includes('mandhana') && (!initialUrl || !initialId)) {
      initialUrl = 'https://www.cricbuzz.com/profiles/10012/smriti-mandhana';
      initialId = '10012';
    }
    setCricbuzzUrlInput(initialUrl);
    setScrapeError(null);
    setScrapeSuccess(null);
    setSaveError(null);
    setActiveModalTab('profile');

    // Retrieve best careerStats from state or localStorage
    let careerStats = current.careerStats || { batting: {}, bowling: {} };
    const hasCareer = Object.keys(careerStats.batting || {}).length > 0 || Object.keys(careerStats.bowling || {}).length > 0;
    if (!hasCareer && typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem(WPL_PLAYERS_STORAGE_KEY) || localStorage.getItem('sportsup99_wpl_players_v1');
        if (raw) {
          const list = JSON.parse(raw);
          const cachedP = (Array.isArray(list) ? list : []).find((lp: any) =>
            String(lp.id) === String(current.id) ||
            (lp.name && current.name && lp.name.trim().toLowerCase() === current.name.trim().toLowerCase())
          );
          if (cachedP?.careerStats && (Object.keys(cachedP.careerStats.batting || {}).length > 0 || Object.keys(cachedP.careerStats.bowling || {}).length > 0)) {
            careerStats = cachedP.careerStats;
          }
        }
      } catch (e) {}
    }

    setFormData({
      ...current,
      careerStats,
      cricbuzzUrl: initialUrl,
      cricbuzzId: initialId,
      teamId: current.teamId || activeTeam.id,
      team: current.team || activeTeam.name
    });
    setIsModalOpen(true);
  };

  const handleFetchCricbuzzData = async () => {
    let rawUrl = cricbuzzUrlInput.trim();
    if (!rawUrl) {
      setScrapeError('Please enter a valid Cricbuzz profile URL, ID, or player name');
      return;
    }

    if (rawUrl.includes('8734/ellyse-perry') || (editingPlayer?.name?.toLowerCase().includes('perry') && rawUrl.includes('8734'))) {
      rawUrl = 'https://www.cricbuzz.com/profiles/9115/ellyse-perry';
      setCricbuzzUrlInput(rawUrl);
    }

    setIsScraping(true);
    setScrapeError(null);
    setScrapeSuccess(null);

    try {
      const res = await adminFetchWithCsrfRetry('/api/admin/scrape-cricbuzz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: rawUrl })
      });

      const text = await res.text();
      let payload: any = {};
      try {
        payload = JSON.parse(text);
      } catch (parseErr) {
        throw new Error('Invalid response from scraper');
      }

      if (!res.ok || !payload.success) {
        throw new Error(payload.error || 'Scrape failed');
      }

      const bio = payload.bio || {};
      const stats = payload.data || { batting: {}, bowling: {} };

      const batCount = Object.keys(stats.batting || {}).filter(k => ['Test', 'ODI', 'T20', 'WPL'].includes(k)).length;
      const bowlCount = Object.keys(stats.bowling || {}).filter(k => ['Test', 'ODI', 'T20', 'WPL'].includes(k)).length;
      const hasNewStats = Object.keys(stats.batting || {}).length > 0 || Object.keys(stats.bowling || {}).length > 0;

      if (!hasNewStats && !bio.name && !bio.dateOfBirth) {
        throw new Error('Could not extract valid profile details or stats from Cricbuzz. Please check the profile URL or player name.');
      }

      setFormData((prev) => {
        const nextRole = bio.role || prev.role || 'All-rounder';
        return {
          ...prev,
          cricbuzzUrl: payload.sourceUrl || rawUrl,
          cricbuzzId: payload.profileId || prev.cricbuzzId || '',
          name: bio.name || prev.name || '',
          dateOfBirth: bio.dateOfBirth || prev.dateOfBirth || '',
          age: bio.age ? Number(bio.age) : (prev.age || 25),
          nationality: bio.nationality || prev.nationality || 'India',
          role: nextRole,
          allrounderType: nextRole === 'All-rounder'
            ? (bio.allrounderType || prev.allrounderType || 'Batting Allrounder')
            : '',
          battingStyle: bio.battingStyle || prev.battingStyle || 'Right-hand bat',
          bowlingStyle: bio.bowlingStyle || prev.bowlingStyle || 'Right-arm medium-fast',
          careerStats: hasNewStats
            ? { batting: stats.batting || {}, bowling: stats.bowling || {} }
            : (prev.careerStats || { batting: {}, bowling: {} })
        };
      });

      if (payload.sourceUrl) {
        setCricbuzzUrlInput(payload.sourceUrl);
      }

      setScrapeSuccess(`✓ Successfully fetched ${bio.name || 'player'}: ${bio.nationality || '—'}, ${bio.role || '—'}, DOB: ${bio.dateOfBirth || '—'}, Stats (${batCount} Batting, ${bowlCount} Bowling formats)!`);
    } catch (err: any) {
      setScrapeError(err.message || 'Error communicating with Cricbuzz scraper');
    } finally {
      setIsScraping(false);
    }
  };

  const handleSavePlayer = async () => {
    if (!formData.name) {
      alert('Player name is required. Please paste a Cricbuzz URL or enter a name.');
      return;
    }

    setSaveError(null);
    const assignedTeam = WPL_TEAMS.find((t) => t.id === formData.teamId || t.slug === formData.teamId) || activeTeam;

    const wplBat = formData.careerStats?.batting?.['WPL'] || formData.careerStats?.batting?.['wpl'] || {};
    const wplBowl = formData.careerStats?.bowling?.['WPL'] || formData.careerStats?.bowling?.['wpl'] || {};
    const hasWplBat = wplBat.Mat !== undefined || wplBat.Runs !== undefined;
    const hasWplBowl = wplBowl.Mat !== undefined || wplBowl.Wkts !== undefined;

    const prevStats: any = {
      ...(editingPlayer as any)?.stats,
      ...(formData as any)?.stats,
    };
    const numOrPrev = (val: any, fallback: number) => {
      const n = Number(val);
      return val !== undefined && val !== '' && !Number.isNaN(n) ? n : fallback;
    };

    const computedStats = {
      ...prevStats,
      matches: hasWplBat || hasWplBowl
        ? numOrPrev(wplBat.Mat ?? wplBat.Matches ?? wplBowl.Mat, Number(prevStats.matches || 0))
        : Number(prevStats.matches || 0),
      runs: hasWplBat ? numOrPrev(wplBat.Runs, Number(prevStats.runs || 0)) : Number(prevStats.runs || 0),
      wickets: hasWplBowl ? numOrPrev(wplBowl.Wkts ?? wplBowl.Wickets, Number(prevStats.wickets || 0)) : Number(prevStats.wickets || 0),
      highest: hasWplBat ? numOrPrev(wplBat.HS, Number(prevStats.highest || 0)) : Number(prevStats.highest || 0),
      average: hasWplBat ? numOrPrev(wplBat.Avg, Number(prevStats.average || 0)) : Number(prevStats.average || 0),
      strikeRate: hasWplBat ? numOrPrev(wplBat.SR, Number(prevStats.strikeRate || 0)) : Number(prevStats.strikeRate || 0),
      economy: hasWplBowl ? numOrPrev(wplBowl.Econ ?? wplBowl.Eco, Number(prevStats.economy || 0)) : Number(prevStats.economy || 0),
      bestBowling: (hasWplBowl && wplBowl.BBI) ? wplBowl.BBI : (prevStats.bestBowling || '—'),
      fours: hasWplBat ? numOrPrev(wplBat['4s'], Number(prevStats.fours || 0)) : Number(prevStats.fours || 0),
      sixes: hasWplBat ? numOrPrev(wplBat['6s'], Number(prevStats.sixes || 0)) : Number(prevStats.sixes || 0),
      fifties: hasWplBat ? numOrPrev(wplBat['50'], Number(prevStats.fifties || 0)) : Number(prevStats.fifties || 0),
      hundreds: hasWplBat ? numOrPrev(wplBat['100'], Number(prevStats.hundreds || 0)) : Number(prevStats.hundreds || 0),
      ballsFaced: hasWplBat ? numOrPrev(wplBat.Balls ?? wplBat.BF, Number(prevStats.ballsFaced || 0)) : Number(prevStats.ballsFaced || 0),
      battingInnings: hasWplBat ? numOrPrev(wplBat.Inn, Number(prevStats.battingInnings || 0)) : Number(prevStats.battingInnings || 0),
      notOuts: hasWplBat ? numOrPrev(wplBat.NO, Number(prevStats.notOuts || 0)) : Number(prevStats.notOuts || 0),
    };

    const finalCareerStats = formData.careerStats && (
      Object.keys(formData.careerStats.batting || {}).length > 0 ||
      Object.keys(formData.careerStats.bowling || {}).length > 0
    ) ? formData.careerStats : ((editingPlayer as any)?.careerStats || { batting: {}, bowling: {} });

    const playerId = editingPlayer?.id || (`wpl_${assignedTeam.slug.replace('-w', '')}_${formData.name.toLowerCase().replace(/[^a-z0-9]/g, '_')}`);
    const resolvedCricbuzzId = formData.cricbuzzId || (formData.cricbuzzUrl?.match(/profiles\/(\d+)/)?.[1] || '');

    const payload: Player & { stats?: any } = {
      ...(editingPlayer || {}),
      id: playerId,
      name: formData.name.trim(),
      teamId: assignedTeam.id,
      team: assignedTeam.name,
      league: 'wpl',
      role: formData.role || 'All-rounder',
      allrounderType: formData.role === 'All-rounder'
        ? (formData.allrounderType || 'Batting Allrounder')
        : '',
      nationality: formData.nationality || 'India',
      battingStyle: formData.battingStyle || 'Right-hand bat',
      bowlingStyle: formData.bowlingStyle || 'Right-arm medium-fast',
      jerseyNumber: formData.jerseyNumber || 'N/A',
      age: formData.age ? Number(formData.age) : 25,
      dateOfBirth: formData.dateOfBirth || '',
      squadStatus: formData.squadStatus || 'Active Squad',
      cricbuzzUrl: formData.cricbuzzUrl || '',
      cricbuzzId: resolvedCricbuzzId,
      auction: formData.auction || { fee: '₹50 Lakh' },
      careerStats: finalCareerStats,
      stats: computedStats,
      updatedAt: new Date().toISOString()
    };

    const filterOutPlayer = (list: Player[], pId: string, pName: string) =>
      (Array.isArray(list) ? list : []).filter((p: any) =>
        String(p.id) !== String(pId) &&
        p.name?.trim().toLowerCase() !== pName.trim().toLowerCase()
      );

    // 1. Immediately update local state and localStorage cache
    setPlayers((prev) => [...filterOutPlayer(prev, payload.id, payload.name), payload]);

    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem(WPL_PLAYERS_STORAGE_KEY) || localStorage.getItem('sportsup99_wpl_players_v1');
        const list = raw ? JSON.parse(raw) : players;
        const updated = [...filterOutPlayer(list, payload.id, payload.name), payload];
        localStorage.setItem(WPL_PLAYERS_STORAGE_KEY, JSON.stringify(updated));
        localStorage.setItem('sportsup99_wpl_players_v1', JSON.stringify(updated));
      } catch (e) {}
    }

    // 2. Dispatch broadcast event for sync
    try {
      window.dispatchEvent(new CustomEvent('admin-data-updated', {
        detail: { type: 'player-updated', player: payload }
      }));
    } catch (e) {}

    // 3. Persist to backend API (Cloudflare KV)
    setIsSaving(true);
    try {
      const res = await adminFetchWithCsrfRetry('/api/players?league=wpl', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const resData = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(resData?.error || `Server returned HTTP ${res.status}`);
      }

      if (resData.player) {
        const serverSaved = { ...payload, ...resData.player };
        const serverHasStats =
          Object.keys(serverSaved.careerStats?.batting || {}).length > 0 ||
          Object.keys(serverSaved.careerStats?.bowling || {}).length > 0;
        const payloadHasStats =
          Object.keys(payload.careerStats?.batting || {}).length > 0 ||
          Object.keys(payload.careerStats?.bowling || {}).length > 0;

        if (payloadHasStats && !serverHasStats) {
          serverSaved.careerStats = payload.careerStats;
        }
        setPlayers((prev) => [...filterOutPlayer(prev, serverSaved.id, serverSaved.name), serverSaved]);
        if (typeof window !== 'undefined') {
          try {
            const raw = localStorage.getItem(WPL_PLAYERS_STORAGE_KEY);
            const list = raw ? JSON.parse(raw) : [];
            const updated = [...filterOutPlayer(list, serverSaved.id, serverSaved.name), serverSaved];
            localStorage.setItem(WPL_PLAYERS_STORAGE_KEY, JSON.stringify(updated));
            localStorage.setItem('sportsup99_wpl_players_v1', JSON.stringify(updated));
          } catch (e) {}
        }
      }

      setIsModalOpen(false);
      alert(resData.kvSaved === false
        ? 'Player updated in browser cache, but Cloudflare KV storage is not bound on this environment.'
        : '✓ Player successfully saved!'
      );
    } catch (e: any) {
      setSaveError(e?.message || 'Failed to persist player to server');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeletePlayer = async (playerId: string) => {
    if (!confirm('Are you sure you want to remove this player from the squad?')) return;

    try {
      await adminFetchWithCsrfRetry('/api/players?id=' + playerId + '&league=wpl', { method: 'DELETE' });
    } catch (e) {}

    setPlayers((prev) => {
      const filtered = prev.filter((p) => String(p.id) !== String(playerId));
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem(WPL_PLAYERS_STORAGE_KEY, JSON.stringify(filtered));
        } catch (e) {}
      }
      return filtered;
    });
  };

  // Standard 4 formats: Test, ODI, T20, WPL
  const availableFormats = useMemo(() => {
    return ['Test', 'ODI', 'T20', 'WPL'];
  }, []);

  const formatsCount = useMemo(() => {
    const batFmts = Object.keys(formData.careerStats?.batting || {}).map(f => f.toUpperCase());
    const bowlFmts = Object.keys(formData.careerStats?.bowling || {}).map(f => f.toUpperCase());
    const unique = new Set([...batFmts, ...bowlFmts].map(f => f === 'T20I' ? 'T20' : f));
    const count = ['TEST', 'ODI', 'T20', 'WPL'].filter(f => unique.has(f)).length;
    return count > 0 ? count : (batFmts.length > 0 ? Math.min(batFmts.length, 4) : 0);
  }, [formData.careerStats]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">

        {/* Top Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-3xl bg-slate-900/80 border border-slate-800 shadow-2xl backdrop-blur-xl">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-400">
              <Shield className="w-4 h-4" /> WPL Operations Desk
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white mt-1">
              Squad & Player Management
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Manage squads and fetch player records dynamically from verified Cricbuzz profiles.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 self-start md:self-auto">
            <button
              type="button"
              data-testid="toggle-export-studio-btn"
              onClick={() => setShowExportStudio((v) => !v)}
              className={
                'px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 border transition-all ' +
                (showExportStudio
                  ? 'bg-sky-600 text-white border-sky-400 shadow-lg shadow-sky-950/40'
                  : 'bg-slate-800 hover:bg-slate-700 text-sky-300 hover:text-white border-sky-500/40')
              }
              title="Export filtered WPL players, details, and stats to PDF, Excel, CSV, SQL, or JSON"
            >
              <Download className="w-3.5 h-3.5" />
              Export Players & Stats
              <span className="px-1.5 py-0.5 rounded-md bg-slate-950/60 text-[10px] font-extrabold">
                {players.length}
              </span>
            </button>
            <button
              onClick={handleRealignSquads}
              disabled={isRealigning}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-bold flex items-center gap-2 border border-slate-700 transition-all disabled:opacity-50"
              title="Fix and re-align all 5 franchise squads to official team rosters"
            >
              <RotateCcw className={'w-3.5 h-3.5 ' + (isRealigning ? 'animate-spin' : '')} />
              {isRealigning ? 'Re-aligning...' : 'Re-align Official Squads'}
            </button>
            <button
              onClick={handleOpenAddPlayer}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold flex items-center gap-2 shadow-lg shadow-emerald-950/40 transition-all"
            >
              <Plus className="w-4 h-4" /> Add Player to {activeTeam.short}
            </button>
          </div>
        </div>

        {/* Multi-Format Export & Filter Studio */}
        {showExportStudio && (
          <WplPlayersExportStudio
            players={players}
            teams={WPL_TEAMS}
            activeTeamId={activeTeam.id}
            activeSearchQuery={searchQuery}
            onClose={() => setShowExportStudio(false)}
          />
        )}

        {/* Team Selector Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
          {WPL_TEAMS.map((team) => {
            const isSelected = team.id === selectedTeamId;
            const count = players.filter((p) => playerMatchesTeam(p, team)).length;

            return (
              <button
                key={team.id}
                onClick={() => setSelectedTeamId(team.id)}
                className={'p-4 rounded-2xl border text-left transition-all relative overflow-hidden flex flex-col justify-between ' +
                  (isSelected
                    ? ('bg-gradient-to-br ' + team.color + ' ' + team.border + ' ring-2 ring-emerald-500/50 shadow-xl')
                    : 'bg-slate-900/60 border-slate-800/80 hover:border-slate-700')
                }
              >
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{team.short}</div>
                  <div className="text-sm font-extrabold text-white mt-0.5 truncate">{team.name}</div>
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <span className={'text-[10px] font-bold px-2 py-0.5 rounded-md ' + team.badge}>
                    {count} Players
                  </span>
                  {isSelected && <Check className="w-4 h-4 text-emerald-400" />}
                </div>
              </button>
            );
          })}
        </div>

        {/* Search & Role Filter */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 p-4 rounded-2xl bg-slate-900/40 border border-slate-800/80">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={'Search ' + activeTeam.short + ' players...'}
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-950/80 border border-slate-700/80 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto">
            {['ALL', 'Batter', 'All-rounder', 'Bowler', 'Wicketkeeper'].map((role) => (
              <button
                key={role}
                onClick={() => setRoleFilter(role)}
                className={'px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ' +
                  (roleFilter === role
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    : 'bg-slate-800/60 text-slate-400 hover:text-white border border-transparent')
                }
              >
                {role}
              </button>
            ))}
          </div>
        </div>

        {/* Squad Cards Grid */}
        {isLoading ? (
          <div className="p-16 text-center text-slate-400">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-emerald-400" />
            Loading {activeTeam.short} Squad...
          </div>
        ) : teamPlayers.length === 0 ? (
          <div className="p-16 rounded-3xl bg-slate-900/30 border border-dashed border-slate-800 text-center">
            <User className="w-8 h-8 text-slate-600 mx-auto mb-2" />
            <h3 className="text-sm font-bold text-slate-300">No players assigned to {activeTeam.name}</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              Click below or use "Re-align Official Squads" to populate this roster.
            </p>
            <button
              onClick={handleOpenAddPlayer}
              className="mt-4 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Add Player to {activeTeam.short}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {teamPlayers.map((player) => {
              const isStatsExpanded = expandedStatsPlayerId === player.id;
              const batStats = player.careerStats?.batting || {};
              const bowlStats = player.careerStats?.bowling || {};
              const hasStats = Object.keys(batStats).length > 0 || Object.keys(bowlStats).length > 0;
              const cardFormats = ['Test', 'ODI', 'T20', 'WPL'];
              const cricbuzzHref = getCricbuzzProfileUrl(player);

              return (
                <div
                  key={player.id}
                  className="p-5 rounded-2xl bg-gradient-to-b from-slate-900/90 to-slate-950/90 border border-slate-800/90 hover:border-slate-700 transition-all flex flex-col justify-between group shadow-lg"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-base font-extrabold text-emerald-400">
                          {player.jerseyNumber && player.jerseyNumber !== 'N/A' ? ('#' + player.jerseyNumber) : player.name[0]}
                        </div>
                        <div>
                          <h3 className="font-extrabold text-sm text-white group-hover:text-emerald-400 transition-colors flex items-center gap-1.5">
                            {player.name}
                            {player.isCaptain && (
                              <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-black">C</span>
                            )}
                          </h3>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-[11px] font-semibold text-slate-400">{player.nationality}</span>
                            <span className="text-slate-600">·</span>
                            <span className="text-[11px] text-slate-400">{player.age ? (player.age + ' yrs') : '—'}</span>
                          </div>
                        </div>
                      </div>

                      <span className="text-[10px] px-2 py-0.5 rounded-md font-bold bg-slate-800 text-slate-300 border border-slate-700">
                        {player.role}
                      </span>
                    </div>

                    {/* Playing Styles */}
                    <div className="mt-4 grid grid-cols-2 gap-2 text-[11px] p-2.5 rounded-xl bg-slate-950/70 border border-slate-800/60">
                      <div>
                        <span className="text-slate-500 block text-[10px]">Batting</span>
                        <span className="text-slate-300 font-medium truncate block">{player.battingStyle || 'Right-hand bat'}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[10px]">Bowling</span>
                        <span className="text-slate-300 font-medium truncate block">{player.bowlingStyle || '—'}</span>
                      </div>
                    </div>

                    {/* Stats Highlights Header */}
                    <div className="mt-3 pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs">
                      <button
                        type="button"
                        onClick={() => setExpandedStatsPlayerId(isStatsExpanded ? null : player.id)}
                        className="text-[11px] font-semibold text-emerald-400 hover:text-emerald-300 flex items-center gap-1"
                      >
                        <BarChart2 className="w-3.5 h-3.5" />
                        <span>{hasStats ? 'Career Stats Table' : 'No stats recorded'}</span>
                        {isStatsExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                      </button>

                      <span className="text-[10px] text-slate-400 font-medium">
                        {(() => {
                          const wplB = batStats['WPL'] || batStats['wpl'] || batStats['T20'] || batStats['T20I'] || {};
                          const wplBowl = bowlStats['WPL'] || bowlStats['wpl'] || bowlStats['T20'] || bowlStats['T20I'] || {};
                          const runs = wplB.Runs || (player as any).stats?.runs || 0;
                          const wkts = wplBowl.Wkts || (player as any).stats?.wickets || 0;
                          return `${runs} runs · ${wkts} wkts`;
                        })()}
                      </span>
                    </div>

                    {/* Expanded Stats Drawer */}
                    {isStatsExpanded && (
                      <div className="mt-3 p-3 rounded-xl bg-slate-950 border border-slate-800 text-[10px] space-y-3">
                        <div>
                          <div className="font-bold text-cyan-400 mb-1">🏏 Batting Career Summary</div>
                          <div className="overflow-x-auto">
                            <table className="w-full text-left">
                              <thead>
                                <tr className="text-slate-500 border-b border-slate-800">
                                  <th className="py-1">Fmt</th>
                                  <th className="py-1 text-center">Mat</th>
                                  <th className="py-1 text-center">Inn</th>
                                  <th className="py-1 text-center">Runs</th>
                                  <th className="py-1 text-center">HS</th>
                                  <th className="py-1 text-center">Avg</th>
                                  <th className="py-1 text-center">SR</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-900">
                                {cardFormats.map((fmt) => {
                                  const row = batStats[fmt] || batStats[fmt.toLowerCase()] ||
                                              (fmt === 'T20' ? (batStats['T20I'] || batStats['t20i']) : undefined) || {};
                                  if (!row.Mat && !row.M && !row.Runs && !row.R) return null;
                                  return (
                                    <tr key={fmt} className="text-slate-300">
                                      <td className="py-1 font-bold text-white">{fmt}</td>
                                      <td className="py-1 text-center">{row.Mat || row.M || row.Matches || '—'}</td>
                                      <td className="py-1 text-center">{row.Inn || row.Innings || '—'}</td>
                                      <td className="py-1 text-center text-emerald-400 font-semibold">{row.Runs || row.R || '—'}</td>
                                      <td className="py-1 text-center">{row.HS || row.Highest || '—'}</td>
                                      <td className="py-1 text-center">{row.Avg || row.Average || '—'}</td>
                                      <td className="py-1 text-center">{row.SR || row.strikeRate || '—'}</td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        </div>

                        <div>
                          <div className="font-bold text-cyan-400 mb-1">🎯 Bowling Career Summary</div>
                          <div className="overflow-x-auto">
                            <table className="w-full text-left">
                              <thead>
                                <tr className="text-slate-500 border-b border-slate-800">
                                  <th className="py-1">Fmt</th>
                                  <th className="py-1 text-center">Mat</th>
                                  <th className="py-1 text-center">Balls</th>
                                  <th className="py-1 text-center">Wkts</th>
                                  <th className="py-1 text-center">BBI</th>
                                  <th className="py-1 text-center">Econ</th>
                                  <th className="py-1 text-center">Avg</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-900">
                                {cardFormats.map((fmt) => {
                                  const row = bowlStats[fmt] || bowlStats[fmt.toLowerCase()] ||
                                              (fmt === 'T20' ? (bowlStats['T20I'] || bowlStats['t20i']) : undefined) || {};
                                  if (!row.Mat && !row.M && !row.Wkts && !row.W) return null;
                                  return (
                                    <tr key={fmt} className="text-slate-300">
                                      <td className="py-1 font-bold text-white">{fmt}</td>
                                      <td className="py-1 text-center">{row.Mat || row.M || row.Matches || '—'}</td>
                                      <td className="py-1 text-center">{row.Balls || row.B || row.balls || '—'}</td>
                                      <td className="py-1 text-center font-bold text-cyan-400">{row.Wkts || row.W || row.Wickets || '—'}</td>
                                      <td className="py-1 text-center">{row.BBI || row.bestBowling || '—'}</td>
                                      <td className="py-1 text-center">{row.Econ || row.Eco || row.economy || '—'}</td>
                                      <td className="py-1 text-center">{row.Avg || row.Average || '—'}</td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between">
                    {cricbuzzHref ? (
                      <a
                        href={cricbuzzHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-sky-500/15 px-2.5 py-1 text-[11px] font-bold text-sky-300 border border-sky-500/30 hover:bg-sky-500/25 transition-colors"
                        title={`Open Cricbuzz profile: ${cricbuzzHref}`}
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span>CB Linked</span>
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(player)}
                        className="inline-flex items-center gap-1 rounded-lg bg-orange-500/15 px-2.5 py-1 text-[11px] font-bold text-orange-300 border border-orange-500/30 hover:bg-orange-500/25 transition-colors"
                        title="No Cricbuzz link — click to edit & fetch"
                      >
                        <Link2Off className="w-3 h-3" />
                        <span>No Cricbuzz</span>
                      </button>
                    )}

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleOpenEdit(player)}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
                        title="Edit Player & Stats"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeletePlayer(player.id)}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-red-950/60 text-slate-300 hover:text-red-400 transition-colors"
                        title="Remove from Squad"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* SINGLE PLAYER INTAKE MODAL */}
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
            <div className="w-full max-w-3xl bg-slate-900 border border-slate-700 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
              {/* Modal Header */}
              <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
                <div>
                  <h2 className="text-base font-extrabold text-white">
                    {editingPlayer ? ('Edit ' + editingPlayer.name) : ('Add Player to ' + activeTeam.name)}
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Paste a Cricbuzz profile URL, ID, or search by player name to auto-fill bio and stats.
                  </p>
                </div>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-6 overflow-y-auto space-y-5">
                {/* 1-Click Cricbuzz Auto-Fill Toolbar */}
                <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-950/60 via-slate-950 to-cyan-950/60 border border-emerald-500/30 space-y-2">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" /> 1-Click Cricbuzz Auto-Fill
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={cricbuzzUrlInput}
                      onChange={(e) => setCricbuzzUrlInput(e.target.value)}
                      placeholder="Paste Cricbuzz URL (e.g. https://www.cricbuzz.com/profiles/10012/smriti-mandhana) or type player name..."
                      className="flex-1 px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                    />
                    <button
                      type="button"
                      onClick={handleFetchCricbuzzData}
                      disabled={isScraping}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 shadow-md whitespace-nowrap"
                    >
                      <RefreshCw className={'w-3.5 h-3.5 ' + (isScraping ? 'animate-spin' : '')} />
                      {isScraping ? 'Fetching...' : 'Fetch All'}
                    </button>
                  </div>
                  {scrapeSuccess && <p className="text-xs text-emerald-300 font-semibold">{scrapeSuccess}</p>}
                  {scrapeError && <p className="text-xs text-red-400 font-semibold">{scrapeError}</p>}
                </div>

                {/* Modal View Tabs: Personal Profile vs Career Stats */}
                <div className="flex border-b border-slate-800">
                  <button
                    type="button"
                    onClick={() => setActiveModalTab('profile')}
                    className={'px-4 py-2 text-xs font-bold border-b-2 transition-all ' +
                      (activeModalTab === 'profile'
                        ? 'border-emerald-400 text-emerald-400'
                        : 'border-transparent text-slate-400 hover:text-white')
                    }
                  >
                    1. Personal & Playing Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveModalTab('stats')}
                    className={'px-4 py-2 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 ' +
                      (activeModalTab === 'stats'
                        ? 'border-emerald-400 text-emerald-400'
                        : 'border-transparent text-slate-400 hover:text-white')
                    }
                  >
                    <BarChart2 className="w-3.5 h-3.5" />
                    <span>2. Career Statistics ({formatsCount} Formats)</span>
                  </button>
                </div>

                {/* Tab 1: Personal Profile Fields */}
                {activeModalTab === 'profile' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs text-slate-400 font-semibold">Assign Team *</label>
                      <select
                        value={formData.teamId || activeTeam.id}
                        onChange={(e) => {
                          const chosen = WPL_TEAMS.find((t) => t.id === e.target.value || t.slug === e.target.value) || activeTeam;
                          setFormData({ ...formData, teamId: chosen.id, team: chosen.name });
                        }}
                        className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                      >
                        {WPL_TEAMS.map((t) => (
                          <option key={t.id} value={t.id}>{t.name} ({t.short})</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="text-xs text-slate-400 font-semibold">Player Name *</label>
                      <input
                        type="text"
                        value={formData.name || ''}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="Player Name"
                        className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                      />
                    </div>

                    <div>
                      <label className="text-xs text-slate-400 font-semibold">Nationality</label>
                      <input
                        type="text"
                        value={formData.nationality || ''}
                        onChange={(e) => setFormData({ ...formData, nationality: e.target.value })}
                        placeholder="e.g. Australia"
                        className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                      />
                    </div>

                    <div>
                      <label className="text-xs text-slate-400 font-semibold">Role</label>
                      <select
                        value={formData.role || 'All-rounder'}
                        onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                        className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                      >
                        <option value="Batter">Batter</option>
                        <option value="All-rounder">All-rounder</option>
                        <option value="Bowler">Bowler</option>
                        <option value="Wicketkeeper">Wicketkeeper</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-xs text-slate-400 font-semibold">All-Rounder Type</label>
                      <select
                        value={formData.allrounderType || 'Batting Allrounder'}
                        onChange={(e) => setFormData({ ...formData, allrounderType: e.target.value })}
                        className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                      >
                        <option value="Batting Allrounder">Batting Allrounder</option>
                        <option value="Bowling Allrounder">Bowling Allrounder</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-xs text-slate-400 font-semibold">Date of Birth</label>
                      <input
                        type="date"
                        value={formData.dateOfBirth || ''}
                        onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
                        className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                      />
                    </div>

                    <div>
                      <label className="text-xs text-slate-400 font-semibold">Age</label>
                      <input
                        type="number"
                        value={formData.age !== undefined && formData.age !== null ? formData.age : ''}
                        onChange={(e) => setFormData({ ...formData, age: parseInt(e.target.value, 10) || '' })}
                        placeholder="e.g. 30"
                        className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                      />
                    </div>

                    <div>
                      <label className="text-xs text-slate-400 font-semibold">Batting Style</label>
                      <select
                        value={formData.battingStyle || 'Right-hand bat'}
                        onChange={(e) => setFormData({ ...formData, battingStyle: e.target.value })}
                        className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                      >
                        <option value="Right-hand bat">Right-hand bat</option>
                        <option value="Left-hand bat">Left-hand bat</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-xs text-slate-400 font-semibold">Bowling Style</label>
                      <input
                        type="text"
                        value={formData.bowlingStyle || ''}
                        onChange={(e) => setFormData({ ...formData, bowlingStyle: e.target.value })}
                        placeholder="e.g. Right-arm fast-medium"
                        className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                      />
                    </div>

                    <div>
                      <label className="text-xs text-slate-400 font-semibold">Jersey Number</label>
                      <input
                        type="text"
                        value={formData.jerseyNumber || 'N/A'}
                        onChange={(e) => setFormData({ ...formData, jerseyNumber: e.target.value })}
                        placeholder="e.g. 8"
                        className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                      />
                    </div>

                    <div>
                      <label className="text-xs text-slate-400 font-semibold">Contract / Auction Fee</label>
                      <input
                        type="text"
                        value={formData.auction?.fee || '₹50 Lakh'}
                        onChange={(e) => setFormData({ ...formData, auction: { ...formData.auction, fee: e.target.value } })}
                        placeholder="e.g. ₹2.00 Cr"
                        className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                      />
                    </div>
                  </div>
                )}

                {/* Tab 2: Career Stats Tables (Batting & Bowling) */}
                {activeModalTab === 'stats' && (
                  <div className="space-y-6">
                    {/* Batting Career Summary */}
                    <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-bold text-cyan-400 flex items-center gap-1.5">
                          <span>🏏</span> BATTING CAREER SUMMARY
                        </h4>
                        <span className="text-[10px] text-slate-500">Auto-extracted from Cricbuzz</span>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs text-left">
                          <thead>
                            <tr className="border-b border-slate-800 text-slate-400 font-semibold">
                              <th className="py-2 px-2">Format</th>
                              <th className="py-2 px-2 text-center">Mat</th>
                              <th className="py-2 px-2 text-center">Inn</th>
                              <th className="py-2 px-2 text-center">NO</th>
                              <th className="py-2 px-2 text-center">Runs</th>
                              <th className="py-2 px-2 text-center">HS</th>
                              <th className="py-2 px-2 text-center">Avg</th>
                              <th className="py-2 px-2 text-center">BF</th>
                              <th className="py-2 px-2 text-center">SR</th>
                              <th className="py-2 px-2 text-center">100</th>
                              <th className="py-2 px-2 text-center">50</th>
                              <th className="py-2 px-2 text-center">4s</th>
                              <th className="py-2 px-2 text-center">6s</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/60">
                            {availableFormats.map((fmt) => {
                              const bat = formData.careerStats?.batting || {};
                              const row = bat[fmt] || bat[fmt.toLowerCase()] || bat[fmt.toUpperCase()] ||
                                          (fmt === 'T20' ? (bat['T20I'] || bat['t20i'] || bat['wt20'] || bat['WT20'] || bat['wt20i'] || bat['WT20I']) : undefined) ||
                                          (fmt === 'T20I' ? (bat['T20'] || bat['t20'] || bat['wt20'] || bat['WT20']) : undefined) ||
                                          (fmt === 'Test' ? (bat['wtest'] || bat['WTEST']) : undefined) ||
                                          (fmt === 'ODI' ? (bat['wodi'] || bat['WODI']) : undefined) ||
                                          (fmt === 'WPL' ? (bat['wpl'] || bat['IPL'] || bat['ipl']) : undefined) || {};
                              const hasData = row.Mat !== undefined || row.Runs !== undefined || row.M !== undefined;
                              if (!hasData) return null;
                              return (
                                <tr key={fmt} className="hover:bg-slate-900/50 text-slate-200">
                                  <td className="py-2 px-2 font-bold text-white">{fmt}</td>
                                  <td className="py-2 px-2 text-center">{row.Mat || row.M || row.Matches || '—'}</td>
                                  <td className="py-2 px-2 text-center">{row.Inn || row.Innings || '—'}</td>
                                  <td className="py-2 px-2 text-center">{row.NO || row.NotOut || '—'}</td>
                                  <td className="py-2 px-2 text-center font-bold text-emerald-400">{row.Runs || row.R || '—'}</td>
                                  <td className="py-2 px-2 text-center">{row.HS || row.Highest || '—'}</td>
                                  <td className="py-2 px-2 text-center">{row.Avg || row.Average || '—'}</td>
                                  <td className="py-2 px-2 text-center">{row.BF || row.Balls || row.balls || '—'}</td>
                                  <td className="py-2 px-2 text-center">{row.SR || row.strikeRate || '—'}</td>
                                  <td className="py-2 px-2 text-center">{row['100'] || row['100s'] || '—'}</td>
                                  <td className="py-2 px-2 text-center">{row['50'] || row['50s'] || '—'}</td>
                                  <td className="py-2 px-2 text-center">{row['4s'] || row['fours'] || '—'}</td>
                                  <td className="py-2 px-2 text-center">{row['6s'] || row['sixes'] || '—'}</td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Bowling Career Summary */}
                    <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-bold text-cyan-400 flex items-center gap-1.5">
                          <span>🎯</span> BOWLING CAREER SUMMARY
                        </h4>
                        <span className="text-[10px] text-slate-500">Auto-extracted from Cricbuzz</span>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs text-left">
                          <thead>
                            <tr className="border-b border-slate-800 text-slate-400 font-semibold">
                              <th className="py-2 px-2">Format</th>
                              <th className="py-2 px-2 text-center">Mat</th>
                              <th className="py-2 px-2 text-center">Inn</th>
                              <th className="py-2 px-2 text-center">Balls</th>
                              <th className="py-2 px-2 text-center">Runs</th>
                              <th className="py-2 px-2 text-center">Wkts</th>
                              <th className="py-2 px-2 text-center">BBI</th>
                              <th className="py-2 px-2 text-center">Econ</th>
                              <th className="py-2 px-2 text-center">Avg</th>
                              <th className="py-2 px-2 text-center">SR</th>
                              <th className="py-2 px-2 text-center">5W</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/60">
                            {availableFormats.map((fmt) => {
                              const bowl = formData.careerStats?.bowling || {};
                              const row = bowl[fmt] || bowl[fmt.toLowerCase()] || bowl[fmt.toUpperCase()] ||
                                          (fmt === 'T20' ? (bowl['T20I'] || bowl['t20i'] || bowl['wt20'] || bowl['WT20'] || bowl['wt20i'] || bowl['WT20I']) : undefined) ||
                                          (fmt === 'T20I' ? (bowl['T20'] || bowl['t20'] || bowl['wt20'] || bowl['WT20']) : undefined) ||
                                          (fmt === 'Test' ? (bowl['wtest'] || bowl['WTEST']) : undefined) ||
                                          (fmt === 'ODI' ? (bowl['wodi'] || bowl['WODI']) : undefined) ||
                                          (fmt === 'WPL' ? (bowl['wpl'] || bowl['IPL'] || bowl['ipl']) : undefined) || {};
                              const hasData = row.Mat !== undefined || row.Wkts !== undefined || row.Balls !== undefined || row.M !== undefined;
                              if (!hasData) return null;
                              return (
                                <tr key={fmt} className="hover:bg-slate-900/50 text-slate-200">
                                  <td className="py-2 px-2 font-bold text-white">{fmt}</td>
                                  <td className="py-2 px-2 text-center">{row.Mat || row.M || row.Matches || '—'}</td>
                                  <td className="py-2 px-2 text-center">{row.Inn || row.Innings || '—'}</td>
                                  <td className="py-2 px-2 text-center">{row.Balls || row.B || row.balls || '—'}</td>
                                  <td className="py-2 px-2 text-center">{row.Runs || row.R || '—'}</td>
                                  <td className="py-2 px-2 text-center font-bold text-cyan-400">{row.Wkts || row.W || row.Wickets || '—'}</td>
                                  <td className="py-2 px-2 text-center">{row.BBI || row.bestBowling || '—'}</td>
                                  <td className="py-2 px-2 text-center">{row.Econ || row.Eco || row.economy || '—'}</td>
                                  <td className="py-2 px-2 text-center">{row.Avg || row.Average || '—'}</td>
                                  <td className="py-2 px-2 text-center">{row.SR || row.strikeRate || '—'}</td>
                                  <td className="py-2 px-2 text-center">{row['5W'] || row['5w'] || '—'}</td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="p-4 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-950/80">
                <div className="text-xs text-slate-400">
                  {saveError ? (
                    <span className="text-red-400 font-semibold">⚠ {saveError}</span>
                  ) : (
                    (Object.keys(formData.careerStats?.batting || {}).length > 0 ||
                      Object.keys(formData.careerStats?.bowling || {}).length > 0) && (
                      <span className="text-emerald-400 font-semibold">✓ Career Stats tables attached</span>
                    )
                  )}
                </div>

                <div className="flex items-center gap-3 self-end sm:self-auto">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSavePlayer}
                    disabled={isSaving}
                    className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold shadow-lg"
                  >
                    {isSaving ? 'Saving...' : 'Save Player'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
