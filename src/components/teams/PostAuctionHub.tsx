'use client';

import { useState, useMemo, useEffect } from 'react';
import type { Player, Team } from '@/types';
import { IPL_2027_TEAMS } from '@/lib/admin/ipl2027Teams';
import { Users, Shield, Sparkles, Copy, Check, ArrowLeftRight } from 'lucide-react';

interface PostAuctionHubProps {
  teams: Team[];
  players: Player[];
}

function isOverseas(nat?: string) {
  const n = String(nat || 'India').trim().toLowerCase();
  return n !== '' && !['india', 'ind', 'indian'].includes(n);
}

export default function PostAuctionHub({ teams, players }: PostAuctionHubProps) {
  const [activeTab, setActiveTab] = useState<'best-xi' | 'analyzer'>('best-xi');
  const [selectedTeamId, setSelectedTeamId] = useState<string>('2'); // Default MI
  const [bestXiIds, setBestXiIds] = useState<string[]>([]);
  const [impactIds, setImpactIds] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);

  // Analyzer state
  const [compareTeamA, setCompareTeamA] = useState<string>('2'); // MI
  const [compareTeamB, setCompareTeamB] = useState<string>('10'); // CSK

  useEffect(() => {
    try {
      const saved = localStorage.getItem(`best_xi_2027_${selectedTeamId}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        setBestXiIds(Array.isArray(parsed.xi) ? parsed.xi : []);
        setImpactIds(Array.isArray(parsed.impact) ? parsed.impact : []);
      } else {
        setBestXiIds([]);
        setImpactIds([]);
      }
    } catch {
      setBestXiIds([]);
      setImpactIds([]);
    }
  }, [selectedTeamId]);

  const saveXi = (xi: string[], impact: string[]) => {
    setBestXiIds(xi);
    setImpactIds(impact);
    try {
      localStorage.setItem(`best_xi_2027_${selectedTeamId}`, JSON.stringify({ xi, impact }));
    } catch {
      // ignore storage errors
    }
  };

  const teamPlayers = useMemo(() => {
    return players.filter(
      (p) =>
        String(p.teamId) === String(selectedTeamId) &&
        !(p.squadStatus || '').toLowerCase().includes('mentor') &&
        !(p.squadStatus || '').toLowerCase().includes('retire')
    );
  }, [players, selectedTeamId]);

  const xiPlayers = useMemo(
    () => bestXiIds.map((id) => teamPlayers.find((p) => String(p.id) === String(id))).filter(Boolean) as Player[],
    [bestXiIds, teamPlayers]
  );

  const overseasInXi = useMemo(() => xiPlayers.filter((p) => isOverseas(p.nationality)).length, [xiPlayers]);

  const toggleXiPlayer = (player: Player) => {
    const id = String(player.id);
    if (bestXiIds.includes(id)) {
      saveXi(bestXiIds.filter((x) => x !== id), impactIds);
      return;
    }
    if (bestXiIds.length >= 11) return;
    if (isOverseas(player.nationality) && overseasInXi >= 4) return;
    saveXi([...bestXiIds, id], impactIds.filter((x) => x !== id));
  };

  const toggleImpactPlayer = (player: Player) => {
    const id = String(player.id);
    if (impactIds.includes(id)) {
      saveXi(bestXiIds, impactIds.filter((x) => x !== id));
      return;
    }
    if (impactIds.length >= 4 || bestXiIds.includes(id)) return;
    saveXi(bestXiIds, [...impactIds, id]);
  };

  const handleCopyXi = () => {
    const teamMeta = IPL_2027_TEAMS.find((t) => t.id === selectedTeamId);
    const lines = [
      `🏏 My ${teamMeta?.shortName || 'IPL'} 2027 Best XI:`,
      ...xiPlayers.map((p, idx) => `${idx + 1}. ${p.name}${isOverseas(p.nationality) ? ' ✈️' : ''}`),
    ];
    if (impactIds.length > 0) {
      const imp = impactIds
        .map((id) => teamPlayers.find((p) => String(p.id) === String(id))?.name)
        .filter(Boolean);
      lines.push(`⚡ Impact Subs: ${imp.join(', ')}`);
    }
    navigator.clipboard?.writeText(lines.join('\n')).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getTeamStats = (teamId: string) => {
    const meta = IPL_2027_TEAMS.find((t) => t.id === teamId);
    const squad = players.filter(
      (p) =>
        String(p.teamId) === String(teamId) &&
        !(p.squadStatus || '').toLowerCase().includes('mentor') &&
        !(p.squadStatus || '').toLowerCase().includes('retire')
    );
    const auctionBuys = squad.filter((p) => (p.squadStatus || '').toLowerCase().includes('bought'));
    const overseas = squad.filter((p) => isOverseas(p.nationality)).length;
    const batters = squad.filter((p) => /bat|wk|keeper/i.test(p.role || '')).length;
    const allRounders = squad.filter((p) => /all/i.test(p.role || '')).length;
    const bowlers = squad.filter((p) => /bowl/i.test(p.role || '')).length;
    return { meta, squad, auctionBuys, overseas, batters, allRounders, bowlers };
  };

  const teamA = useMemo(() => getTeamStats(compareTeamA), [compareTeamA, players]);
  const teamB = useMemo(() => getTeamStats(compareTeamB), [compareTeamB, players]);

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="rounded-3xl bg-slate-900/70 border border-white/10 p-6 sm:p-8 shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/10 border border-amber-400/30 text-amber-300 text-[11px] font-black uppercase tracking-wider mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              Post-Auction Interactive Hub
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-white">
              Best XI Builder &amp; Squad Analyzer
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 bg-slate-950/80 p-1.5 rounded-xl border border-white/10">
            <button
              type="button"
              onClick={() => setActiveTab('best-xi')}
              className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-1.5 ${
                activeTab === 'best-xi'
                  ? 'bg-amber-400 text-black'
                  : 'text-gray-300 hover:text-white'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              Build Best XI
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('analyzer')}
              className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-1.5 ${
                activeTab === 'analyzer'
                  ? 'bg-amber-400 text-black'
                  : 'text-gray-300 hover:text-white'
              }`}
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              Squad Analyzer
            </button>
            <a
              href="/retentions"
              className="px-3.5 py-2 rounded-lg text-xs font-bold uppercase tracking-wider text-emerald-300 hover:bg-emerald-500/10 transition-all"
            >
              Auction &amp; Retentions →
            </a>
            <a
              href="/venues"
              className="px-3.5 py-2 rounded-lg text-xs font-bold uppercase tracking-wider text-sky-300 hover:bg-sky-500/10 transition-all"
            >
              15 Grounds →
            </a>
          </div>
        </div>

        {activeTab === 'best-xi' ? (
          <div className="space-y-6">
            {/* Team Selector + Counters */}
            <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-950/60 p-4 rounded-2xl border border-white/10">
              <div className="flex items-center gap-3">
                <label className="text-xs font-bold uppercase tracking-wider text-gray-400">Franchise:</label>
                <select
                  value={selectedTeamId}
                  onChange={(e) => setSelectedTeamId(e.target.value)}
                  className="bg-slate-900 border border-white/15 rounded-xl px-3 py-2 text-sm font-bold text-white focus:outline-none focus:border-amber-400"
                >
                  {IPL_2027_TEAMS.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.shortName})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs font-bold">
                <span className={`px-3 py-1.5 rounded-lg border ${bestXiIds.length === 11 ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300' : 'bg-slate-800 border-white/10 text-white'}`}>
                  XI: {bestXiIds.length} / 11
                </span>
                <span className={`px-3 py-1.5 rounded-lg border ${overseasInXi >= 4 ? 'bg-amber-500/20 border-amber-500/40 text-amber-300' : 'bg-slate-800 border-white/10 text-sky-300'}`}>
                  ✈️ Overseas: {overseasInXi} / 4
                </span>
                <span className="px-3 py-1.5 rounded-lg bg-purple-500/15 border border-purple-500/30 text-purple-300">
                  ⚡ Impact: {impactIds.length} / 4
                </span>
                <button
                  type="button"
                  onClick={handleCopyXi}
                  disabled={bestXiIds.length === 0}
                  className="px-3.5 py-1.5 rounded-lg bg-amber-400 text-black font-black uppercase tracking-wider hover:brightness-110 disabled:opacity-40 flex items-center gap-1.5"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied!' : 'Share XI'}
                </button>
              </div>
            </div>

            {/* Roster Picker */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[420px] overflow-y-auto pr-1">
              {teamPlayers.map((p) => {
                const inXi = bestXiIds.includes(String(p.id));
                const inImpact = impactIds.includes(String(p.id));
                const os = isOverseas(p.nationality);
                const isNew = (p.squadStatus || '').toLowerCase().includes('bought');
                return (
                  <div
                    key={p.id}
                    className={`p-3 rounded-xl border flex items-center justify-between gap-2 transition-all ${
                      inXi
                        ? 'bg-emerald-500/15 border-emerald-500/50'
                        : inImpact
                        ? 'bg-purple-500/15 border-purple-500/50'
                        : 'bg-slate-950/50 border-white/10'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-white truncate flex items-center gap-1.5">
                        {p.name}
                        {os && <span className="text-[10px] text-sky-400">✈️</span>}
                        {isNew && <span className="text-[10px] text-amber-300">🔨</span>}
                      </div>
                      <div className="text-[11px] text-gray-400">{p.role}</div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleXiPlayer(p)}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase ${
                          inXi
                            ? 'bg-emerald-500 text-black'
                            : 'bg-slate-800 text-gray-300 hover:bg-slate-700'
                        }`}
                      >
                        {inXi ? 'In XI ✓' : '+ XI'}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleImpactPlayer(p)}
                        className={`px-2 py-1 rounded-lg text-[10px] font-black uppercase ${
                          inImpact
                            ? 'bg-purple-500 text-white'
                            : 'bg-slate-800 text-gray-400 hover:bg-slate-700'
                        }`}
                        title="Toggle Impact Sub"
                      >
                        ⚡
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Head-to-Head Selectors */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                { label: 'Team A', value: compareTeamA, set: setCompareTeamA, stats: teamA },
                { label: 'Team B', value: compareTeamB, set: setCompareTeamB, stats: teamB },
              ].map((side) => (
                <div key={side.label} className="bg-slate-950/60 border border-white/10 rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-gray-400">{side.label}</span>
                    <select
                      value={side.value}
                      onChange={(e) => side.set(e.target.value)}
                      className="bg-slate-900 border border-white/15 rounded-xl px-3 py-1.5 text-sm font-bold text-white"
                    >
                      {IPL_2027_TEAMS.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name} ({t.shortName})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="bg-slate-900/80 rounded-xl p-2.5 border border-white/5">
                      <div className="text-lg font-black text-white">{side.stats.squad.length}</div>
                      <div className="text-[10px] text-gray-400 uppercase">Squad</div>
                    </div>
                    <div className="bg-slate-900/80 rounded-xl p-2.5 border border-white/5">
                      <div className="text-lg font-black text-emerald-400">{side.stats.meta?.remainingPurse || '—'}</div>
                      <div className="text-[10px] text-gray-400 uppercase">Purse Left</div>
                    </div>
                    <div className="bg-slate-900/80 rounded-xl p-2.5 border border-white/5">
                      <div className="text-lg font-black text-amber-300">{side.stats.auctionBuys.length}</div>
                      <div className="text-[10px] text-gray-400 uppercase">New Buys</div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs text-gray-300 bg-slate-900/50 px-3 py-2 rounded-xl">
                    <span>Bat/WK: <strong>{side.stats.batters}</strong></span>
                    <span>All-Rounders: <strong>{side.stats.allRounders}</strong></span>
                    <span>Bowlers: <strong>{side.stats.bowlers}</strong></span>
                    <span>✈️ OS: <strong>{side.stats.overseas}</strong></span>
                  </div>

                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300 mb-2">
                      2027 Goa Auction Signings ({side.stats.auctionBuys.length})
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {side.stats.auctionBuys.map((p) => (
                        <span
                          key={p.id}
                          className="px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/25 text-xs text-amber-200"
                        >
                          {p.name} {(p as any).transferFee ? `(${(p as any).transferFee})` : ''}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
