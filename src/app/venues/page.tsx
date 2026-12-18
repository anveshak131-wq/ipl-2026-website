'use client';

import { useState, useMemo, useEffect } from 'react';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import { IPL_STADIUMS, IplStadiumInfo } from '@/data/iplStadiums';
import IplStadiumModal from '@/components/ipl/IplStadiumModal';
import { MapPin, Users, Layers, TrendingUp, Droplets, Sparkles } from 'lucide-react';

export default function IplVenuesPage() {
  const [stadiums, setStadiums] = useState<IplStadiumInfo[]>(IPL_STADIUMS);
  const [selectedTeam, setSelectedTeam] = useState<string>('ALL');
  const [activeStadium, setActiveStadium] = useState<IplStadiumInfo | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('admin_ipl_stadiums_2027');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) setStadiums(parsed);
      }
    } catch {
      // use default IPL_STADIUMS
    }
  }, []);

  const teams = useMemo(
    () => ['ALL', ...Array.from(new Set(stadiums.map((s) => s.homeTeamShortName)))],
    [stadiums]
  );

  const filtered = useMemo(
    () =>
      selectedTeam === 'ALL'
        ? stadiums
        : stadiums.filter((s) => s.homeTeamShortName === selectedTeam),
    [stadiums, selectedTeam]
  );

  return (
    <div className="min-h-screen bg-[#060912] text-white flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-10">
        <div className="mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/10 border border-amber-400/30 text-amber-300 text-xs font-black uppercase tracking-wider mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            IPL 2027 Grounds &amp; Pitch Dossier
          </div>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight">
            All 10 Franchises&apos; Home Grounds &amp; Alternate Venues
          </h1>
          <p className="text-sm text-gray-400 mt-2 max-w-2xl">
            Explore pitch soil profiles, average 1st-innings scores, evening dew impact, pace vs. spin share, and boundary dimensions across all {stadiums.length} IPL 2027 stadiums.
          </p>
        </div>

        {/* Team Filter Pills */}
        <div className="flex flex-wrap gap-2 mb-8">
          {teams.map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => setSelectedTeam(code)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider transition-all border ${
                selectedTeam === code
                  ? 'bg-amber-400 text-black border-amber-400'
                  : 'bg-white/5 text-gray-300 border-white/10 hover:bg-white/10'
              }`}
            >
              {code === 'ALL' ? `All Grounds (${stadiums.length})` : code}
            </button>
          ))}
        </div>

        {/* Stadium Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((stadium) => (
            <button
              key={stadium.id}
              type="button"
              onClick={() => setActiveStadium(stadium)}
              className="text-left group rounded-3xl bg-slate-900/60 border border-white/10 hover:border-amber-400/50 overflow-hidden transition-all shadow-xl flex flex-col"
            >
              <div className="relative h-44 w-full overflow-hidden bg-slate-950">
                <img
                  src={stadium.image}
                  alt={stadium.officialName}
                  className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent" />
                <div className="absolute top-3 left-3 flex items-center gap-1.5">
                  <span className="px-2.5 py-1 rounded-full bg-black/70 border border-white/15 text-[10px] font-black uppercase tracking-wider text-amber-300">
                    {stadium.homeTeamShortName}
                  </span>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                      stadium.isPrimary
                        ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                        : 'bg-sky-500/20 border-sky-400/40 text-sky-300'
                    }`}
                  >
                    {stadium.isPrimary ? 'Primary' : 'Secondary'}
                  </span>
                </div>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div>
                  <h2 className="text-lg font-black text-white group-hover:text-amber-300 transition-colors">
                    {stadium.officialName}
                  </h2>
                  <p className="text-xs text-gray-400 flex items-center gap-1 mt-1">
                    <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    {stadium.city}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-xl bg-white/[0.04] p-2.5 border border-white/5">
                    <div className="text-[10px] text-gray-400 flex items-center gap-1">
                      <Users className="w-3 h-3 text-amber-300" /> Capacity
                    </div>
                    <div className="font-bold text-white mt-0.5">{stadium.capacityNumeric}</div>
                  </div>
                  <div className="rounded-xl bg-white/[0.04] p-2.5 border border-white/5">
                    <div className="text-[10px] text-gray-400 flex items-center gap-1">
                      <TrendingUp className="w-3 h-3 text-sky-300" /> Avg 1st Inns
                    </div>
                    <div className="font-bold text-white mt-0.5">{stadium.pitch.avgFirstInnings}</div>
                  </div>
                  <div className="rounded-xl bg-white/[0.04] p-2.5 border border-white/5">
                    <div className="text-[10px] text-gray-400 flex items-center gap-1">
                      <Layers className="w-3 h-3 text-emerald-300" /> Soil
                    </div>
                    <div className="font-bold text-white mt-0.5 truncate">{stadium.pitch.soilType}</div>
                  </div>
                  <div className="rounded-xl bg-white/[0.04] p-2.5 border border-white/5">
                    <div className="text-[10px] text-gray-400 flex items-center gap-1">
                      <Droplets className="w-3 h-3 text-cyan-300" /> Pace / Spin
                    </div>
                    <div className="font-bold text-white mt-0.5">
                      {stadium.pitch.paceSharePct}% / {stadium.pitch.spinSharePct}%
                    </div>
                  </div>
                </div>
              </div>
            </button>
          ))}
        </div>
      </main>
      <Footer />

      <IplStadiumModal stadium={activeStadium} onClose={() => setActiveStadium(null)} />
    </div>
  );
}
