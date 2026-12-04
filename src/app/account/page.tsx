'use client';

import { useEffect, useMemo, useState } from 'react';
import Script from 'next/script';
import Navbar from '../../components/layout/Navbar';
import Footer from '../../components/layout/Footer';
import { Team } from '@/types';
import { api } from '../../lib/data';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import Icon from '../../components/ui/Icon';

interface PublicUserProfile {
  id: string;
  email: string;
  name?: string;
  displayName?: string;
  picture?: string;
  role?: string;
  authProvider?: string;
  emailVerified?: boolean;
  hasPassword?: boolean;
  favoriteTeamIds?: string[];
  favoritePlayerIds?: string[];
}

interface MeResponse {
  authenticated?: boolean;
  token?: string;
  user?: PublicUserProfile | null;
  profile?: PublicUserProfile | null;
}

interface SessionsResponse {
  sessions?: { id: string }[];
}

const getPasswordStrength = (password: string) => {
  let score = 0;
  if (password.length >= 12) score++;
  if (password.length >= 16) score++;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
  if (/\d/.test(password)) score++;
  if (/[^a-zA-Z\d]/.test(password)) score++;

  const labels = ['Weak', 'Weak', 'Medium', 'Strong', 'Very Strong'];
  return { score, label: labels[score] || 'Weak' };
};

function GoogleIcon() {
  return (
    <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

function getStoredAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('auth_token') || localStorage.getItem('adminToken');
}

export default function AccountPage() {
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [revokingSessions, setRevokingSessions] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [authFormData, setAuthFormData] = useState({ email: '', password: '', name: '' });
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileReady, setTurnstileReady] = useState(false);
  const passwordStrength = getPasswordStrength(authFormData.password);

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [picture, setPicture] = useState('');
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [authProvider, setAuthProvider] = useState<'google' | 'email' | string>('email');
  const [emailVerified, setEmailVerified] = useState(false);
  const [hasPassword, setHasPassword] = useState(true);
  const [favoriteTeamIds, setFavoriteTeamIds] = useState<string[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);

  const [sessionCount, setSessionCount] = useState<number | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || '';

  const avatarInitials = useMemo(() => {
    const source = displayName || email || '';
    const parts = source.split(' ').filter(Boolean);
    const initials = parts.slice(0, 2).map((p) => p[0]?.toUpperCase() || '').join('');
    return initials || 'U';
  }, [displayName, email]);

  const handleGoogleLogin = () => {
    if (typeof window === 'undefined') return;
    window.location.href = '/api/auth/google/login?return_to=/account';
  };

  // Initialize Cloudflare Turnstile widget when signup modal is open
  useEffect(() => {
    if (!turnstileReady || !showAuthModal || authMode !== 'signup' || !turnstileSiteKey) {
      return;
    }

    if (typeof window === 'undefined') return;
    const anyWindow = window as any;
    if (!anyWindow.turnstile) return;

    const container = document.getElementById('turnstile-container');
    if (!container) return;

    container.innerHTML = '';
    anyWindow.turnstile.render('#turnstile-container', {
      sitekey: turnstileSiteKey,
      callback: (token: string) => {
        setTurnstileToken(token);
      },
      'error-callback': () => {
        setTurnstileToken(null);
      },
    });
  }, [turnstileReady, showAuthModal, authMode, turnstileSiteKey]);

  // Handle email/password auth
  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    if (authMode === 'signup') {
      if (!authFormData.password || authFormData.password.length < 12) {
        setAuthError('Password must be at least 12 characters long.');
        return;
      }
      if (turnstileSiteKey && !turnstileToken) {
        setAuthError('Please complete the human verification before creating an account.');
        return;
      }
    }

    setAuthSubmitting(true);
    try {
      const response = await fetch('/api/auth', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          authMode === 'signin'
            ? { email: authFormData.email, password: authFormData.password }
            : { ...authFormData, turnstileToken },
        ),
      });

      const data = await response.json().catch(() => ({}));
      if (response.ok) {
        if (data.user) localStorage.setItem('user', JSON.stringify(data.user));
        if (data.token) localStorage.setItem('auth_token', data.token);
        setIsAuthenticated(true);
        setShowAuthModal(false);
        setAuthFormData({ email: '', password: '', name: '' });
        setTurnstileToken(null);
        window.location.reload();
      } else {
        setAuthError(data.error || 'Authentication failed');
      }
    } catch (err) {
      console.error('Auth error:', err);
      setAuthError('Error during authentication. Please try again.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  useEffect(() => {
    const loadAccount = async () => {
      try {
        if (typeof window !== 'undefined') {
          const params = new URLSearchParams(window.location.search);
          const urlError = params.get('auth_error');
          const urlSuccess = params.get('auth');
          if (urlError) {
            setError(urlError);
            params.delete('auth_error');
          }
          if (urlSuccess === 'google_success') {
            setFeedback('Signed in with Google successfully.');
            params.delete('auth');
          }
          if (urlError || urlSuccess) {
            const nextQuery = params.toString();
            const cleanUrl = `${window.location.pathname}${nextQuery ? `?${nextQuery}` : ''}`;
            window.history.replaceState({}, '', cleanUrl);
          }
        }

        const storedToken = getStoredAuthToken();
        const meRes = await fetch('/api/auth/me', {
          credentials: 'include',
          headers: storedToken ? { Authorization: `Bearer ${storedToken}` } : {},
        });

        const meData = (await meRes.json().catch(() => ({}))) as MeResponse;

        if (!meRes.ok || !meData.authenticated || !meData.profile) {
          if (typeof window !== 'undefined') {
            localStorage.removeItem('auth_token');
            localStorage.removeItem('user');
          }
          setIsAuthenticated(false);
          setLoading(false);
          return;
        }

        if (typeof window !== 'undefined' && meData.token) {
          localStorage.setItem('auth_token', meData.token);
          localStorage.setItem('user', JSON.stringify(meData.profile));
        }

        setIsAuthenticated(true);
        const p = meData.profile;
        setEmail(p.email || '');
        setDisplayName(p.displayName || p.name || p.email || '');
        setPicture(p.picture || '');
        setAvatarFailed(false);
        setAuthProvider(p.authProvider || 'email');
        setEmailVerified(Boolean(p.emailVerified));
        setHasPassword(p.hasPassword !== false);
        setFavoriteTeamIds(p.favoriteTeamIds || []);

        const authHeaders: HeadersInit = meData.token
          ? { Authorization: `Bearer ${meData.token}` }
          : storedToken
            ? { Authorization: `Bearer ${storedToken}` }
            : {};

        const [teamsData, sessionsData] = await Promise.all([
          api.getTeams(),
          fetch('/api/account/sessions', {
            credentials: 'include',
            headers: authHeaders,
          }).then((r) => (r.ok ? r.json() : ({} as SessionsResponse))),
        ]);

        setTeams(teamsData);
        if (Array.isArray(sessionsData.sessions)) {
          setSessionCount(sessionsData.sessions.length);
        }
      } catch (e) {
        console.error('Failed to load account data:', e);
      } finally {
        setLoading(false);
      }
    };

    loadAccount();
  }, []);

  const handleToggleTeam = (teamId: string) => {
    setFavoriteTeamIds((prev) =>
      prev.includes(teamId) ? prev.filter((id) => id !== teamId) : [...prev, teamId],
    );
  };

  const handleSaveProfile = async () => {
    const token = getStoredAuthToken();
    setSavingProfile(true);
    setFeedback(null);
    setError(null);

    try {
      const res = await fetch('/api/profile', {
        method: 'PUT',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          displayName,
          favoriteTeamIds,
        }),
      });

      if (!res.ok) {
        setError('Failed to update profile');
        return;
      }

      const data = await res.json().catch(() => ({}));
      if (data.profile && typeof window !== 'undefined') {
        localStorage.setItem('user', JSON.stringify(data.profile));
      }

      setFeedback('Profile updated successfully.');
    } catch (e) {
      console.error('Failed to update profile:', e);
      setError('Error updating profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async () => {
    const token = getStoredAuthToken();

    if (hasPassword && !currentPassword) {
      setError('Please enter your current password.');
      return;
    }
    if (!newPassword || !confirmPassword) {
      setError('Please fill in the new password fields.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }

    setChangingPassword(true);
    setFeedback(null);
    setError(null);

    try {
      const res = await fetch('/api/account/password', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          ...(hasPassword ? { currentPassword } : {}),
          newPassword,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Failed to update password');
        return;
      }

      setHasPassword(true);
      setFeedback(hasPassword ? 'Password changed successfully.' : 'Backup password set successfully.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (e) {
      console.error('Failed to change password:', e);
      setError('Error updating password');
    } finally {
      setChangingPassword(false);
    }
  };

  const handleRevokeSessions = async () => {
    const token = getStoredAuthToken();
    setRevokingSessions(true);
    setFeedback(null);
    setError(null);

    try {
      const res = await fetch('/api/account/sessions', {
        method: 'POST',
        credentials: 'include',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });

      if (!res.ok) {
        setError('Failed to revoke sessions');
        return;
      }

      setFeedback('Signed out of all other sessions.');
      setSessionCount(1);
    } catch (e) {
      console.error('Failed to revoke sessions:', e);
      setError('Error revoking sessions');
    } finally {
      setRevokingSessions(false);
    }
  };

  const handleSignOut = async () => {
    const token = getStoredAuthToken();
    setSigningOut(true);
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ token }),
      });
    } catch (e) {
      console.error('Logout error:', e);
    } finally {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('auth_token');
        localStorage.removeItem('user');
      }
      setIsAuthenticated(false);
      setSigningOut(false);
    }
  };

  const handleDeleteAccount = async () => {
    const token = getStoredAuthToken();

    if (!confirm('This will permanently delete your account and anonymize your messages. Continue?')) {
      return;
    }

    try {
      const res = await fetch('/api/account?action=delete', {
        method: 'DELETE',
        credentials: 'include',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });

      if (!res.ok) {
        setError('Failed to delete account');
        return;
      }

      if (typeof window !== 'undefined') {
        localStorage.removeItem('auth_token');
        localStorage.removeItem('adminToken');
        localStorage.removeItem('user');
        window.location.href = '/';
      }
    } catch (e) {
      console.error('Failed to delete account:', e);
      setError('Error deleting account');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-ipl-dark">
        <Navbar />
        <div className="flex items-center justify-center h-96">
          <LoadingSpinner size="lg" />
        </div>
        <Footer />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-ipl-dark">
        {turnstileSiteKey && (
          <Script
            src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
            strategy="afterInteractive"
            onLoad={() => setTurnstileReady(true)}
          />
        )}
        <Navbar />
        <main className="max-w-xl mx-auto px-4 py-16">
          <div className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur-md p-8 text-center shadow-2xl">
            <h1 className="text-3xl font-bold text-white mb-3">Your SportsUP99 Account</h1>
            <p className="text-gray-300 text-sm mb-6">
              Sign in with Google or email to save your favorite IPL/WPL teams, make match predictions, and manage preferences.
            </p>

            {error && (
              <div className="mb-5 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-sm text-red-200 text-left">
                {error}
              </div>
            )}

            <button
              type="button"
              onClick={handleGoogleLogin}
              className="w-full inline-flex items-center justify-center gap-3 px-6 py-3.5 bg-white hover:bg-gray-100 text-slate-900 font-semibold rounded-xl shadow-lg transition-all cursor-pointer"
            >
              <GoogleIcon />
              <span>Continue with Google</span>
            </button>

            <div className="my-6 flex items-center gap-3">
              <div className="h-px flex-1 bg-white/10" />
              <span className="text-xs uppercase tracking-wider text-gray-400">or use email</span>
              <div className="h-px flex-1 bg-white/10" />
            </div>

            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <button
                type="button"
                onClick={() => {
                  setAuthError(null);
                  setShowAuthModal(true);
                  setAuthMode('signin');
                }}
                className="flex-1 px-6 py-3 bg-ipl-gold hover:bg-ipl-gold/90 text-black font-semibold rounded-xl transition-colors cursor-pointer"
              >
                Sign In with Email
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthError(null);
                  setShowAuthModal(true);
                  setAuthMode('signup');
                }}
                className="flex-1 px-6 py-3 bg-slate-700 hover:bg-slate-600 text-white font-semibold rounded-xl transition-colors cursor-pointer"
              >
                Create Account
              </button>
            </div>
          </div>
        </main>
        <Footer />

        {/* Auth Modal */}
        {showAuthModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowAuthModal(false)} />
            <div className="relative z-10 w-full max-w-md mx-4 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 rounded-2xl shadow-2xl border border-white/10 p-8">
              <h2 className="text-2xl font-bold text-white mb-5">
                {authMode === 'signin' ? 'Sign In' : 'Create Account'}
              </h2>

              <button
                type="button"
                onClick={handleGoogleLogin}
                className="w-full inline-flex items-center justify-center gap-3 px-4 py-2.5 bg-white hover:bg-gray-100 text-slate-900 font-semibold rounded-lg shadow transition-all cursor-pointer"
              >
                <GoogleIcon />
                <span>Continue with Google</span>
              </button>

              <div className="my-5 flex items-center gap-3">
                <div className="h-px flex-1 bg-white/10" />
                <span className="text-[11px] uppercase tracking-wider text-gray-400">or</span>
                <div className="h-px flex-1 bg-white/10" />
              </div>

              {authError && (
                <div className="mb-4 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-200">
                  {authError}
                </div>
              )}

              <form onSubmit={handleAuth} className="space-y-4">
                {authMode === 'signup' && (
                  <input
                    type="text"
                    placeholder="Full Name"
                    value={authFormData.name}
                    onChange={(e) => setAuthFormData({ ...authFormData, name: e.target.value })}
                    required
                    className="w-full px-4 py-2 bg-slate-700 border border-white/10 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-ipl-gold"
                  />
                )}
                <input
                  type="email"
                  placeholder="Email"
                  value={authFormData.email}
                  onChange={(e) => setAuthFormData({ ...authFormData, email: e.target.value })}
                  required
                  className="w-full px-4 py-2 bg-slate-700 border border-white/10 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-ipl-gold"
                />
                <input
                  type="password"
                  placeholder="Password"
                  value={authFormData.password}
                  onChange={(e) => setAuthFormData({ ...authFormData, password: e.target.value })}
                  required
                  minLength={authMode === 'signup' ? 12 : 1}
                  className="w-full px-4 py-2 bg-slate-700 border border-white/10 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-ipl-gold"
                />

                {authMode === 'signup' && authFormData.password && (
                  <div className="space-y-1 text-xs mt-1">
                    <div className="flex items-center justify-between text-gray-400">
                      <span>Password strength</span>
                      <span
                        className={
                          passwordStrength.label === 'Weak'
                            ? 'text-red-400'
                            : passwordStrength.label === 'Medium'
                              ? 'text-yellow-400'
                              : 'text-emerald-400'
                        }
                      >
                        {passwordStrength.label}
                      </span>
                    </div>
                    <div className="h-1.5 bg-slate-700 rounded-full overflow-hidden">
                      <div
                        className={
                          'h-full transition-all ' +
                          (passwordStrength.label === 'Weak'
                            ? 'bg-red-500'
                            : passwordStrength.label === 'Medium'
                              ? 'bg-yellow-500'
                              : 'bg-emerald-500')
                        }
                        style={{ width: `${Math.max(15, (passwordStrength.score / 5) * 100)}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-gray-400">
                      Use at least 12 characters with a mix of letters, numbers, and symbols.
                    </p>
                  </div>
                )}

                {authMode === 'signup' && turnstileSiteKey && (
                  <div className="mt-3 space-y-1">
                    <div id="turnstile-container" className="flex justify-center" />
                    <p className="text-[11px] text-gray-400 text-center">
                      Quick security check to prevent spam accounts.
                    </p>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="w-full px-4 py-2.5 bg-ipl-gold hover:bg-ipl-gold/90 text-black font-semibold rounded-lg transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {authSubmitting
                    ? 'Please wait…'
                    : authMode === 'signin'
                      ? 'Sign In'
                      : 'Create Account'}
                </button>
              </form>

              <div className="mt-6 text-center">
                <button
                  type="button"
                  onClick={() => {
                    setAuthError(null);
                    setAuthMode(authMode === 'signin' ? 'signup' : 'signin');
                  }}
                  className="text-ipl-gold hover:text-ipl-gold/80 text-sm cursor-pointer"
                >
                  {authMode === 'signin' ? "Don't have an account? Sign up" : 'Already have an account? Sign in'}
                </button>
              </div>

              <button
                type="button"
                onClick={() => setShowAuthModal(false)}
                className="absolute top-4 right-4 text-gray-400 hover:text-gray-300 cursor-pointer"
                aria-label="Close sign in dialog"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Authenticated view
  return (
    <div className="min-h-screen bg-ipl-dark">
      <Navbar />
      <main className="max-w-3xl mx-auto px-4 py-16">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div className="flex items-center gap-4">
            {picture && !avatarFailed ? (
              <img
                src={picture}
                alt={displayName || email}
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
                className="w-12 h-12 rounded-full object-cover border border-white/20"
              />
            ) : (
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-ipl-gold to-ipl-purple flex items-center justify-center text-black font-bold text-lg">
                {avatarInitials}
              </div>
            )}
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-2xl font-bold text-white">Account settings</h1>
                {authProvider === 'google' && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-2.5 py-0.5 text-[11px] font-medium text-gray-200">
                    Google Connected
                  </span>
                )}
                {emailVerified && (
                  <span className="inline-flex items-center rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                    Verified
                  </span>
                )}
              </div>
              <p className="text-sm text-gray-400">Manage your profile, favorites, and security.</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/20 text-white border border-white/15 transition-all disabled:opacity-60 cursor-pointer"
          >
            {signingOut ? 'Signing out…' : 'Sign Out'}
          </button>
        </div>

        {(feedback || error) && (
          <div className="mb-6">
            {feedback && (
              <div className="mb-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 text-sm text-emerald-200">
                {feedback}
              </div>
            )}
            {error && (
              <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-2 text-sm text-red-200">
                {error}
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Profile */}
          <section className="lg:col-span-2 bg-white/5 border border-white/10 rounded-2xl p-6 backdrop-blur-sm">
            <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <Icon name="team" size={16} /> Profile
            </h2>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">Display name</label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full bg-white/5 border border-white/20 rounded-xl px-4 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-ipl-gold focus:ring-2 focus:ring-ipl-gold/20 transition-all"
                  placeholder="How you appear in chat and personalized areas"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">Email</label>
                <input
                  type="text"
                  value={email}
                  disabled
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-gray-400 cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-2">Favorite teams</label>
                <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto">
                  {teams.map((team) => {
                    const active = favoriteTeamIds.includes(team.id);
                    return (
                      <button
                        key={team.id}
                        type="button"
                        onClick={() => handleToggleTeam(team.id)}
                        className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                          active
                            ? 'bg-ipl-gold/20 text-ipl-gold border-ipl-gold/60'
                            : 'bg-white/5 text-gray-300 border-white/20 hover:bg-white/10'
                        }`}
                      >
                        {team.shortName}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-1 text-[11px] text-gray-500">
                  These teams will be used to personalize your For You feed and match reminders.
                </p>
              </div>

              <button
                type="button"
                onClick={handleSaveProfile}
                disabled={savingProfile}
                className="mt-2 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-gradient-to-r from-ipl-gold to-ipl-purple text-white shadow-md hover:shadow-lg hover:scale-[1.02] transition-all disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
              >
                {savingProfile ? 'Saving…' : 'Save profile'}
              </button>
            </div>
          </section>

          {/* Security */}
          <section className="bg-white/5 border border-white/10 rounded-2xl p-6 backdrop-blur-sm space-y-4">
            <h2 className="text-lg font-semibold text-white mb-2 flex items-center gap-2">
              <Icon name="stats" size={16} /> Security
            </h2>

            {!hasPassword && (
              <p className="text-xs text-sky-200/90 bg-sky-500/10 border border-sky-500/30 rounded-xl px-3 py-2">
                Signed in with Google. You can optionally add a backup password for email sign-in.
              </p>
            )}

            <div className="space-y-3">
              {hasPassword && (
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">Current password</label>
                  <input
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full bg-white/5 border border-white/20 rounded-xl px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-ipl-gold focus:ring-2 focus:ring-ipl-gold/20 transition-all"
                  />
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">
                  {hasPassword ? 'New password' : 'Set backup password'}
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full bg-white/5 border border-white/20 rounded-xl px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-ipl-gold focus:ring-2 focus:ring-ipl-gold/20 transition-all"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">Confirm password</label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full bg-white/5 border border-white/20 rounded-xl px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-ipl-gold focus:ring-2 focus:ring-ipl-gold/20 transition-all"
                />
              </div>
              <p className="text-[11px] text-gray-500">
                Passwords must be at least 12 characters. Avoid common phrases like &quot;password&quot; or &quot;123456&quot;.
              </p>
              <button
                type="button"
                onClick={handleChangePassword}
                disabled={changingPassword}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-white/10 text-white hover:bg-white/20 border border-white/20 transition-all disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
              >
                {changingPassword
                  ? 'Saving…'
                  : hasPassword
                    ? 'Change password'
                    : 'Set backup password'}
              </button>
            </div>

            <div className="mt-4 pt-4 border-t border-white/10 space-y-2 text-xs text-gray-300">
              <div className="flex items-center justify-between">
                <span>Active sessions</span>
                <span className="text-gray-100 font-semibold">
                  {sessionCount === null ? '—' : sessionCount}
                </span>
              </div>
              <button
                type="button"
                onClick={handleRevokeSessions}
                disabled={revokingSessions}
                className="mt-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-[11px] font-semibold bg-red-600/20 text-red-300 hover:bg-red-600/30 border border-red-500/40 transition-all disabled:opacity-60 disabled:cursor-not-allowed w-full cursor-pointer"
              >
                {revokingSessions ? 'Revoking sessions…' : 'Sign out of other sessions'}
              </button>
            </div>
          </section>
        </div>

        {/* Support & Issues */}
        <section className="mt-10 bg-blue-900/20 border border-blue-500/40 rounded-2xl p-6">
          <h2 className="text-lg font-semibold text-blue-300 mb-2">Support & Issues</h2>
          <p className="text-xs text-blue-100 mb-3">
            Having problems? Report issues, track status, and find answers to common questions.
          </p>
          <div className="flex flex-wrap gap-3">
            <a
              href="/issues"
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-blue-600 text-white hover:bg-blue-500 shadow-md shadow-blue-900/40 transition-all"
            >
              Report an Issue
            </a>
            <a
              href="/issues?tab=faq"
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-gray-600 text-white hover:bg-gray-500 shadow-md shadow-gray-900/40 transition-all"
            >
              View FAQ
            </a>
          </div>
        </section>

        {/* Danger zone */}
        <section className="mt-10 bg-red-900/20 border border-red-500/40 rounded-2xl p-6">
          <h2 className="text-lg font-semibold text-red-300 mb-2">Danger zone</h2>
          <p className="text-xs text-red-100 mb-3">
            Deleting your account will remove your profile and anonymize your chat messages. This
            action cannot be undone.
          </p>
          <button
            type="button"
            onClick={handleDeleteAccount}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-red-600 text-white hover:bg-red-500 shadow-md shadow-red-900/40 transition-all cursor-pointer"
          >
            Delete my account
          </button>
        </section>
      </main>
      <Footer />
    </div>
  );
}
