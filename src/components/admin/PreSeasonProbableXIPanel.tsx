'use client';

import { useState, useMemo, useEffect } from 'react';
import type { Player } from '@/types';
import { IPL_2027_TEAMS } from '@/lib/admin/ipl2027Teams';
import { Users, Save, CheckCircle2 } from 'lucide-react';

interface PreSeasonProbableXIPanelProps {
  players: Player[];
}

function isOverseas(nat?: string) {
  const n = String(nat || 'India').trim().toLowerCase();
  return n !== '' && !['india', 'ind', 'indian'].includes(n);
}

export default function PreSeasonProbableXIPanel({ players }: PreSeasonProbableXIPanelProps) {
  const [selectedTeamId, setSelectedTeamId] = useState<string>('2');
  const [xiIds, setXiIds] = useState<string[]>([]);
  const [impactIds, setImpactIds] = useState<string[]>([]);
  const [savedToast, setSavedToast] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(`admin_probable_xi_2027_${selectedTeamId}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        setXiIds(Array.isArray(parsed.xi) ? parsed.xi : []);
        setImpactIds(Array.isArray(parsed.impact) ? parsed.impact : []);
      } else {
        setXiIds([]);
        setImpactIds([]);
      }
    } catch {
      setXiIds([]);
      setImpactIds([]);
    }
  }, [selectedTeamId]);

  const teamPlayers = useMemo(
    () =>
      players.filter(
        (p) =>
          String(p.teamId) === String(selectedTeamId) &&
          !(p.squadStatus || '').toLowerCase().includes('mentor') &&
          !(p.squadStatus || '').toLowerCase().includes('retire')
      ),
    [players, selectedTeamId]
  );

  const overseasCount = useMemo(
    () =>
      xiIds
        .map((id) => teamPlayers.find((p) => String(p.id) === String(id)))
        .filter((p) => p && isOverseas(p.nationality)).length,
    [xiIds, teamPlayers]
  );

  const toggleXi = (p: Player) => {
    const id = String(p.id);
    if (xiIds.includes(id)) {
      setXiIds(xiIds.filter((x) => x !== id));
      return;
    }
    if (xiIds.length >= 11) return;
    if (isOverseas(p.nationality) && overseasCount >= 4) return;
    setXiIds([...xiIds, id]);
    setImpactIds(impactIds.filter((x) => x !== id));
  };

  const toggleImpact = (p: Player) => {
    const id = String(p.id);
    if (impactIds.includes(id)) {
      setImpactIds(impactIds.filter((x) => x !== id));
      return;
    }
    if (impactIds.length >= 4 || xiIds.includes(id)) return;
    setImpactIds([...impactIds, id]);
  };

  const handleSave = () => {
    try {
      localStorage.setItem(
        `admin_probable_xi_2027_${selectedTeamId}`,
        JSON.stringify({ xi: xiIds, impact: impactIds, updatedAt: new Date().toISOString() })
      );
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 2500);
    } catch {
      // ignore
    }
  };

  return (
    <div className="mb-8 rounded-2xl bg-slate-900/70 border border-amber-400/25 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
        <div>
          <div className="flex items-center gap-2 text-amber-300 text-xs font-black uppercase tracking-wider mb-1">
            <Users className="w-4 h-4" />
            Pre-Schedule Mode · 2027 Probable XI Builder
          </div>
          <h2 className="text-xl font-bold text-white">
            Set Official Probable XI + 4 Impact Subs (Per Franchise)
          </h2>
          <p className="text-xs text-gray-400 mt-0.5">
            Pre-configure each franchise&apos;s strongest XI &amp; Impact Subs before the 2027 match schedule drops.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedTeamId}
            onChange={(e) => setSelectedTeamId(e.target.value)}
            className="px-3.5 py-2 rounded-lg bg-slate-950 border border-white/15 text-sm font-semibold text-white"
          >
            {IPL_2027_TEAMS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} ({t.shortName})
              </option>
            ))}
          </select>

          <span className="px-3 py-1.5 rounded-lg bg-slate-800 text-xs font-bold text-white">
            XI: {xiIds.length}/11 · ✈️ OS: {overseasCount}/4 · ⚡ Impact: {impactIds.length}/4
          </span>

          <button
            type="button"
            onClick={handleSave}
            className="px-4 py-2 rounded-lg bg-amber-400 text-black font-bold text-xs uppercase tracking-wider hover:brightness-110 flex items-center gap-1.5"
          >
            {savedToast ? <CheckCircle2 className="w-4 h-4" /> : <Save className="w-4 h-4" />}
            {savedToast ? 'Saved!' : 'Save Probable XI'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-72 overflow-y-auto pr-1">
        {teamPlayers.map((p) => {
          const inXi = xiIds.includes(String(p.id));
          const inImpact = impactIds.includes(String(p.id));
          const isNew = (p.squadStatus || '').toLowerCase().includes('bought');
          return (
            <div
              key={p.id}
              className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 ${
                inXi
                  ? 'bg-emerald-500/15 border-emerald-500/40'
                  : inImpact
                  ? 'bg-purple-500/15 border-purple-500/40'
                  : 'bg-slate-950/60 border-white/10'
              }`}
            >
              <div className="min-w-0">
                <div className="text-xs font-bold text-white truncate">
                  {isNew ? '🔨 ' : ''}
                  {p.name}
                  {isOverseas(p.nationality) ? ' ✈️' : ''}
                </div>
                <div className="text-[10px] text-gray-400">{p.role}</div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => toggleXi(p)}
                  className={`px-2 py-1 rounded text-[10px] font-bold ${
                    inXi ? 'bg-emerald-500 text-black' : 'bg-slate-800 text-gray-300'
                  }`}
                >
                  {inXi ? 'XI ✓' : '+ XI'}
                </button>
                <button
                  type="button"
                  onClick={() => toggleImpact(p)}
                  className={`px-2 py-1 rounded text-[10px] font-bold ${
                    inImpact ? 'bg-purple-500 text-white' : 'bg-slate-800 text-gray-400'
                  }`}
                >
                  ⚡
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
