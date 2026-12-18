'use client';

import { useEffect } from 'react';
import {
  X,
  MapPin,
  Users,
  Calendar,
  Compass,
  Droplets,
  Flame,
  TrendingUp,
  Layers,
  Award,
  Building2,
} from 'lucide-react';
import type { IplStadiumInfo } from '@/data/iplStadiums';

interface IplStadiumModalProps {
  stadium: IplStadiumInfo | null;
  onClose: () => void;
}

export default function IplStadiumModal({ stadium, onClose }: IplStadiumModalProps) {
  useEffect(() => {
    if (!stadium) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stadium, onClose]);

  if (!stadium) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-md"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="ipl-stadium-modal-title"
    >
      <div
        className="relative w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-3xl bg-gradient-to-br from-[#0e1526] via-[#0b1020] to-[#080b14] border border-white/15 shadow-2xl text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative h-56 sm:h-64 w-full overflow-hidden rounded-t-3xl bg-slate-950">
          <img
            src={stadium.image}
            alt={stadium.officialName}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0b1020] via-[#0b1020]/55 to-transparent" />

          <button
            type="button"
            onClick={onClose}
            aria-label="Close stadium dossier"
            className="absolute top-4 right-4 p-2 rounded-full bg-black/60 hover:bg-black/85 border border-white/20 text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="absolute bottom-4 left-5 right-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-200 text-[11px] font-bold uppercase tracking-wider mb-2">
                <MapPin className="w-3 h-3" />
                {stadium.homeTeamShortName} • {stadium.isPrimary ? 'Primary Home Ground' : 'Secondary Home Ground'}
              </div>
              <h2 id="ipl-stadium-modal-title" className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                {stadium.officialName}
              </h2>
              <p className="text-xs sm:text-sm text-gray-300 mt-0.5">
                {stadium.alternateName} • {stadium.city}
              </p>
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-black/60 border border-white/15 text-xs font-semibold text-amber-200">
              {stadium.ipl2027Role}
            </div>
          </div>
        </div>

        <div className="p-5 sm:p-7 space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] text-gray-400 uppercase tracking-wider font-semibold">
                <Users className="w-3.5 h-3.5 text-amber-300" />
                Capacity
              </div>
              <div className="mt-1 text-lg font-black text-white">{stadium.capacityNumeric}</div>
              <div className="text-[11px] text-gray-400">{stadium.established}</div>
            </div>

            <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] text-gray-400 uppercase tracking-wider font-semibold">
                <Layers className="w-3.5 h-3.5 text-emerald-300" />
                Pitch Soil
              </div>
              <div className="mt-1 text-sm font-bold text-white leading-snug">{stadium.pitch.soilType}</div>
              <div className="text-[11px] text-emerald-300/90 mt-0.5">True T20 carry</div>
            </div>

            <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] text-gray-400 uppercase tracking-wider font-semibold">
                <TrendingUp className="w-3.5 h-3.5 text-sky-300" />
                Avg 1st Inns
              </div>
              <div className="mt-1 text-lg font-black text-white">{stadium.pitch.avgFirstInnings}</div>
              <div className="text-[11px] text-gray-400">IPL T20 par score</div>
            </div>

            <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] text-gray-400 uppercase tracking-wider font-semibold">
                <Droplets className="w-3.5 h-3.5 text-cyan-300" />
                Dew Effect
              </div>
              <div className="mt-1 text-sm font-bold text-white leading-snug">
                {stadium.pitch.dewFactor.toLowerCase().includes('heavy') ? 'High Evening Dew' : 'Moderate Dew'}
              </div>
              <div className="text-[11px] text-cyan-300/90 mt-0.5">{stadium.pitch.chaseAdvantage}</div>
            </div>
          </div>

          <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-5 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h3 className="text-base font-extrabold text-white flex items-center gap-2">
                <Flame className="w-4 h-4 text-amber-400" />
                Pitch &amp; Conditions Report
              </h3>
              <span className="text-xs px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-200 font-semibold">
                7:30 PM IST Conditions
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-300 leading-relaxed">
              <div className="space-y-2.5">
                <p>
                  <span className="text-white font-semibold">Surface: </span>
                  {stadium.pitch.surfaceSummary}
                </p>
                <p>
                  <span className="text-white font-semibold">Batting: </span>
                  {stadium.pitch.battingVerdict}
                </p>
              </div>
              <div className="space-y-2.5">
                <p>
                  <span className="text-white font-semibold">Pace &amp; Spin: </span>
                  {stadium.pitch.paceAndSpin}
                </p>
                <p>
                  <span className="text-white font-semibold">Dew Factor: </span>
                  {stadium.pitch.dewFactor}
                </p>
              </div>
            </div>

            <div className="pt-2">
              <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                <span className="text-sky-300">Pace Share ({stadium.pitch.paceSharePct}%)</span>
                <span className="text-pink-300">Spin Share ({stadium.pitch.spinSharePct}%)</span>
              </div>
              <div className="h-2.5 w-full rounded-full overflow-hidden bg-white/10 flex">
                <div
                  className="h-full bg-gradient-to-r from-sky-500 to-cyan-400"
                  style={{ width: `${stadium.pitch.paceSharePct}%` }}
                />
                <div
                  className="h-full bg-gradient-to-r from-purple-500 to-pink-500"
                  style={{ width: `${stadium.pitch.spinSharePct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-4 space-y-3">
              <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                <Compass className="w-4 h-4 text-emerald-400" />
                Ground Dimensions
              </h3>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-black/30 border border-white/10 p-2.5">
                  <div className="text-[10px] uppercase text-gray-400 font-semibold">Straight</div>
                  <div className="text-sm font-black text-white mt-0.5">{stadium.dimensions.straight}</div>
                </div>
                <div className="rounded-xl bg-black/30 border border-white/10 p-2.5">
                  <div className="text-[10px] uppercase text-gray-400 font-semibold">Square</div>
                  <div className="text-sm font-black text-white mt-0.5">{stadium.dimensions.square}</div>
                </div>
                <div className="rounded-xl bg-black/30 border border-white/10 p-2.5">
                  <div className="text-[10px] uppercase text-gray-400 font-semibold">Behind Sq</div>
                  <div className="text-sm font-black text-white mt-0.5">{stadium.dimensions.behindSquare}</div>
                </div>
              </div>
              <p className="text-xs text-gray-300">
                <span className="text-white font-semibold">Outfield: </span>
                {stadium.dimensions.outfield}
              </p>
              <p className="text-xs text-gray-400 flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-amber-300" />
                Operator: <span className="text-gray-200">{stadium.operator}</span>
              </p>
            </div>

            <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-4 space-y-3">
              <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                <Award className="w-4 h-4 text-amber-400" />
                IPL 2027 Venue Highlights
              </h3>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-200 bg-amber-500/10 border border-amber-400/25 px-2.5 py-1 rounded-lg">
                <Calendar className="w-3.5 h-3.5" />
                {stadium.homeTeamName} ({stadium.homeTeamShortName})
              </div>
              <ul className="space-y-2 text-xs text-gray-300">
                {stadium.highlights.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-amber-400 shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
