import { test, expect } from '@playwright/test';

const PUBLIC_ROUTES = [
  '/',
  '/ipl',
  '/ipl/points-table',
  '/ipl/news',
  '/ipl/retentions',
  '/matches',
  '/teams',
  '/teams/pbks',
  '/teams/lsg',
  '/players',
  '/players/191',
  '/players/137',
  '/retentions',
  '/ipl/retentions',
  '/news',
  '/news/ipl-2027-bcci-next-step-marco-jansen-mitchell-marsh-retirements-row',
  '/stats',
  '/predictions',
  '/live-score',
  '/matchday',
  '/account',
  '/analytics',
  '/wpl',
  '/wpl/matches',
  '/wpl/teams',
  '/wpl/points-table',
  '/wpl/leaderboard',
  '/wpl/stats',
];

async function assertCleanPageLoad(
  page: import('@playwright/test').Page,
  route: string,
  checkHorizontalOverflow = false,
) {
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  const serverErrors: string[] = [];

  const onPageError = (err: Error) => pageErrors.push(err.message);
  const onConsole = (msg: import('@playwright/test').ConsoleMessage) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  };
  const onResponse = (res: import('@playwright/test').Response) => {
    if (res.status() >= 500) {
      serverErrors.push(`${res.status()} ${res.url()}`);
    }
  };

  page.on('pageerror', onPageError);
  page.on('console', onConsole);
  page.on('response', onResponse);

  try {
    const response = await page.goto(route, { waitUntil: 'domcontentloaded' });
    expect(response, `Expected response for ${route}`).not.toBeNull();
    expect(response!.status(), `Route ${route} returned HTTP ${response!.status()}`).toBeLessThan(400);

    await page.waitForLoadState('networkidle', { timeout: 5_000 }).catch(() => {});

    expect(pageErrors, `Uncaught page errors on ${route}: ${pageErrors.join(' | ')}`).toEqual([]);
    expect(serverErrors, `5xx responses on ${route}: ${serverErrors.join(' | ')}`).toEqual([]);
    expect(consoleErrors, `Console errors on ${route}: ${consoleErrors.join(' | ')}`).toEqual([]);

    if (checkHorizontalOverflow) {
      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      expect(
        overflow.scrollWidth,
        `Horizontal overflow on mobile ${route}: scrollWidth=${overflow.scrollWidth} > innerWidth=${overflow.innerWidth}`,
      ).toBeLessThanOrEqual(overflow.innerWidth + 2);
    }
  } finally {
    page.off('pageerror', onPageError);
    page.off('console', onConsole);
    page.off('response', onResponse);
  }
}

test.describe('Public Routes Functional & Console-Error Smoke Crawl', () => {
  test('desktop routes render cleanly without runtime, 5xx, or console errors', async ({ page }) => {
    test.setTimeout(120_000);
    for (const route of PUBLIC_ROUTES) {
      await assertCleanPageLoad(page, route, false);
    }
  });

  test('key mobile routes render without horizontal overflow or runtime errors', async ({ page }) => {
    test.setTimeout(60_000);
    await page.setViewportSize({ width: 390, height: 844 });
    for (const route of ['/', '/ipl', '/matches', '/teams', '/players', '/predictions', '/account', '/wpl']) {
      await assertCleanPageLoad(page, route, true);
    }
  });
});
