import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { defineConfig } from '@playwright/test';

const TEST_PORT = Number(process.env.PLAYWRIGHT_PORT || 8799);
const EXTERNAL_BASE_URL = process.env.BASE_URL?.trim();
const BASE_URL = EXTERNAL_BASE_URL || `http://127.0.0.1:${TEST_PORT}`;

function resolveChromiumExecutable(): string | undefined {
  if (process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH) {
    return process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
  }
  const candidates = [
    path.join(
      os.homedir(),
      'Library/Caches/ms-playwright/chromium-1248/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing',
    ),
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ];
  return candidates.find((candidate) => fs.existsSync(candidate));
}

const executablePath = process.env.CI ? undefined : resolveChromiumExecutable();

export default defineConfig({
  testDir: './tests/playwright',
  timeout: 30_000,
  retries: process.env.CI ? 1 : 0,
  use: {
    baseURL: BASE_URL,
    headless: true,
    viewport: { width: 1280, height: 720 },
    ...(executablePath ? { launchOptions: { executablePath } } : {}),
  },
  ...(EXTERNAL_BASE_URL
    ? {}
    : {
        webServer: {
          command:
            `npx wrangler pages dev out --ip 127.0.0.1 --port ${TEST_PORT} ` +
            `--kv SPORTS_KV --kv IPL_CACHE --d1 DB ` +
            `--persist-to .wrangler/test-state ` +
            `--binding ENVIRONMENT=production ` +
            `--binding ADMIN_AUTH_LOCAL_BYPASS=false ` +
            `--binding ADMIN_SESSION_SECRET=playwright-test-session-secret ` +
            `--binding GOOGLE_CLIENT_ID=playwright-test-client-id ` +
            `--binding GOOGLE_CLIENT_SECRET=playwright-test-client-secret ` +
            `--show-interactive-dev-session=false`,
          url: BASE_URL,
          reuseExistingServer: false,
          timeout: 60_000,
        },
      }),
});
