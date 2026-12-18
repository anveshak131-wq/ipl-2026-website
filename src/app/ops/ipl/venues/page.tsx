'use client';

import { useState, useEffect } from 'react';
import { IPL_STADIUMS, IplStadiumInfo } from '@/data/iplStadiums';
import IplStadiumModal from '@/components/ipl/IplStadiumModal';
import { MapPin, Save, RotateCcw, Eye, Plus, CheckCircle2 } from 'lucide-react';

export default function AdminIplVenuesPage() {
  const [stadiums, setStadiums] = useState<IplStadiumInfo[]>(IPL_STADIUMS);
  const [selectedId, setSelectedId] = useState<string>(IPL_STADIUMS[0].id);
  const [previewStadium, setPreviewStadium] = useState<IplStadiumInfo | null>(null);
  const [savedToast, setSavedToast] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('admin_ipl_stadiums_2027');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setStadiums(parsed);
          setSelectedId(parsed[0].id);
        }
      }
    } catch {
      // ignore
    }
  }, []);

  const current = stadiums.find((s) => s.id === selectedId) || stadiums[0];

  const updateCurrent = (updater: (prev: IplStadiumInfo) => IplStadiumInfo) => {
    setStadiums((prev) => prev.map((s) => (s.id === current.id ? updater(s) : s)));
  };

  const handleSaveAll = () => {
    try {
      localStorage.setItem('admin_ipl_stadiums_2027', JSON.stringify(stadiums));
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 2500);
    } catch {
      // ignore
    }
  };

  const handleReset = () => {
    setStadiums(IPL_STADIUMS);
    setSelectedId(IPL_STADIUMS[0].id);
    try {
      localStorage.removeItem('admin_ipl_stadiums_2027');
    } catch {
      // ignore
    }
  };

  const handleAddVenue = () => {
    const id = `custom_venue_${Date.now()}`;
    const newVenue: IplStadiumInfo = {
      ...IPL_STADIUMS[0],
      id,
      shortName: 'New Venue',
      officialName: 'New Cricket Stadium',
      alternateName: 'Alternate Home Ground',
      city: 'City, State',
      isPrimary: false,
      ipl2027Role: 'Secondary Home Ground',
      highlights: ['Added via IPL Admin Venues Manager.'],
    };
    setStadiums((prev) => [...prev, newVenue]);
    setSelectedId(id);
  };

  return (
    <div className="w-full text-white space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black flex items-center gap-2">
            <MapPin className="w-6 h-6 text-amber-400" />
            IPL 2027 Venues &amp; Grounds Manager
          </h1>
          <p className="text-sm text-gray-400 mt-1">
            Manage all 15 primary &amp; secondary IPL home grounds, pitch reports, boundary dimensions, and stadium images.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleAddVenue}
            className="px-3.5 py-2 rounded-lg bg-slate-800 border border-white/10 text-xs font-bold hover:bg-slate-700 flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> Add Venue
          </button>
          <button
            type="button"
            onClick={() => setPreviewStadium(current)}
            className="px-3.5 py-2 rounded-lg bg-blue-600/20 border border-blue-500/30 text-blue-300 text-xs font-bold hover:bg-blue-600/30 flex items-center gap-1.5"
          >
            <Eye className="w-4 h-4" /> Preview Dossier
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="px-3.5 py-2 rounded-lg bg-slate-800 border border-white/10 text-gray-300 text-xs font-bold hover:bg-slate-700 flex items-center gap-1.5"
          >
            <RotateCcw className="w-4 h-4" /> Reset
          </button>
          <button
            type="button"
            onClick={handleSaveAll}
            className="px-4 py-2 rounded-lg bg-amber-400 text-black text-xs font-black uppercase tracking-wider hover:brightness-110 flex items-center gap-1.5"
          >
            {savedToast ? <CheckCircle2 className="w-4 h-4" /> : <Save className="w-4 h-4" />}
            {savedToast ? 'Saved!' : 'Save All'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Venue Selector Sidebar */}
        <div className="bg-slate-900/70 border border-white/10 rounded-2xl p-3 space-y-1.5 max-h-[75vh] overflow-y-auto">
          {stadiums.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSelectedId(s.id)}
              className={`w-full text-left px-3 py-2.5 rounded-xl border transition-all ${
                s.id === current.id
                  ? 'bg-amber-400/15 border-amber-400/50 text-white'
                  : 'bg-slate-950/40 border-transparent text-gray-300 hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold truncate">{s.officialName}</span>
                <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-white/10 text-amber-300 shrink-0">
                  {s.homeTeamShortName}
                </span>
              </div>
              <div className="text-[11px] text-gray-400 truncate mt-0.5">
                {s.city} · {s.isPrimary ? 'Primary' : 'Secondary'}
              </div>
            </button>
          ))}
        </div>

        {/* Editor Form */}
        <div className="lg:col-span-3 bg-slate-900/70 border border-white/10 rounded-2xl p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Official Stadium Name</label>
              <input
                type="text"
                value={current.officialName}
                onChange={(e) => updateCurrent((p) => ({ ...p, officialName: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/10 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">City &amp; State</label>
              <input
                type="text"
                value={current.city}
                onChange={(e) => updateCurrent((p) => ({ ...p, city: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/10 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Home Team Code</label>
              <input
                type="text"
                value={current.homeTeamShortName}
                onChange={(e) => updateCurrent((p) => ({ ...p, homeTeamShortName: e.target.value.toUpperCase() }))}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/10 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Capacity</label>
              <input
                type="text"
                value={current.capacityNumeric}
                onChange={(e) =>
                  updateCurrent((p) => ({
                    ...p,
                    capacityNumeric: e.target.value,
                    capacity: `${e.target.value} spectators`,
                  }))
                }
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/10 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Image URL (SVG or JPG)</label>
              <input
                type="text"
                value={current.image}
                onChange={(e) => updateCurrent((p) => ({ ...p, image: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/10 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Operator</label>
              <input
                type="text"
                value={current.operator}
                onChange={(e) => updateCurrent((p) => ({ ...p, operator: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/10 text-sm text-white"
              />
            </div>
          </div>

          <div className="border-t border-white/10 pt-5 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Pitch Soil</label>
              <input
                type="text"
                value={current.pitch.soilType}
                onChange={(e) =>
                  updateCurrent((p) => ({ ...p, pitch: { ...p.pitch, soilType: e.target.value } }))
                }
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/10 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Avg 1st Innings</label>
              <input
                type="text"
                value={current.pitch.avgFirstInnings}
                onChange={(e) =>
                  updateCurrent((p) => ({ ...p, pitch: { ...p.pitch, avgFirstInnings: e.target.value } }))
                }
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/10 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Pace Share % (Spin = 100 - Pace)</label>
              <input
                type="number"
                min={0}
                max={100}
                value={current.pitch.paceSharePct}
                onChange={(e) => {
                  const pace = Math.min(100, Math.max(0, Number(e.target.value) || 0));
                  updateCurrent((p) => ({
                    ...p,
                    pitch: { ...p.pitch, paceSharePct: pace, spinSharePct: 100 - pace },
                  }));
                }}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/10 text-sm text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Straight</label>
              <input
                type="text"
                value={current.dimensions.straight}
                onChange={(e) =>
                  updateCurrent((p) => ({ ...p, dimensions: { ...p.dimensions, straight: e.target.value } }))
                }
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/10 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Square</label>
              <input
                type="text"
                value={current.dimensions.square}
                onChange={(e) =>
                  updateCurrent((p) => ({ ...p, dimensions: { ...p.dimensions, square: e.target.value } }))
                }
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/10 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Behind Square</label>
              <input
                type="text"
                value={current.dimensions.behindSquare}
                onChange={(e) =>
                  updateCurrent((p) => ({ ...p, dimensions: { ...p.dimensions, behindSquare: e.target.value } }))
                }
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/10 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Ground Type</label>
              <select
                value={current.isPrimary ? 'primary' : 'secondary'}
                onChange={(e) =>
                  updateCurrent((p) => ({ ...p, isPrimary: e.target.value === 'primary' }))
                }
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/10 text-sm text-white"
              >
                <option value="primary">Primary Home</option>
                <option value="secondary">Secondary Home</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Surface Report</label>
              <textarea
                rows={2}
                value={current.pitch.surfaceSummary}
                onChange={(e) =>
                  updateCurrent((p) => ({ ...p, pitch: { ...p.pitch, surfaceSummary: e.target.value } }))
                }
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/10 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Dew Factor</label>
              <textarea
                rows={2}
                value={current.pitch.dewFactor}
                onChange={(e) =>
                  updateCurrent((p) => ({ ...p, pitch: { ...p.pitch, dewFactor: e.target.value } }))
                }
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/10 text-sm text-white"
              />
            </div>
          </div>
        </div>
      </div>

      <IplStadiumModal stadium={previewStadium} onClose={() => setPreviewStadium(null)} />
    </div>
  );
}
