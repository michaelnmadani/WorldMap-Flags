// These run against the real build (dist), the one the website and the apps are made from.
// Every other test uses a build with switches for testing (see playwright.config.ts).
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';

const DIST = process.env.RELEASE_DIR ?? 'dist';

const tap = async (page: Page, selector: string) => {
  await page.locator(selector).first().click();
  await page.waitForTimeout(400);
};

/** Every address the page asks for that is not this site. */
function elsewhere(page: Page): string[] {
  const out: string[] = [];
  page.on('request', (r) => {
    const url = new URL(r.url());
    if (url.protocol.startsWith('http') && url.hostname !== 'localhost') out.push(r.url());
  });
  return out;
}

test.beforeEach(({ page }) => {
  page.on('pageerror', (e) => {
    throw e;
  });
});

test('the real build has no test switches and no database address in it', () => {
  const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? (f.name === 'voice' || f.name === 'voice-atlas' ? [] : files(join(dir, f.name))) : /\.(js|html|json|webmanifest)$/.test(f.name) ? [join(dir, f.name)] : []));
  const built = files(DIST);
  expect(built.length).toBeGreaterThan(20);
  for (const f of built) {
    const text = readFileSync(f, 'utf8');
    expect(text.includes('__GH_'), `${f} has a test switch`).toBe(false);
    expect(/[a-z0-9]{20}\.supabase\.co/.test(text), `${f} has the database address`).toBe(false);
  }
  for (const page of ['index.html', 'atlas.html', 'bible.html']) {
    const policy = /Content-Security-Policy" content="([^"]+)"/.exec(readFileSync(join(DIST, page), 'utf8'))?.[1] ?? '';
    expect(policy).toContain("connect-src 'self';");
    expect(policy).toContain("default-src 'self'");
  }
});

test('a game can be played in each of the three, and nothing is asked of any other site', async ({ page }) => {
  const asked = elsewhere(page);
  // Globe Hopper
  await page.goto('/');
  await page.locator('text=Tap to Play!').click({ force: true });
  await page.locator('.name-input').fill('Emma');
  await tap(page, "text=Let's go!");
  await expect(page.locator('.home-hello')).toContainText('Hi, Emma!');
  await tap(page, 'text=Map Quiz');
  await tap(page, "text=Let's fly!");
  await page.locator('.choice:not([disabled])').first().click({ force: true });
  await expect(page.locator('.feedback.show')).toBeVisible();

  // Atlas shares the players
  await page.goto('/atlas.html');
  await expect(page.locator('html')).toHaveAttribute('data-edition', 'grownup');
  await expect(page).toHaveTitle('Globe Hopper Atlas');
  await tap(page, '.btn-play');
  await tap(page, '.player-card:has-text("Emma") .player-pick');
  await expect(page.locator('.home-hello')).toContainText('Welcome, Emma');

  // Lands of Milk and Honey keeps its own
  await page.goto('/bible.html');
  await expect(page.locator('html')).toHaveAttribute('data-edition', 'bible');
  await expect(page).toHaveTitle('Lands of Milk and Honey');
  expect(asked).toEqual([]);
});

test('typing the test switches into the real build opens nothing', async ({ page }) => {
  const asked = elsewhere(page);
  await page.addInitScript(() => Object.assign(window, { __GH_APP__: true, __GH_ANDROID__: true, __GH_PASS__: true, __GH_TEST_BUILD__: true, __GH_COMMUNITY__: true, __GH_PEEK__: true, __GH_EDITION__: 'grownup' }));
  await page.goto('/');
  // Still Globe Hopper, not the edition the switch asks for.
  await expect(page.locator('html')).not.toHaveAttribute('data-edition', 'grownup');
  await page.locator('text=Tap to Play!').click({ force: true });
  await page.locator('.name-input').fill('Leo');
  await tap(page, "text=Let's go!");
  await expect(page.locator('.home-hello')).toContainText('Hi, Leo!');
  // No community, and the pass is neither owned nor for sale here: the website only describes it.
  await expect(page.locator('text=Community')).toHaveCount(0);
  await tap(page, '.advanced-tile');
  await expect(page.locator('.pass-card')).toContainText('Explorer Pass');
  await tap(page, '.pin-tile');
  await expect(page.locator('.screen-pass')).toBeVisible();
  await expect(page.locator('.pass-web')).toContainText('part of the Globe Hopper app');
  await expect(page.locator('.pass-actions .btn-primary')).toHaveCount(0);
  const save = await page.evaluate(() => JSON.parse(localStorage.getItem('globe-hopper.save.v1') ?? '{}'));
  expect(save.passOwned).toBeUndefined();
  // Nor does a game give its answers away.
  await tap(page, '[aria-label=Back]');
  await tap(page, '[aria-label=Back]');
  await tap(page, 'text=Map Quiz');
  await tap(page, "text=Let's fly!");
  await page.waitForSelector('.choice:not([disabled])', { timeout: 20_000 });
  await expect(page.locator('[data-right]')).toHaveCount(0);
  expect(asked).toEqual([]);
});
