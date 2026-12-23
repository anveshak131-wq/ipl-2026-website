'use client';

import { useState, useEffect } from 'react';
import { History, RefreshCw } from 'lucide-react';

interface ActivityItem {
  id?: string;
  action?: string;
  entity?: string;
  actor?: string;
  email?: string;
  details?: string;
  timestamp?: string;
  createdAt?: string;
}

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterText, setFilterText] = useState('');

  const loadLogs = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('auth_token') || localStorage.getItem('adminToken');
      const res = await fetch('/api/admin/activity', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (res.ok) {
        const data = await res.json();
        const arr = Array.isArray(data) ? data : data.activities || data.logs || [];
        setLogs(arr);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, []);

  const filtered = logs.filter((l) => {
    if (!filterText.trim()) return true;
    const q = filterText.toLowerCase();
    return JSON.stringify(l).toLowerCase().includes(q);
  });

  return (
    <div className="w-full text-white space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black flex items-center gap-2">
            <History className="w-6 h-6 text-sky-400" />
            Admin Activity &amp; Audit Logs
          </h1>
          <p className="text-sm text-gray-400 mt-1">
            Track recent admin mutations across players, matches, teams, and settings.
          </p>
        </div>

        <button
          type="button"
          onClick={loadLogs}
          className="px-4 py-2 rounded-lg bg-slate-800 border border-white/10 text-xs font-bold hover:bg-slate-700 flex items-center gap-1.5"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      <div className="rounded-2xl bg-slate-900/70 border border-white/10 p-5 space-y-4">
        <input
          type="text"
          value={filterText}
          onChange={(e) => setFilterText(e.target.value)}
          placeholder="Filter by admin email, action, or entity..."
          className="w-full md:w-96 px-3.5 py-2 rounded-lg bg-slate-950 border border-white/10 text-sm text-white"
        />

        {loading ? (
          <div className="py-10 text-center text-gray-400 text-sm">Loading activity logs...</div>
        ) : filtered.length === 0 ? (
          <div className="py-10 text-center text-gray-400 text-sm">No audit log entries found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-gray-400 border-b border-white/10">
                <tr>
                  <th className="py-2 pr-3">Time</th>
                  <th className="py-2 pr-3">Admin</th>
                  <th className="py-2 pr-3">Action</th>
                  <th className="py-2">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filtered.slice(0, 100).map((item, idx) => (
                  <tr key={item.id || idx}>
                    <td className="py-2.5 pr-3 text-gray-400 whitespace-nowrap">
                      {item.timestamp || item.createdAt
                        ? new Date(item.timestamp || item.createdAt || '').toLocaleString()
                        : '—'}
                    </td>
                    <td className="py-2.5 pr-3 font-semibold text-amber-300">
                      {item.actor || item.email || 'Admin'}
                    </td>
                    <td className="py-2.5 pr-3 font-bold text-white">
                      {item.action || item.entity || 'Update'}
                    </td>
                    <td className="py-2.5 text-gray-300">
                      {item.details || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
