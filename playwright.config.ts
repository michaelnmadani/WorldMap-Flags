import { defineConfig, devices } from '@playwright/test';

// The tests run against a build made for them (`npm run build:test`, in dist-test), which has
// the switches they use (src/core/hooks.ts). tests/e2e/release.spec.ts runs against the real
// build (`npm run build`, in dist) and checks that it works and that the switches are not in it.
const phone = { ...devices['iPhone 13'], browserName: 'chromium' as const };
// (The ports and the real build's folder can be changed, to test beside a server that is already running.)
const port = Number(process.env.E2E_PORT ?? 4173);
const releasePort = Number(process.env.RELEASE_PORT ?? 4174);
const releaseDir = process.env.RELEASE_DIR ?? 'dist';

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 90_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${port}`,
    trace: 'off',
  },
  projects: [
    { name: 'iphone', testIgnore: /release\.spec\.ts/, use: phone },
    { name: 'release', testMatch: /release\.spec\.ts/, use: { ...phone, baseURL: `http://localhost:${releasePort}` } },
  ],
  // Two previews of one project at once: Vite would refuse the second without --bypass-lock.
  webServer: [
    { command: `npx vite preview --outDir dist-test --port ${port} --strictPort --bypass-lock`, url: `http://localhost:${port}`, reuseExistingServer: true, timeout: 60_000 },
    { command: `npx vite preview --outDir ${releaseDir} --port ${releasePort} --strictPort --bypass-lock`, url: `http://localhost:${releasePort}`, reuseExistingServer: true, timeout: 60_000 },
  ],
});
