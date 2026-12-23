'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { Search } from 'lucide-react';
import AdminLogin from '@/components/admin/AdminLogin';
import AdminSidebar from '@/components/admin/AdminSidebar';
import { LeagueProvider } from '@/contexts/LeagueContext';
import { AdminDataProvider } from '@/contexts/AdminDataContext';
import {
  ADMIN_CSRF_HEADER,
  clearAdminCsrfToken,
  getAdminCsrfToken,
  installAdminCsrfFetch,
  setAdminCsrfToken,
} from '@/lib/admin/csrf';
import {
  ADMIN_BASE_PATH,
  getDefaultAdminPath,
  hasModulePermission,
} from '@/lib/admin/permissions';

function extractModuleFromPath(pathname: string | null): string | undefined {
  if (!pathname || !pathname.startsWith(ADMIN_BASE_PATH)) return undefined;
  const rest = pathname.slice(ADMIN_BASE_PATH.length).replace(/^\/+/, '');
  const parts = rest.split('/');
  if (parts[0] === 'ipl' || parts[0] === 'wpl') {
    return parts[1] || 'dashboard';
  }
  return parts[0] || 'dashboard';
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [userPermissions, setUserPermissions] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const hasCheckedAuth = useRef(false);
  const isIndexRoute = pathname === `${ADMIN_BASE_PATH}/ipl` || pathname === `${ADMIN_BASE_PATH}/ipl/`;

  const handleLogout = async () => {
    setIsSearchOpen(false);
    setUserRole(null);
    setUserPermissions([]);
    setIsAuthenticated(false);

    try {
      const csrfToken = getAdminCsrfToken();
      await fetch('/api/admin/logout', {
        method: 'POST',
        credentials: 'include',
        headers: csrfToken ? { [ADMIN_CSRF_HEADER]: csrfToken } : undefined,
      });
    } catch {
      // ignore network errors during sign-out
    }

    clearAdminCsrfToken();
    try {
      localStorage.removeItem('adminToken');
      localStorage.removeItem('auth_token');
      localStorage.removeItem('authToken');
    } catch {
      // ignore
    }

    router.replace(`${ADMIN_BASE_PATH}/ipl`);
  };

  useEffect(() => {
    if (hasCheckedAuth.current) return;
    hasCheckedAuth.current = true;
    installAdminCsrfFetch();

    const checkAuth = async () => {
      try {
        const res = await fetch('/api/admin/session', {
          credentials: 'include',
          cache: 'no-store',
        });

        if (res.ok) {
          const data = await res.json();
          if (data.success && data.user) {
            if (data.csrfToken) setAdminCsrfToken(data.csrfToken);
            setIsAuthenticated(true);
            setUserRole(data.user.role || 'match_ops');
            setUserPermissions(Array.isArray(data.user.permissions) ? data.user.permissions : []);
            setIsLoading(false);
            return;
          }
        }
      } catch {
        // fall through to unauthenticated state
      }

      clearAdminCsrfToken();
      setIsAuthenticated(false);
      setUserRole(null);
      setUserPermissions([]);
      setIsLoading(false);
    };

    checkAuth();
  }, []);

  useEffect(() => {
    if (isLoading || !isAuthenticated) return;
    if (isIndexRoute) {
      router.replace(getDefaultAdminPath(userRole, userPermissions, 'ipl'));
      return;
    }
    const mod = extractModuleFromPath(pathname);
    if (mod && !hasModulePermission(userRole, userPermissions, mod)) {
      router.replace(getDefaultAdminPath(userRole, userPermissions, 'ipl'));
    }
  }, [isAuthenticated, isIndexRoute, isLoading, pathname, router, userPermissions, userRole]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="text-white text-sm">Verifying admin session…</div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <AdminLogin />;
  }

  if (isIndexRoute) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="text-white text-sm">Redirecting…</div>
      </div>
    );
  }

  return (
    <LeagueProvider>
      <AdminDataProvider>
        <div className="flex min-h-screen bg-ipl-dark">
          <AdminSidebar
            currentPage={pathname}
            onLogout={handleLogout}
            userRole={userRole}
            userPermissions={userPermissions}
          />

          <div className="flex-1 min-w-0 flex flex-col overflow-x-hidden">
            <div className="sticky top-0 z-10 bg-slate-900/95 backdrop-blur-sm border-b border-white/10">
              <div className="px-6 py-3">
                <div className="flex items-center justify-between">
                  <div className="w-full max-w-md">
                    <button
                      onClick={() => setIsSearchOpen(true)}
                      className="w-full flex items-center gap-3 px-4 py-2 bg-slate-800 border border-slate-600 rounded-lg text-gray-300 hover:bg-slate-700 transition-colors"
                    >
                      <Search size={18} />
                      <span className="text-sm">Search (⌘K)</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <main className="p-4 pt-16 md:p-6 md:pt-6 overflow-y-auto flex-1 min-w-0">
              {children}
            </main>

            {isSearchOpen && (
              <div
                className="fixed inset-0 bg-black/50 z-50 flex items-start justify-center pt-[20vh]"
                onClick={() => setIsSearchOpen(false)}
              >
                <div
                  className="w-full max-w-2xl bg-slate-800 border border-slate-600 rounded-xl shadow-2xl"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="p-4 border-b border-slate-600">
                    <div className="flex items-center gap-3">
                      <Search size={20} className="text-gray-400" />
                      <input
                        type="text"
                        placeholder="Search pages, teams, players..."
                        className="flex-1 bg-transparent border-none outline-none text-white placeholder-gray-400"
                        autoFocus
                      />
                      <button
                        onClick={() => setIsSearchOpen(false)}
                        className="text-gray-400 hover:text-white"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                  <div className="p-4 text-center text-gray-400">
                    <p>Start typing to search...</p>
                    <p className="text-sm mt-2">Press ESC to close</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </AdminDataProvider>
    </LeagueProvider>
  );
}
