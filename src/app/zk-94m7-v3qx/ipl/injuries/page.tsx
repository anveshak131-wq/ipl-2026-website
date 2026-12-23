'use client';

import { useState, useEffect, useMemo } from 'react';
import type { Player } from '@/types';
import { IPL_2027_TEAMS } from '@/lib/admin/ipl2027Teams';
import { HeartPulse, Plus, Trash2, AlertTriangle, CheckCircle2 } from 'lucide-react';

type AvailabilityStatus = 'Fit' | 'Doubtful' | 'Ruled Out';

interface InjuryRecord {
  id: string;
  teamShortName: string;
  playerName: string;
  status: AvailabilityStatus;
  injuryNote: string;
  replacementName: string;
  purseImpact: string;
  updatedAt: string;
}

export default function AdminInjuriesPage() {
  const [players, setPlayers] = useState<Player[]>([]);
  const [records, setRecords] = useState<InjuryRecord[]>([]);
  const [teamCode, setTeamCode] = useState<string>('RCB');
  const [playerName, setPlayerName] = useState<string>('');
  const [status, setStatus] = useState<AvailabilityStatus>('Doubtful');
  const [injuryNote, setInjuryNote] = useState<string>('');
  const [replacementName, setReplacementName] = useState<string>('');
  const [purseImpact, setPurseImpact] = useState<string>('');

  useEffect(() => {
    fetch('/api/players')
      .then((r) => (r.ok ? r.json() : []))
      .then((d) => setPlayers(Array.isArray(d) ? d : []))
      .catch(() => {});

    try {
      const saved = localStorage.getItem('admin_ipl_injuries_2027');
      if (saved) setRecords(JSON.parse(saved));
    } catch {
      // ignore
    }
  }, []);

  const saveRecords = (next: InjuryRecord[]) => {
    setRecords(next);
    try {
      localStorage.setItem('admin_ipl_injuries_2027', JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const teamPlayers = useMemo(
    () => players.filter((p) => (p.teamShortName || '').toUpperCase() === teamCode),
    [players, teamCode]
  );

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!playerName.trim()) return;
    const item: InjuryRecord = {
      id: `inj_${Date.now()}`,
      teamShortName: teamCode,
      playerName: playerName.trim(),
      status,
      injuryNote: injuryNote.trim(),
      replacementName: replacementName.trim(),
      purseImpact: purseImpact.trim(),
      updatedAt: new Date().toISOString(),
    };
    saveRecords([item, ...records]);
    setPlayerName('');
    setInjuryNote('');
    setReplacementName('');
    setPurseImpact('');
  };

  const updateStatus = (id: string, nextStatus: AvailabilityStatus) => {
    saveRecords(records.map((r) => (r.id === id ? { ...r, status: nextStatus, updatedAt: new Date().toISOString() } : r)));
  };

  const handleDelete = (id: string) => {
    saveRecords(records.filter((r) => r.id !== id));
  };

  return (
    <div className="w-full text-white space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-black flex items-center gap-2">
          <HeartPulse className="w-6 h-6 text-rose-400" />
          Injury &amp; Replacement Tracker
        </h1>
        <p className="text-sm text-gray-400 mt-1">
          Log player availability (Fit, Doubtful, Ruled Out), injury details, official replacement signings, and purse adjustments.
        </p>
      </div>

      <form onSubmit={handleAdd} className="rounded-2xl bg-slate-900/70 border border-white/10 p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-400 mb-1">Franchise</label>
            <select
              value={teamCode}
              onChange={(e) => {
                setTeamCode(e.target.value);
                setPlayerName('');
              }}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/10 text-sm text-white"
            >
              {IPL_2027_TEAMS.map((t) => (
                <option key={t.id} value={t.shortName}>
                  {t.name} ({t.shortName})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-400 mb-1">Player</label>
            <input
              list="team-players-datalist"
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              placeholder="Select or type player name"
              required
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/10 text-sm text-white"
            />
            <datalist id="team-players-datalist">
              {teamPlayers.map((p) => (
                <option key={p.id} value={p.name} />
              ))}
            </datalist>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-400 mb-1">Availability Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as AvailabilityStatus)}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/10 text-sm text-white"
            >
              <option value="Doubtful">Doubtful</option>
              <option value="Ruled Out">Ruled Out</option>
              <option value="Fit">Fit</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-400 mb-1">Injury / Recovery Note</label>
            <input
              type="text"
              value={injuryNote}
              onChange={(e) => setInjuryNote(e.target.value)}
              placeholder="e.g. Side strain — expected back Match 4"
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/10 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-400 mb-1">Replacement Signed (if Ruled Out)</label>
            <input
              type="text"
              value={replacementName}
              onChange={(e) => setReplacementName(e.target.value)}
              placeholder="e.g. Blessing Muzarabani"
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/10 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-400 mb-1">Purse Impact</label>
            <input
              type="text"
              value={purseImpact}
              onChange={(e) => setPurseImpact(e.target.value)}
              placeholder="e.g. ₹2.00 Cr"
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/10 text-sm text-white"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-amber-400 text-black text-xs font-black uppercase tracking-wider hover:brightness-110 flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> Log Injury Entry
          </button>
        </div>
      </form>

      <div className="rounded-2xl bg-slate-900/70 border border-white/10 p-5 space-y-3">
        <h2 className="text-lg font-bold">Tracked Injuries &amp; Replacements ({records.length})</h2>
        {records.length === 0 ? (
          <p className="text-sm text-gray-400 py-6 text-center">No injuries logged yet.</p>
        ) : (
          <div className="space-y-2.5">
            {records.map((r) => (
              <div
                key={r.id}
                className="p-4 rounded-xl bg-slate-950/60 border border-white/10 flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-white/10 text-xs font-black text-amber-300">
                      {r.teamShortName}
                    </span>
                    <span className="font-bold text-white">{r.playerName}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                        r.status === 'Fit'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : r.status === 'Doubtful'
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'bg-rose-500/20 text-rose-300'
                      }`}
                    >
                      {r.status === 'Fit' ? <CheckCircle2 className="w-3 h-3 inline mr-1" /> : <AlertTriangle className="w-3 h-3 inline mr-1" />}
                      {r.status}
                    </span>
                  </div>
                  {(r.injuryNote || r.replacementName) && (
                    <p className="text-xs text-gray-400 mt-1">
                      {r.injuryNote}
                      {r.replacementName ? ` · Replacement: ${r.replacementName}${r.purseImpact ? ` (${r.purseImpact})` : ''}` : ''}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={r.status}
                    onChange={(e) => updateStatus(r.id, e.target.value as AvailabilityStatus)}
                    className="px-2.5 py-1 rounded bg-slate-900 border border-white/10 text-xs text-white"
                  >
                    <option value="Fit">Fit</option>
                    <option value="Doubtful">Doubtful</option>
                    <option value="Ruled Out">Ruled Out</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => handleDelete(r.id)}
                    className="p-1.5 text-gray-400 hover:text-rose-400"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
