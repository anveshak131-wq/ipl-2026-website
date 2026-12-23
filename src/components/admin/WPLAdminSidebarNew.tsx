'use client';

import { useState, useMemo } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import AdminLeagueSwitcher from "./AdminLeagueSwitcher";
import {
  Home,
  Calendar,
  MapPin,
  Users,
  Shield,
  BarChart3,
  TrendingUp,
  Award,
  Settings,
  Search,
  ChevronDown,
  ChevronRight,
  ShieldCheck,
  Radio,
  FileText,
  Coins,
  UserCheck,
} from "lucide-react";

interface MenuItem {
  href: string;
  label: string;
  icon: React.ReactNode;
  group: string;
}

const menuItems: MenuItem[] = [
  // Overview
  { href: "/zk-94m7-v3qx/wpl/dashboard", label: "Dashboard", icon: <Home className="w-4 h-4" />, group: "Overview" },
  { href: "/zk-94m7-v3qx/wpl/statistics", label: "Statistics", icon: <Award className="w-4 h-4" />, group: "Overview" },
  { href: "/zk-94m7-v3qx/wpl/analytics", label: "Analytics", icon: <TrendingUp className="w-4 h-4" />, group: "Overview" },

  // Live Ops
  { href: "/zk-94m7-v3qx/wpl/matches", label: "Matches & Fixtures", icon: <Calendar className="w-4 h-4" />, group: "Live Ops" },
  { href: "/zk-94m7-v3qx/wpl/playing-11", label: "Playing 11 Confirmation", icon: <UserCheck className="w-4 h-4 text-amber-400" />, group: "Live Ops" },
  { href: "/zk-94m7-v3qx/wpl/toss", label: "Toss Submission", icon: <Coins className="w-4 h-4 text-cyan-400" />, group: "Live Ops" },
  { href: "/zk-94m7-v3qx/wpl/live-score", label: "Live Scorer Console", icon: <Radio className="w-4 h-4 text-rose-400" />, group: "Live Ops" },
  { href: "/zk-94m7-v3qx/wpl/scorecard", label: "Scorecard", icon: <FileText className="w-4 h-4 text-emerald-400" />, group: "Live Ops" },
    { href: "/zk-94m7-v3qx/wpl/points-table", label: "Points Table", icon: <BarChart3 className="w-4 h-4" />, group: "Live Ops" },

  // League Data
  { href: "/zk-94m7-v3qx/wpl/teams", label: "Teams", icon: <Shield className="w-4 h-4" />, group: "League Data" },
  { href: "/zk-94m7-v3qx/wpl/players", label: "Players", icon: <Users className="w-4 h-4" />, group: "League Data" },
  { href: "/zk-94m7-v3qx/wpl/batting-stats", label: "Batting Stats", icon: <TrendingUp className="w-4 h-4" />, group: "League Data" },
  { href: "/zk-94m7-v3qx/wpl/bowling-stats", label: "Bowling Stats", icon: <TrendingUp className="w-4 h-4" />, group: "League Data" },
  { href: "/zk-94m7-v3qx/wpl/venues", label: "Venues", icon: <MapPin className="w-4 h-4" />, group: "League Data" },

  // System
  { href: "/zk-94m7-v3qx/wpl/settings", label: "Settings", icon: <Settings className="w-4 h-4" />, group: "System" },
];

export default function WPLAdminSidebarNew() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(
    new Set(["Overview", "Live Ops", "League Data", "System"])
  );

  const toggleGroup = (group: string) => {
    setExpandedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(group)) next.delete(group);
      else next.add(group);
      return next;
    });
  };

  const filteredItems = useMemo(() => {
    if (!searchQuery.trim()) return menuItems;
    const q = searchQuery.toLowerCase();
    return menuItems.filter(
      (item) => item.label.toLowerCase().includes(q) || item.group.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const groups = useMemo(() => {
    const list: string[] = [];
    filteredItems.forEach((i) => {
      if (!list.includes(i.group)) list.push(i.group);
    });
    return list;
  }, [filteredItems]);

  const SidebarContent = () => (
    <div className="flex flex-col h-full select-none text-[var(--wpl-text-body,#e2e8f0)]">
      <div className="p-4 border-b border-[var(--wpl-card-border,rgba(255,255,255,0.1))] flex items-center justify-between">
        <div className="flex items-center space-x-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-purple-600 to-pink-500 flex items-center justify-center font-black text-white text-xs tracking-wider shadow-md shadow-purple-500/20">
            WPL
          </div>
          <div>
            <span className="font-extrabold text-sm tracking-tight text-white block">
              SportsUp Admin
            </span>
            <span className="text-[10px] text-purple-400 font-mono tracking-wider uppercase block">
              WPL Operations
            </span>
          </div>
        </div>
      </div>

      <div className="px-3 py-2.5 border-b border-[var(--wpl-card-border,rgba(255,255,255,0.1))] bg-[var(--wpl-hover-bg,rgba(0,0,0,0.15))]">
        <AdminLeagueSwitcher />
      </div>

      <div className="p-3 border-b border-[var(--wpl-card-border,rgba(255,255,255,0.1))]">
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            placeholder="Search WPL ops..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[var(--wpl-input-bg,rgba(255,255,255,0.05))] border border-[var(--wpl-input-border,rgba(255,255,255,0.1))] rounded-lg pl-8 pr-3 py-1.5 text-xs text-[var(--wpl-text-title,#fff)] placeholder-[var(--wpl-text-muted,#888)] focus:outline-none focus:border-purple-500/50"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-2 py-3 space-y-4">
        {groups.map((group) => {
          const isExpanded = expandedGroups.has(group);
          const items = filteredItems.filter((i) => i.group === group);

          return (
            <div key={group} className="space-y-1">
              <button
                type="button"
                onClick={() => toggleGroup(group)}
                className="w-full flex items-center justify-between px-2 py-1 text-[11px] font-semibold text-neutral-400 uppercase tracking-wider hover:text-white transition"
              >
                <span>{group}</span>
                {isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
              </button>

              {isExpanded && (
                <div className="space-y-0.5">
                  {items.map((item) => {
                    const isActive =
                      pathname === item.href ||
                      (item.href !== "/zk-94m7-v3qx/wpl/dashboard" && pathname?.startsWith(item.href));

                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        className={
                          "flex items-center space-x-2.5 px-2.5 py-2 rounded-xl text-xs font-medium transition-colors " +
                          (isActive
                            ? "bg-purple-600 text-white font-semibold shadow-md shadow-purple-600/30"
                            : "text-[var(--wpl-text-muted,#94a3b8)] hover:text-[var(--wpl-text-title,#fff)] hover:bg-[var(--wpl-hover-bg,rgba(255,255,255,0.05))]")
                        }
                      >
                        <span className={isActive ? "text-white" : "text-neutral-400"}>
                          {item.icon}
                        </span>
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="p-3 border-t border-[var(--wpl-card-border,rgba(255,255,255,0.1))] text-[10px] text-[var(--wpl-text-muted,#888)] font-mono text-center">
        WPL Ops &bull; v2027.1
      </div>
    </div>
  );

  return (
    <>
      <button
        type="button"
        onClick={() => setMobileOpen(!mobileOpen)}
        className="md:hidden fixed top-3.5 left-4 z-50 p-2 rounded-lg bg-[#12171D] border border-white/10 text-white hover:bg-white/10"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={mobileOpen ? "M6 18L18 6M6 6l12 12" : "M4 6h16M4 12h16M4 18h16"} />
        </svg>
      </button>

      {mobileOpen && (
        <div
          className="md:hidden fixed inset-0 bg-black/70 backdrop-blur-sm z-40"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={
          "md:hidden fixed top-0 left-0 h-screen z-50 w-72 bg-[var(--wpl-sidebar-bg,#0B0E17)] border-r border-[var(--wpl-card-border,rgba(255,255,255,0.1))] transition-colors flex flex-col transition-transform duration-300 ease-in-out " +
          (mobileOpen ? "translate-x-0" : "-translate-x-full")
        }
      >
        <SidebarContent />
      </aside>

      <aside className="hidden md:flex sticky top-0 left-0 h-screen z-40 bg-[var(--wpl-sidebar-bg,#0B0E17)] border-r border-[var(--wpl-card-border,rgba(255,255,255,0.1))] transition-colors flex-col w-64">
        <SidebarContent />
      </aside>
    </>
  );
}
