'use client';

import Link from 'next/link';
import { IPL_2027_TEAMS } from '@/lib/admin/ipl2027Teams';

const IPL_LOGO_BY_SHORT: Record<string, string> = {
  RCB: '/logos/rcb_logo_premium.svg',
  CSK: '/logos/csk_logo_2026_modern.svg',
  MI: '/logos/mi_logo_2026_modern.svg',
  KKR: '/logos/kkr_logo_2026_modern.svg',
  SRH: '/logos/srh_logo_2026_modern.svg',
  DC: '/logos/dc_logo_2026_modern.svg',
  GT: '/logos/gt_logo_2026_modern.svg',
  LSG: '/logos/lsg_logo_2026_modern.svg',
  PBKS: '/logos/pbks_logo_2026_modern.svg',
  RR: '/logos/rr_logo_2026_modern.svg',
};

const WPL_SWITCHER_TEAMS = [
  { shortName: 'RCB-W', name: 'Royal Challengers Bengaluru', logo: '/logos/wpl_rcb_logo_modern.svg', primaryColor: '#e11d48' },
  { shortName: 'MI-W', name: 'Mumbai Indians', logo: '/logos/wpl_mi_logo_modern.svg', primaryColor: '#004ba0' },
  { shortName: 'DC-W', name: 'Delhi Capitals', logo: '/logos/wpl_dc_logo_modern.svg', primaryColor: '#2563eb' },
  { shortName: 'GG', name: 'Gujarat Giants', logo: '/logos/wpl_gg_logo_modern.svg', primaryColor: '#f59e0b' },
  { shortName: 'UPW', name: 'UP Warriorz', logo: '/logos/wpl_upw_logo_modern.svg', primaryColor: '#7c3aed' },
];

interface TeamQuickSwitcherProps {
  currentShortName: string;
  league: 'ipl' | 'wpl';
  activeTab?: string;
}

export default function TeamQuickSwitcher({
  currentShortName,
  league,
  activeTab,
}: TeamQuickSwitcherProps) {
  const normalizedCurrent = String(currentShortName || '').trim().toUpperCase();
  const tabQuery = activeTab && activeTab !== 'overview' ? `?tab=${encodeURIComponent(activeTab)}` : '';

  const items =
    league === 'wpl'
      ? WPL_SWITCHER_TEAMS.map((t) => ({
          shortName: t.shortName,
          name: t.name,
          logo: t.logo,
          primaryColor: t.primaryColor,
          href: `/wpl/teams/${t.shortName.toLowerCase()}${tabQuery}`,
        }))
      : IPL_2027_TEAMS.map((t) => ({
          shortName: t.shortName,
          name: t.name,
          logo: IPL_LOGO_BY_SHORT[t.shortName] || '/logos/tba_logo.svg',
          primaryColor: t.primaryColor,
          href: `/teams/${t.shortName.toLowerCase()}${tabQuery}`,
        }));

  return (
    <div className="border-b border-white/10 bg-black/35 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-center gap-2 overflow-x-auto no-scrollbar">
        <span className="text-[11px] font-bold uppercase tracking-wider text-white/45 shrink-0 mr-1">
          Franchises
        </span>
        {items.map((item) => {
          const isCurrent = item.shortName.toUpperCase() === normalizedCurrent;
          return (
            <Link
              key={item.shortName}
              href={item.href}
              title={item.name}
              className={`shrink-0 inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                isCurrent
                  ? 'text-white shadow-lg'
                  : 'text-white/70 border-white/10 bg-white/[0.04] hover:text-white hover:bg-white/10'
              }`}
              style={
                isCurrent
                  ? {
                      borderColor: item.primaryColor,
                      backgroundColor: `${item.primaryColor}28`,
                      boxShadow: `0 0 18px ${item.primaryColor}30`,
                    }
                  : undefined
              }
            >
              <img
                src={item.logo}
                alt={item.shortName}
                className="w-4 h-4 object-contain"
              />
              <span>{item.shortName}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
