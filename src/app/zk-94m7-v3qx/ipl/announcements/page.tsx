'use client';

import { useState, useEffect } from 'react';
import { Megaphone, Save, CheckCircle2 } from 'lucide-react';

interface AnnouncementConfig {
  enabled: boolean;
  badge: string;
  message: string;
  ctaLabel: string;
  ctaHref: string;
  tone: 'amber' | 'emerald' | 'rose';
}

const DEFAULT_CONFIG: AnnouncementConfig = {
  enabled: true,
  badge: 'IPL 2027',
  message: 'Goa Mini-Auction Complete — Explore all 10 finalized squads & 15 home grounds!',
  ctaLabel: 'Explore Squads',
  ctaHref: '/teams',
  tone: 'amber',
};

export default function AdminAnnouncementsPage() {
  const [config, setConfig] = useState<AnnouncementConfig>(DEFAULT_CONFIG);
  const [savedToast, setSavedToast] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('admin_site_announcement_2027');
      if (saved) setConfig({ ...DEFAULT_CONFIG, ...JSON.parse(saved) });
    } catch {
      // ignore
    }
  }, []);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      localStorage.setItem('admin_site_announcement_2027', JSON.stringify(config));
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 2500);
    } catch {
      // ignore
    }
  };

  return (
    <div className="w-full text-white space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-black flex items-center gap-2">
          <Megaphone className="w-6 h-6 text-amber-400" />
          Breaking Ticker &amp; Hero Banner Manager
        </h1>
        <p className="text-sm text-gray-400 mt-1">
          Configure sitewide breaking news banners, hero announcements, and quick action links.
        </p>
      </div>

      {/* Live Preview */}
      <div className="rounded-2xl bg-slate-900/70 border border-white/10 p-5 space-y-2">
        <div className="text-xs font-bold uppercase tracking-wider text-gray-400">Live Banner Preview</div>
        {config.enabled ? (
          <div
            className={`p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${
              config.tone === 'emerald'
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                : config.tone === 'rose'
                ? 'bg-rose-500/15 border-rose-500/40 text-rose-200'
                : 'bg-amber-500/15 border-amber-500/40 text-amber-200'
            }`}
          >
            <div className="flex items-center gap-2.5 text-sm">
              <span className="px-2 py-0.5 rounded bg-black/40 text-xs font-black uppercase">{config.badge}</span>
              <span className="font-semibold text-white">{config.message}</span>
            </div>
            {config.ctaLabel && (
              <span className="px-3 py-1 rounded-lg bg-white/15 text-xs font-bold text-white">{config.ctaLabel} →</span>
            )}
          </div>
        ) : (
          <div className="text-sm text-gray-500 italic">Banner is currently disabled.</div>
        )}
      </div>

      <form onSubmit={handleSave} className="rounded-2xl bg-slate-900/70 border border-white/10 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <label className="text-sm font-bold text-white">Enable Sitewide Banner</label>
          <input
            type="checkbox"
            checked={config.enabled}
            onChange={(e) => setConfig({ ...config, enabled: e.target.checked })}
            className="w-5 h-5 accent-amber-400"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-400 mb-1">Badge Label</label>
            <input
              type="text"
              value={config.badge}
              onChange={(e) => setConfig({ ...config, badge: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/10 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-400 mb-1">Color Tone</label>
            <select
              value={config.tone}
              onChange={(e) => setConfig({ ...config, tone: e.target.value as AnnouncementConfig['tone'] })}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/10 text-sm text-white"
            >
              <option value="amber">Amber (Gold)</option>
              <option value="emerald">Emerald (Green)</option>
              <option value="rose">Rose (Breaking Red)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-400 mb-1">CTA Link</label>
            <input
              type="text"
              value={config.ctaHref}
              onChange={(e) => setConfig({ ...config, ctaHref: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/10 text-sm text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-gray-400 mb-1">Banner Message</label>
            <input
              type="text"
              value={config.message}
              onChange={(e) => setConfig({ ...config, message: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/10 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-400 mb-1">CTA Button Text</label>
            <input
              type="text"
              value={config.ctaLabel}
              onChange={(e) => setConfig({ ...config, ctaLabel: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/10 text-sm text-white"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-amber-400 text-black text-xs font-black uppercase tracking-wider hover:brightness-110 flex items-center gap-1.5"
          >
            {savedToast ? <CheckCircle2 className="w-4 h-4" /> : <Save className="w-4 h-4" />}
            {savedToast ? 'Saved!' : 'Save Banner'}
          </button>
        </div>
      </form>
    </div>
  );
}
