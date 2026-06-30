import { defineConfig, devices } from '@playwright/test';

/**
 * E2E runs against a REAL build of the app on a throwaway port, backed by a fresh
 * in-memory SQLite DB and deterministic synthetic market data — never the prod demo.
 *
 *  - DB_PATH=':memory:'   → clean DB seeded with demo/demo on every server start
 *  - MARKET_SYNTHETIC='1' → no flaky yahoo network calls; seeded, offline history
 *  - NODE_ENV='test'      → auth cookie is NOT Secure, so it survives plain http
 *
 * The DB lives for the server's lifetime, so a browser reload still sees persisted
 * state. Tests share that one server, hence a single worker + serial execution.
 */
const PORT = 3299;
const BASE_URL = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: BASE_URL,
    trace: 'on-first-retry',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm run build && npm start',
    url: BASE_URL,
    timeout: 120_000,
    reuseExistingServer: !process.env.CI,
    env: {
      PORT: String(PORT),
      DB_PATH: ':memory:',
      MARKET_SYNTHETIC: '1',
      NODE_ENV: 'test',
    },
  },
});
