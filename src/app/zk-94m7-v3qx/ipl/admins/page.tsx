'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  UserPlus,
  Trash2,
  Shield,
  ShieldOff,
  LogOut,
  CheckCircle2,
  AlertCircle,
  Users,
  RefreshCw,
} from 'lucide-react';
import { adminFetch } from '@/lib/admin/adminFetch';
import { ROLE_LABELS } from '@/lib/admin/permissions';

interface AdminUserRow {
  id: string;
  email: string;
  name: string;
  picture?: string;
  role: string;
  permissions: string[];
  isActive: boolean;
  invitedBy?: string;
  lastLoginAt?: string | null;
  createdAt: string;
  activeSessions: number;
}

const ASSIGNABLE_ROLES = [
  { value: 'super_admin', label: 'Super Admin (Full Access)' },
  { value: 'match_ops', label: 'Match Scorer & Fixtures' },
  { value: 'squad_ops', label: 'Squads, Players & Venues' },
  { value: 'content_ops', label: 'Content & Announcements' },
];

export default function AdminsPage() {
  const [admins, setAdmins] = useState<AdminUserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState('match_ops');

  const loadAdmins = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await adminFetch('/api/admin/admins', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Failed to load admins');
      setAdmins(Array.isArray(data.admins) ? data.admins : []);
    } catch (err: any) {
      setError(err?.message || 'Failed to load admins');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdmins();
  }, [loadAdmins]);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmail.trim()) return;
    try {
      setSubmitting(true);
      setError('');
      setSuccess('');
      const res = await adminFetch('/api/admin/admins', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: newEmail.trim(),
          name: newName.trim(),
          role: newRole,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Failed to add admin');
      setSuccess(`Added ${newEmail.trim()} as ${ROLE_LABELS[newRole] || newRole}`);
      setNewEmail('');
      setNewName('');
      await loadAdmins();
    } catch (err: any) {
      setError(err?.message || 'Failed to add admin');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdate = async (id: string, payload: Record<string, unknown>, msg: string) => {
    try {
      setError('');
      setSuccess('');
      const res = await adminFetch('/api/admin/admins', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, ...payload }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Update failed');
      setSuccess(msg);
      await loadAdmins();
    } catch (err: any) {
      setError(err?.message || 'Update failed');
    }
  };

  const handleDelete = async (admin: AdminUserRow) => {
    if (!window.confirm(`Remove ${admin.email} from admin access permanently?`)) return;
    try {
      setError('');
      setSuccess('');
      const res = await adminFetch(`/api/admin/admins?id=${encodeURIComponent(admin.id)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Failed to delete admin');
      setSuccess(`Removed ${admin.email}`);
      await loadAdmins();
    } catch (err: any) {
      setError(err?.message || 'Failed to delete admin');
    }
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Users className="w-6 h-6 text-amber-400" />
            Admin Access &amp; RBAC Manager
          </h1>
          <p className="text-sm text-gray-400 mt-1">
            Manage Google OAuth admin accounts, granular role permissions, and active D1 sessions.
          </p>
        </div>
        <button
          onClick={loadAdmins}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-gray-200 border border-white/10"
        >
          <RefreshCw className="w-4 h-4" />
          Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {error}
        </div>
      )}
      {success && (
        <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {success}
        </div>
      )}

      {/* Invite / Add Admin */}
      <form
        onSubmit={handleInvite}
        className="rounded-xl border border-white/10 bg-slate-900/70 p-5 space-y-4"
      >
        <h2 className="text-sm font-semibold text-white flex items-center gap-2">
          <UserPlus className="w-4 h-4 text-amber-400" />
          Grant Admin Access (Google Account)
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <input
            type="email"
            required
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            placeholder="Gmail address (e.g. scorer@gmail.com)"
            className="md:col-span-2 rounded-lg bg-slate-800 border border-white/10 px-3 py-2 text-sm text-white placeholder-gray-500"
          />
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Display name (optional)"
            className="rounded-lg bg-slate-800 border border-white/10 px-3 py-2 text-sm text-white placeholder-gray-500"
          />
          <select
            value={newRole}
            onChange={(e) => setNewRole(e.target.value)}
            className="rounded-lg bg-slate-800 border border-white/10 px-3 py-2 text-sm text-white"
          >
            {ASSIGNABLE_ROLES.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          disabled={submitting}
          className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm disabled:opacity-50"
        >
          {submitting ? 'Adding…' : 'Add Admin'}
        </button>
      </form>

      {/* Admin Users Table */}
      <div className="rounded-xl border border-white/10 bg-slate-900/70 overflow-hidden">
        <div className="px-5 py-3 border-b border-white/10 flex items-center justify-between">
          <span className="text-sm font-semibold text-white">Authorized Admins ({admins.length})</span>
        </div>

        {loading ? (
          <div className="p-6 text-sm text-gray-400">Loading admin accounts…</div>
        ) : (
          <div className="divide-y divide-white/10">
            {admins.map((admin) => {
              const isOwner = admin.role === 'owner';
              return (
                <div
                  key={admin.id}
                  className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-white text-sm">
                        {admin.name || admin.email}
                      </span>
                      <span className="text-xs text-gray-400">{admin.email}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          admin.isActive
                            ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                            : 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                        }`}
                      >
                        {admin.isActive ? 'Active' : 'Suspended'}
                      </span>
                      {admin.activeSessions > 0 && (
                        <span className="px-2 py-0.5 rounded-full text-[11px] bg-sky-500/15 text-sky-300 border border-sky-500/30">
                          {admin.activeSessions} live session{admin.activeSessions > 1 ? 's' : ''}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-gray-500">
                      Role: {ROLE_LABELS[admin.role] || admin.role}
                      {admin.lastLoginAt
                        ? ` · Last login: ${new Date(admin.lastLoginAt).toLocaleString()}`
                        : ' · Never logged in yet'}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {!isOwner && (
                      <select
                        value={admin.role}
                        onChange={(e) =>
                          handleUpdate(
                            admin.id,
                            { role: e.target.value },
                            `Updated role for ${admin.email}`
                          )
                        }
                        className="rounded-lg bg-slate-800 border border-white/10 px-2.5 py-1.5 text-xs text-white"
                      >
                        {ASSIGNABLE_ROLES.map((r) => (
                          <option key={r.value} value={r.value}>
                            {r.label}
                          </option>
                        ))}
                      </select>
                    )}

                    {admin.activeSessions > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          handleUpdate(
                            admin.id,
                            { action: 'revoke_sessions' },
                            `Force logged out ${admin.email}`
                          )
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 border border-amber-500/30 text-xs"
                        title="Immediately revoke all active sessions"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        Force Logout
                      </button>
                    )}

                    {!isOwner && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdate(
                              admin.id,
                              { isActive: !admin.isActive },
                              `${admin.isActive ? 'Suspended' : 'Activated'} ${admin.email}`
                            )
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-gray-200 border border-white/10 text-xs"
                        >
                          {admin.isActive ? (
                            <>
                              <ShieldOff className="w-3.5 h-3.5 text-rose-400" />
                              Suspend
                            </>
                          ) : (
                            <>
                              <Shield className="w-3.5 h-3.5 text-emerald-400" />
                              Activate
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(admin)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 border border-rose-500/30 text-xs"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
