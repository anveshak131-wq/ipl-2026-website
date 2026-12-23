'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import type { Match, PlayoffType } from '@/types';
import { IPL_2027_TEAMS } from '@/lib/admin/ipl2027Teams';
import { IPL_STADIUMS } from '@/data/iplStadiums';
import PlayoffBracket from '@/components/matches/PlayoffBracket';
import {
  Calendar,
  Plus,
  Search,
  Edit2,
  Trash2,
  Radio,
  Upload,
  Sparkles,
  X,
  RefreshCw,
} from 'lucide-react';

interface MatchFormState {
  id?: string;
  team1Id: string;
  team2Id: string;
  date: string;
  time: string;
  venue: string;
  status: 'upcoming' | 'live' | 'completed';
  playoffType: PlayoffType;
  result: string;
}

const EMPTY_FORM: MatchFormState = {
  team1Id: '2',
  team2Id: '10',
  date: '2027-03-14',
  time: '19:30',
  venue: IPL_STADIUMS[0].officialName,
  status: 'upcoming',
  playoffType: null,
  result: '',
};

export default function AdminMatches() {
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [seasonFilter, setSeasonFilter] = useState<'2027' | '2026' | 'all'>('2027');
  const [statusFilter, setStatusFilter] = useState<'all' | 'upcoming' | 'live' | 'completed'>('all');
  const [teamFilter, setTeamFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showBracket, setShowBracket] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<MatchFormState>(EMPTY_FORM);

  const fetchMatches = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/matches?league=ipl');
      if (res.ok) {
        const data = await res.json();
        setMatches(Array.isArray(data) ? data : []);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMatches();
  }, []);

  const filteredMatches = useMemo(() => {
    return matches
      .filter((m) => {
        if ((m.league || 'ipl').toLowerCase() !== 'ipl') return false;
        if (seasonFilter !== 'all') {
          const yr = new Date(m.date).getFullYear();
          if (String(yr) !== seasonFilter) return false;
        }
        if (statusFilter !== 'all' && m.status !== statusFilter) return false;
        if (teamFilter !== 'all') {
          const t1 = m.team1?.shortName || '';
          const t2 = m.team2?.shortName || '';
          if (t1 !== teamFilter && t2 !== teamFilter) return false;
        }
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const hay = `${m.team1?.shortName} ${m.team1?.name} ${m.team2?.shortName} ${m.team2?.name} ${m.venue} ${m.date}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [matches, seasonFilter, statusFilter, teamFilter, searchQuery]);

  const counts = useMemo(() => {
    const base = matches.filter((m) => {
      if ((m.league || 'ipl').toLowerCase() !== 'ipl') return false;
      if (seasonFilter === 'all') return true;
      return String(new Date(m.date).getFullYear()) === seasonFilter;
    });
    return {
      total: base.length,
      upcoming: base.filter((m) => m.status === 'upcoming').length,
      live: base.filter((m) => m.status === 'live').length,
      completed: base.filter((m) => m.status === 'completed').length,
    };
  }, [matches, seasonFilter]);

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (m: Match) => {
    setForm({
      id: m.id,
      team1Id: String(m.team1?.id || '2'),
      team2Id: String(m.team2?.id || '10'),
      date: (m.date || '').slice(0, 10),
      time: m.time || '19:30',
      venue: m.venue || IPL_STADIUMS[0].officialName,
      status: m.status || 'upcoming',
      playoffType: m.playoffType || null,
      result: m.result || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const token = localStorage.getItem('adminToken') || localStorage.getItem('auth_token');
      const t1 = IPL_2027_TEAMS.find((t) => t.id === form.team1Id);
      const t2 = IPL_2027_TEAMS.find((t) => t.id === form.team2Id);
      const payload = {
        ...(form.id ? { id: form.id } : {}),
        league: 'ipl',
        date: form.date,
        time: form.time,
        venue: form.venue,
        status: form.status,
        playoffType: form.playoffType,
        result: form.result || undefined,
        team1Id: form.team1Id,
        team2Id: form.team2Id,
        team1: t1
          ? { id: t1.id, name: t1.name, shortName: t1.shortName, logo: '' }
          : { id: 'tbd-1', name: 'TBD', shortName: 'TBD', logo: '' },
        team2: t2
          ? { id: t2.id, name: t2.name, shortName: t2.shortName, logo: '' }
          : { id: 'tbd-2', name: 'TBD', shortName: 'TBD', logo: '' },
      };

      const res = await fetch('/api/matches', {
        method: form.id ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        setModalOpen(false);
        await fetchMatches();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this match?')) return;
    const token = localStorage.getItem('adminToken') || localStorage.getItem('auth_token');
    const res = await fetch(`/api/matches?id=${encodeURIComponent(id)}&league=ipl`, {
      method: 'DELETE',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (res.ok) {
      setMatches((prev) => prev.filter((m) => m.id !== id));
    }
  };

  return (
    <div className="w-full text-white space-y-6">
      {/* Clean Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black flex items-center gap-2">
            <Calendar className="w-6 h-6 text-amber-400" />
            IPL Matches &amp; Schedule
          </h1>
          <p className="text-sm text-gray-400 mt-1">
            {counts.total} fixtures ({counts.upcoming} upcoming · {counts.live} live · {counts.completed} completed)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={seasonFilter}
            onChange={(e) => setSeasonFilter(e.target.value as '2027' | '2026' | 'all')}
            className="px-3 py-2 rounded-lg bg-slate-900 border border-white/15 text-xs font-bold text-white"
          >
            <option value="2027">IPL 2027</option>
            <option value="2026">IPL 2026 (Archive)</option>
            <option value="all">All Seasons</option>
          </select>

          <button
            type="button"
            onClick={() => setShowBracket((v) => !v)}
            className="px-3.5 py-2 rounded-lg bg-slate-800 border border-white/10 text-xs font-bold hover:bg-slate-700 flex items-center gap-1.5"
          >
            <Sparkles className="w-4 h-4 text-amber-300" />
            {showBracket ? 'Hide Bracket' : 'Playoff Bracket'}
          </button>

          <Link
            href="/zk-94m7-v3qx/ipl/schedule-importer"
            className="px-3.5 py-2 rounded-lg bg-slate-800 border border-white/10 text-xs font-bold hover:bg-slate-700 flex items-center gap-1.5"
          >
            <Upload className="w-4 h-4 text-emerald-400" />
            Bulk Import
          </Link>

          <button
            type="button"
            onClick={fetchMatches}
            className="p-2 rounded-lg bg-slate-800 border border-white/10 text-gray-300 hover:bg-slate-700"
            title="Refresh"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>

          <button
            type="button"
            onClick={openCreate}
            className="px-4 py-2 rounded-lg bg-amber-400 text-black text-xs font-black uppercase tracking-wider hover:brightness-110 flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> Add Match
          </button>
        </div>
      </div>

      {showBracket && <PlayoffBracket matches={filteredMatches} />}

      {/* Single-Row Filter Bar */}
      <div className="rounded-2xl bg-slate-900/70 border border-white/10 p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search team, venue, or date..."
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-950 border border-white/10 text-sm text-white"
          />
        </div>

        <div className="flex gap-1.5">
          {(['all', 'upcoming', 'live', 'completed'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize ${
                statusFilter === st ? 'bg-amber-400 text-black' : 'bg-slate-950 text-gray-300 border border-white/10'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <select
          value={teamFilter}
          onChange={(e) => setTeamFilter(e.target.value)}
          className="px-3 py-2 rounded-lg bg-slate-950 border border-white/10 text-xs font-semibold text-white"
        >
          <option value="all">All Teams</option>
          {IPL_2027_TEAMS.map((t) => (
            <option key={t.id} value={t.shortName}>
              {t.shortName}
            </option>
          ))}
        </select>
      </div>

      {/* Clean Fixtures Table */}
      <div className="rounded-2xl bg-slate-900/70 border border-white/10 overflow-hidden">
        {loading ? (
          <div className="py-12 text-center text-gray-400 text-sm">Loading matches...</div>
        ) : filteredMatches.length === 0 ? (
          <div className="py-12 text-center space-y-3">
            <p className="text-gray-300 font-semibold">No {seasonFilter === 'all' ? '' : seasonFilter} matches found.</p>
            <div className="flex justify-center gap-2">
              <button
                type="button"
                onClick={openCreate}
                className="px-4 py-2 rounded-lg bg-amber-400 text-black text-xs font-black uppercase"
              >
                + Add Match
              </button>
              <Link
                href="/zk-94m7-v3qx/ipl/schedule-importer"
                className="px-4 py-2 rounded-lg bg-slate-800 border border-white/10 text-xs font-bold text-white"
              >
                Bulk Import Excel/CSV
              </Link>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950/60 text-gray-400 border-b border-white/10">
                <tr>
                  <th className="py-3 px-4">Matchup</th>
                  <th className="py-3 px-4">Date &amp; IST</th>
                  <th className="py-3 px-4">Venue</th>
                  <th className="py-3 px-4">Stage</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredMatches.map((m) => (
                  <tr key={m.id} className="hover:bg-white/[0.03]">
                    <td className="py-3 px-4 font-bold text-sm text-white">
                      {m.team1?.shortName || 'TBD'} <span className="text-gray-500 text-xs">vs</span>{' '}
                      {m.team2?.shortName || 'TBD'}
                      {m.result && <div className="text-[11px] font-normal text-gray-400 mt-0.5">{m.result}</div>}
                    </td>
                    <td className="py-3 px-4 text-gray-300 whitespace-nowrap">
                      {m.date} · {m.time || '19:30'}
                    </td>
                    <td className="py-3 px-4 text-gray-300 max-w-[220px] truncate">{m.venue || 'TBA'}</td>
                    <td className="py-3 px-4">
                      {m.playoffType ? (
                        <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold uppercase text-[10px]">
                          {m.playoffType}
                        </span>
                      ) : (
                        <span className="text-gray-500">League</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          m.status === 'live'
                            ? 'bg-rose-500/20 text-rose-300'
                            : m.status === 'completed'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-sky-500/20 text-sky-300'
                        }`}
                      >
                        {m.status}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          href={`/zk-94m7-v3qx/ipl/live-score?matchId=${encodeURIComponent(m.id)}`}
                          className="p-1.5 rounded bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
                          title="Open Live Scorer"
                        >
                          <Radio className="w-3.5 h-3.5" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => openEdit(m)}
                          className="p-1.5 rounded bg-slate-800 text-gray-300 hover:text-white"
                          title="Edit"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(m.id)}
                          className="p-1.5 rounded bg-slate-800 text-gray-400 hover:text-rose-400"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 1-Step Add / Edit Match Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-slate-900 border border-white/15 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-black">{form.id ? 'Edit Match' : 'Add Match'}</h2>
              <button type="button" onClick={() => setModalOpen(false)} className="text-gray-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Team 1</label>
                  <select
                    value={form.team1Id}
                    onChange={(e) => setForm({ ...form, team1Id: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/10 text-sm text-white"
                  >
                    <option value="tbd-1">TBD</option>
                    {IPL_2027_TEAMS.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.shortName} - {t.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Team 2</label>
                  <select
                    value={form.team2Id}
                    onChange={(e) => setForm({ ...form, team2Id: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/10 text-sm text-white"
                  >
                    <option value="tbd-2">TBD</option>
                    {IPL_2027_TEAMS.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.shortName} - {t.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Date</label>
                  <input
                    type="date"
                    required
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/10 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Time (IST)</label>
                  <input
                    type="text"
                    required
                    value={form.time}
                    onChange={(e) => setForm({ ...form, time: e.target.value })}
                    placeholder="19:30"
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/10 text-sm text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-gray-400 mb-1">Venue</label>
                <input
                  list="ipl-stadiums-list"
                  value={form.venue}
                  onChange={(e) => setForm({ ...form, venue: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/10 text-sm text-white"
                />
                <datalist id="ipl-stadiums-list">
                  {IPL_STADIUMS.map((s) => (
                    <option key={s.id} value={`${s.officialName}, ${s.city.split(',')[0]}`} />
                  ))}
                </datalist>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Stage</label>
                  <select
                    value={form.playoffType || ''}
                    onChange={(e) => setForm({ ...form, playoffType: (e.target.value || null) as PlayoffType })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/10 text-sm text-white"
                  >
                    <option value="">League Match</option>
                    <option value="qualifier1">Qualifier 1</option>
                    <option value="eliminator">Eliminator</option>
                    <option value="qualifier2">Qualifier 2</option>
                    <option value="final">Final</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as MatchFormState['status'] })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/10 text-sm text-white"
                  >
                    <option value="upcoming">Upcoming</option>
                    <option value="live">Live</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
              </div>

              {form.status === 'completed' && (
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Result Summary</label>
                  <input
                    type="text"
                    value={form.result}
                    onChange={(e) => setForm({ ...form, result: e.target.value })}
                    placeholder="e.g. MI won by 6 wickets"
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/10 text-sm text-white"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-slate-800 text-xs font-bold text-gray-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg bg-amber-400 text-black text-xs font-black uppercase"
                >
                  {saving ? 'Saving...' : 'Save Match'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
