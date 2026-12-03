'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Swords, ArrowUpRight } from 'lucide-react';
import { getTeamH2HRecords } from '@/lib/iplH2HRecords';

interface TeamH2HMatrixProps {
  teamShortName: string;
  teamId?: string;
  primaryColor: string;
  secondaryColor: string;
}

type H2HFilter = 'all' | 'leading' | 'trailing';

export default function TeamH2HMatrix({
  teamShortName,
  teamId,
  primaryColor,
  secondaryColor,
}: TeamH2HMatrixProps) {
  const [filter, setFilter] = useState<H2HFilter>('all');

  const records = useMemo(() => {
    const raw = getTeamH2HRecords(teamShortName || teamId);
    return [...raw].sort((a, b) => b.totalMatches - a.totalMatches);
  }, [teamShortName, teamId]);

  const totals = useMemo(() => {
    return records.reduce(
      (acc, r) => {
        acc.played += r.totalMatches;
        acc.wins += r.wins;
        acc.losses += r.losses;
        acc.nr += r.noResult;
        return acc;
      },
      { played: 0, wins: 0, losses: 0, nr: 0 },
    );
  }, [records]);

  const filtered = useMemo(() => {
    if (filter === 'leading') return records.filter((r) => r.wins > r.losses);
    if (filter === 'trailing') return records.filter((r) => r.losses > r.wins);
    return records;
  }, [records, filter]);

  if (records.length === 0) return null;

  const overallWinPct = totals.played > 0 ? Math.round((totals.wins / totals.played) * 100) : 0;

  return (
    <div
      className="rounded-3xl backdrop-blur-xl p-6 sm:p-8 border shadow-xl space-y-6"
      style={{
        background: `linear-gradient(135deg, ${primaryColor}18, ${secondaryColor}18)`,
        borderColor: `${primaryColor}45`,
      }}
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-amber-300 mb-1">
            <Swords className="w-4 h-4" />
            <span>Rivalry Matrix</span>
          </div>
          <h3 className="text-2xl font-black text-white">
            {teamShortName} Head-to-Head vs All IPL Opponents
          </h3>
          <p className="text-xs text-white/60 mt-1">
            Overall IPL H2H: {totals.played} Matches · {totals.wins}W – {totals.losses}L
            {totals.nr > 0 ? ` – ${totals.nr} NR` : ''} ({overallWinPct}% win rate)
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-white/10 bg-black/30 p-1 self-start">
          {[
            { id: 'all', label: `All (${records.length})` },
            { id: 'leading', label: 'Winning Edge' },
            { id: 'trailing', label: 'Trailing' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setFilter(opt.id as H2HFilter)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                filter === opt.id
                  ? 'bg-white/15 text-white'
                  : 'text-white/60 hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((rec) => {
          const isLeading = rec.wins > rec.losses;
          const isTied = rec.wins === rec.losses;
          const badgeClasses = isLeading
            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
            : isTied
            ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
            : 'bg-rose-500/15 text-rose-300 border-rose-500/30';

          return (
            <Link
              key={rec.opponentShort}
              href={`/teams/${rec.opponentShort.toLowerCase()}`}
              className="group rounded-2xl border border-white/10 bg-slate-950/55 p-4 hover:border-white/25 hover:bg-slate-900/75 transition-all flex flex-col justify-between gap-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {rec.opponentLogo && (
                    <img
                      src={rec.opponentLogo}
                      alt={rec.opponentShort}
                      className="w-9 h-9 object-contain shrink-0"
                    />
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-black text-white group-hover:text-amber-200 transition-colors">
                        vs {rec.opponentShort}
                      </span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-white/40 group-hover:text-white transition-colors" />
                    </div>
                    <p className="text-[11px] text-white/55 truncate">
                      {rec.rivalryTitle || rec.opponentName}
                    </p>
                  </div>
                </div>

                <span className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold border ${badgeClasses}`}>
                  {rec.winPercentage}% Win
                </span>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-emerald-400">{rec.wins} Won</span>
                  <span className="text-white/50">{rec.totalMatches} Played</span>
                  <span className="text-rose-400">{rec.losses} Lost</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden flex">
                  <div
                    className="h-full bg-emerald-400"
                    style={{ width: `${rec.winPercentage}%` }}
                  />
                  <div
                    className="h-full bg-rose-400/80"
                    style={{ width: `${Math.max(0, 100 - rec.winPercentage)}%` }}
                  />
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
