export const ADMIN_BASE_PATH = '/zk-94m7-v3qx';

export type AdminRole =
  | 'owner'
  | 'super_admin'
  | 'match_ops'
  | 'squad_ops'
  | 'content_ops'
  | 'admin'
  | 'players_admin';

export const ROLE_LABELS: Record<string, string> = {
  owner: 'Owner (Full Access)',
  super_admin: 'Super Admin (Full Access)',
  match_ops: 'Match Scorer & Fixtures',
  squad_ops: 'Squads, Players & Venues',
  content_ops: 'Content & Announcements',
  players_admin: 'Squads & Players',
};

export const ROLE_MODULES: Record<string, string[]> = {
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

export function getEffectiveModules(role?: string | null, customPermissions: string[] = []): string[] {
  const clean = String(role || '').trim().toLowerCase();
  const base = ROLE_MODULES[clean] || [];
  if (base.includes('*') || customPermissions.includes('*')) return ['*'];
  return Array.from(new Set([...base, ...customPermissions]));
}

export function hasModulePermission(
  role?: string | null,
  customPermissions: string[] = [],
  moduleKey?: string
): boolean {
  if (!moduleKey) return true;
  const modules = getEffectiveModules(role, customPermissions);
  if (modules.includes('*')) return true;
  return modules.includes(moduleKey);
}

export function getDefaultAdminPath(
  role?: string | null,
  customPermissions: string[] = [],
  league: 'ipl' | 'wpl' = 'ipl'
): string {
  const modules = getEffectiveModules(role, customPermissions);
  if (modules.includes('*') || modules.includes('dashboard')) {
    return `${ADMIN_BASE_PATH}/${league}/dashboard`;
  }
  const firstMod = modules[0] || 'players';
  return `${ADMIN_BASE_PATH}/${league}/${firstMod}`;
}
