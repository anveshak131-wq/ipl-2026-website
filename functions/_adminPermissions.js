export const ADMIN_BASE_PATH = '/zk-94m7-v3qx';

export const ADMIN_ROLES = new Set([
  'owner',
  'super_admin',
  'match_ops',
  'squad_ops',
  'content_ops',
  'admin',
  'players_admin',
]);

export const ROLE_MODULES = {
  owner: ['*'],
  super_admin: ['*'],
  admin: ['*'],
  match_ops: [
    'dashboard',
    'matches',
    'live-score',
    'scorecard',
    'playing-11',
    'toss',
    'points-table',
    'schedule-importer',
  ],
  squad_ops: [
    'players',
    'injuries',
    'teams',
    'venues',
    'achievements',
    'coaches',
    'key-players',
  ],
  players_admin: ['players', 'injuries'],
  content_ops: [
    'dashboard',
    'content',
    'announcements',
    'social',
    'matchday',
    'email-notifications',
  ],
};

const MODULE_API_PREFIXES = {
  dashboard: ['/api/admin/dashboard', '/api/admin/session', '/api/admin/logout'],
  matches: ['/api/matches', '/api/seed', '/api/seed-wpl'],
  'live-score': ['/api/live-score', '/api/ipl-live-score', '/api/wpl-live-score', '/api/live-commentary'],
  scorecard: ['/api/scorecards', '/api/scorecard-sync'],
  'playing-11': ['/api/probable-11', '/api/teams/probable-11'],
  toss: ['/api/matches', '/api/live-score'],
  'points-table': ['/api/matches', '/api/teams'],
  'schedule-importer': ['/api/matches'],
  players: ['/api/players', '/api/restore-players', '/api/admin/scrape-cricbuzz'],
  injuries: ['/api/players'],
  teams: ['/api/teams'],
  venues: ['/api/venues', '/api/settings'],
  achievements: ['/api/achievements'],
  coaches: ['/api/coaches'],
  'key-players': ['/api/key-players'],
  content: ['/api/content', '/api/legal'],
  announcements: ['/api/settings', '/api/content'],
  social: ['/api/social', '/api/content'],
  matchday: ['/api/matches', '/api/settings'],
  'email-notifications': ['/api/admin/send-bulk-email', '/api/admin/email-templates'],
  admins: ['/api/admin/admins'],
  'audit-logs': ['/api/admin/audit-logs'],
  settings: ['/api/settings'],
};

export function normalizeRole(role) {
  const clean = String(role || '').trim().toLowerCase();
  if (clean === 'players_admin') return 'squad_ops';
  return ADMIN_ROLES.has(clean) ? clean : 'match_ops';
}

export function getEffectiveModules(role, customPermissions = []) {
  const normalized = normalizeRole(role);
  const base = ROLE_MODULES[normalized] || [];
  if (base.includes('*')) return ['*'];
  const extra = Array.isArray(customPermissions) ? customPermissions : [];
  if (extra.includes('*')) return ['*'];
  return Array.from(new Set([...base, ...extra]));
}

export function extractAdminModuleFromPagePath(pathname) {
  if (!pathname || !pathname.startsWith(ADMIN_BASE_PATH)) return null;
  const rest = pathname.slice(ADMIN_BASE_PATH.length).replace(/^\/+/, '');
  if (!rest) return 'dashboard';
  const parts = rest.split('/');
  // e.g. /zk-94m7-v3qx/ipl/players -> parts[0] = 'ipl', parts[1] = 'players'
  if (parts[0] === 'ipl' || parts[0] === 'wpl') {
    return parts[1] || 'dashboard';
  }
  return parts[0] || 'dashboard';
}

export function hasPagePermission(role, customPermissions, pathname) {
  const modules = getEffectiveModules(role, customPermissions);
  if (modules.includes('*')) return true;
  const mod = extractAdminModuleFromPagePath(pathname);
  if (!mod) return false;
  return modules.includes(mod);
}

export function hasApiMutationPermission(role, customPermissions, pathname) {
  const modules = getEffectiveModules(role, customPermissions);
  if (modules.includes('*')) return true;
  if (pathname === '/api/admin/session' || pathname === '/api/admin/logout') return true;
  for (const mod of modules) {
    const prefixes = MODULE_API_PREFIXES[mod] || [];
    if (prefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))) {
      return true;
    }
  }
  return false;
}

export function getDefaultLandingPath(role, customPermissions, league = 'ipl') {
  const modules = getEffectiveModules(role, customPermissions);
  if (modules.includes('*') || modules.includes('dashboard')) {
    return `${ADMIN_BASE_PATH}/${league}/dashboard`;
  }
  const firstMod = modules[0] || 'players';
  return `${ADMIN_BASE_PATH}/${league}/${firstMod}`;
}
