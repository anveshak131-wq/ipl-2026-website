'use client';

import type { Match, Team } from '@/types';
import { buildPlayoffBracket } from '@/lib/playoffBracket';
import { Trophy, Calendar, MapPin } from 'lucide-react';

interface PlayoffBracketProps {
  matches: Match[];
  standings?: Team[];
}

export default function PlayoffBracket({ matches, standings = [] }: PlayoffBracketProps) {
  const nodes = buildPlayoffBracket(matches, standings);

  return (
    <section className="rounded-3xl bg-slate-900/60 border border-amber-400/20 p-6 sm:p-8 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-amber-300 text-xs font-black uppercase tracking-wider mb-1">
            <Trophy className="w-4 h-4" />
            IPL 2027 Playoff Bracket
          </div>
          <h3 className="text-xl sm:text-2xl font-black text-white">
            Road to the Final
          </h3>
        </div>
        <span className="text-xs text-gray-400">
          Updates automatically from Points Table &amp; Playoff results
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {nodes.map((node) => (
          <div
            key={node.type}
            className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 ${
              node.type === 'final'
                ? 'bg-gradient-to-br from-amber-500/15 via-slate-950/80 to-slate-950 border-amber-400/40'
                : 'bg-slate-950/70 border-white/10'
            }`}
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-xs font-black uppercase tracking-wider text-amber-300">
                  {node.label}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                    node.status === 'completed'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : node.status === 'confirmed'
                      ? 'bg-sky-500/20 text-sky-300'
                      : 'bg-white/10 text-gray-300'
                  }`}
                >
                  {node.status}
                </span>
              </div>

              <div className="text-base font-black text-white">
                {node.team1Name} <span className="text-gray-500 text-xs">vs</span> {node.team2Name}
              </div>
              <p className="text-[11px] text-gray-400 mt-1">{node.subtitle}</p>
            </div>

            <div className="pt-2 border-t border-white/10 text-[11px] text-gray-400 space-y-1">
              <div className="flex items-center gap-1.5">
                <Calendar className="w-3 h-3 text-amber-400 shrink-0" />
                <span>{node.date} · {node.time}</span>
              </div>
              <div className="flex items-center gap-1.5 truncate">
                <MapPin className="w-3 h-3 text-emerald-400 shrink-0" />
                <span className="truncate">{node.venue}</span>
              </div>
              {node.winnerName && (
                <div className="text-emerald-300 font-bold pt-0.5">
                  Winner: {node.winnerName} ✓
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
