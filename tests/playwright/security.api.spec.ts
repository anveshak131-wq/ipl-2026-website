import { test, expect } from '@playwright/test';

const HARDCODED_LEGACY_ADMIN_TOKEN =
  'eyJpZCI6IjEiLCJ1c2VybmFtZSI6ImFkbWluIiwiZW1haWwiOiJhZG1pbkBpcGwyMDI2LmNvbSIsInJvbGUiOiJzdXBlcl9hZG1pbiIsImV4cCI6MTc2Njk2MTgzOTg4MX0=';

test.describe('API Security & Auth Loophole Regression Suite', () => {
  test('rejects unauthenticated mutations on protected admin APIs', async ({ request }) => {
    const mutationChecks: Array<{ method: 'POST' | 'PUT' | 'DELETE'; path: string; data?: Record<string, unknown> }> = [
      { method: 'PUT', path: '/api/settings', data: { maintenanceMode: true } },
      { method: 'POST', path: '/api/live-commentary', data: { matchId: 'sec-test', event: { type: '0', over: '0', ball: '1' } } },
      { method: 'POST', path: '/api/live-score', data: { matchId: 'sec-test' } },
      { method: 'POST', path: '/api/matches', data: { team1: 'RCB', team2: 'MI' } },
      { method: 'PUT', path: '/api/matches', data: { id: '1', status: 'live' } },
      { method: 'DELETE', path: '/api/matches?id=1' },
      { method: 'POST', path: '/api/players', data: { name: 'Injected Player' } },
      { method: 'PUT', path: '/api/players', data: { id: '1', name: 'Injected Player' } },
      { method: 'POST', path: '/api/teams', data: { name: 'Injected Team' } },
      { method: 'POST', path: '/api/scorecards', data: { matchId: 'sec-test' } },
      { method: 'POST', path: '/api/probable-11', data: { teamId: '1' } },
      { method: 'POST', path: '/api/content', data: { title: 'Injected' } },
      { method: 'POST', path: '/api/moderation', data: { action: 'ban' } },
      { method: 'POST', path: '/api/incidents', data: { title: 'Injected' } },
      { method: 'POST', path: '/api/key-players', data: { teamId: '1' } },
      { method: 'POST', path: '/api/coaches', data: { name: 'Injected' } },
      { method: 'POST', path: '/api/achievements', data: { title: 'Injected' } },
      { method: 'POST', path: '/api/seed' },
      { method: 'POST', path: '/api/seed-wpl' },
    ];

    for (const check of mutationChecks) {
      const response = await request.fetch(check.path, {
        method: check.method,
        ...(check.data ? { data: check.data } : {}),
      });
      expect(
        [401, 403],
        `Expected 401/403 for unauthenticated ${check.method} ${check.path}, got ${response.status()}`,
      ).toContain(response.status());
    }
  });

  test('rejects fake Bearer tokens on settings and legacy auth verification', async ({ request }) => {
    for (const fakeAuth of ['Bearer any-fake-token', 'Bearer null', 'Bearer undefined']) {
      const settingsRes = await request.put('/api/settings', {
        headers: { Authorization: fakeAuth },
        data: { maintenanceMode: true },
      });
      expect([401, 403], `Fake token "${fakeAuth}" must be rejected on PUT /api/settings`).toContain(
        settingsRes.status(),
      );
    }

    const hardcodedRes = await request.get(
      `/api/auth?action=verify&token=${encodeURIComponent(HARDCODED_LEGACY_ADMIN_TOKEN)}`,
    );
    expect(hardcodedRes.status(), 'Hardcoded super_admin token must be rejected').toBe(401);

    const missingTokenRes = await request.get('/api/auth?action=verify');
    expect(missingTokenRes.status()).toBe(401);
  });

  test('blocks mutating GET traps and admin-only debug endpoints', async ({ request }) => {
    for (const path of ['/api/seed', '/api/seed-wpl', '/api/restore-players?restoreAll=true', '/api/debug-scorecards']) {
      const res = await request.get(path);
      expect([401, 403], `Expected 401/403 for unauthenticated GET ${path}, got ${res.status()}`).toContain(res.status());
    }
  });

  test('removed legacy email endpoints and legacy admin probes are not exposed', async ({ request }) => {
    const removedEmailEndpoints: Array<{ method: 'GET' | 'POST'; path: string }> = [
      { method: 'POST', path: '/api/email-service' },
      { method: 'GET', path: '/api/email-queue' },
      { method: 'GET', path: '/api/email-preferences' },
      { method: 'GET', path: '/api/email-segmentation/segment' },
      { method: 'GET', path: '/api/email-analytics' },
      { method: 'GET', path: '/api/admin-email-dashboard/stats' },
    ];

    for (const endpoint of removedEmailEndpoints) {
      const res = await request.fetch(endpoint.path, { method: endpoint.method });
      const expectedStatuses = endpoint.method === 'POST' ? [404, 405] : [404];
      expect(expectedStatuses, `${endpoint.method} ${endpoint.path} should not execute`).toContain(res.status());
    }

    for (const probe of ['/admin', '/admin-2026', '/ipl-admin-2026', '/wpl-admin-2026', '/wpl-admin-2026/live-score-ai']) {
      const res = await request.get(probe, { maxRedirects: 0 });
      expect(res.status(), `Legacy admin probe ${probe} should return 404`).toBe(404);
    }
  });

  test('enforces Google OAuth gating on /ops and /api/admin/*', async ({ request }) => {
    for (const opsPath of ['/ops', '/ops/ipl', '/ops/ipl/settings', '/ops/wpl']) {
      const opsApiLikeRes = await request.get(opsPath, {
        headers: { Accept: 'application/json' },
        maxRedirects: 0,
      });
      expect(
        opsApiLikeRes.status(),
        `Expected 401 on JSON request to ${opsPath}, got ${opsApiLikeRes.status()} (${opsApiLikeRes.url()})`,
      ).toBe(401);

      const opsHtmlRes = await request.get(opsPath, {
        headers: { Accept: 'text/html' },
        maxRedirects: 0,
      });
      expect(
        [302, 401, 403],
        `Expected 302/401/403 on unauthenticated ${opsPath}, got ${opsHtmlRes.status()} (${opsHtmlRes.url()})`,
      ).toContain(opsHtmlRes.status());
      if (opsHtmlRes.status() === 302) {
        expect(opsHtmlRes.headers()['location']).toContain('/api/admin/google/login');
      }
    }

    const sessionRes = await request.get('/api/admin/session');
    expect(sessionRes.status()).toBe(401);

    const legacyLoginRes = await request.post('/api/admin/login', {
      data: { email: 'admin@example.com', password: 'password' },
    });
    expect(legacyLoginRes.status()).toBe(403);

    const legacySetupRes = await request.post('/api/admin/setup', {
      data: { email: 'admin@example.com', password: 'password' },
    });
    expect(legacySetupRes.status()).toBe(403);
  });

  test('public read APIs respond cleanly without internal debug payload leakage', async ({ request }) => {
    const publicReadPaths = [
      '/api/players?league=ipl',
      '/api/players?league=wpl',
      '/api/teams?league=ipl',
      '/api/matches?league=ipl',
      '/api/matches?league=wpl',
      '/api/settings',
      '/api/predictions',
    ];

    for (const path of publicReadPaths) {
      const res = await request.get(path);
      expect(res.status(), `GET ${path} should not error`).toBeLessThan(500);
      expect(res.ok(), `GET ${path} returned ${res.status()}`).toBeTruthy();
    }

    for (const league of ['ipl', 'wpl']) {
      const statsRes = await request.get(`/api/stats?league=${league}&type=all`);
      expect(statsRes.status()).toBe(200);
      const statsJson = await statsRes.json();
      expect(statsJson).not.toHaveProperty('debug');

      const playersRes = await request.get(`/api/players?league=${league}&includeInactive=true`);
      expect(playersRes.status()).toBe(200);
      const playersList = await playersRes.json();
      expect(Array.isArray(playersList)).toBeTruthy();
      const seenIds = new Set<string>();
      for (const player of playersList) {
        const id = String(player?.id || '');
        expect(seenIds.has(id), `Duplicate player ID detected in ${league}: ${id} (${player?.name})`).toBeFalsy();
        seenIds.add(id);
      }
    }
  });
});
