// For everyone, and safely: playing with the keyboard alone, windows that keep the focus, names for
// a screen reader, a map that will not load, two tabs at once, and what the page may load.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { expect, test, type Page } from '@playwright/test';

const PAGES = [
  { name: 'Globe Hopper', url: '/', key: 'globe-hopper.save.v1' },
  { name: 'Atlas', url: '/atlas.html', key: 'globe-hopper.save.v1' },
  { name: 'Milk and Honey', url: '/bible.html', key: 'globe-hopper.bible.save.v1' },
];

/** Starts with one player called Ada already there. */
async function withAda(page: Page, key: string, more: Record<string, unknown> = {}): Promise<void> {
  await page.addInitScript(
    ([k, extra]) => {
      if (localStorage.getItem(k as string)) return;
      const ada = { id: 'ada1', name: 'Ada', avatar: '🦊', color: '#5b7cfa', created: 1 };
      localStorage.setItem(k as string, JSON.stringify({ version: 1, players: [ada], activePlayerId: 'ada1', scores: [], ...(extra as object) }));
    },
    [key, more] as const,
  );
}

/** From the title screen to the players. (A tap in the first moments meets the check for updates instead.) */
async function start(page: Page): Promise<void> {
  await expect(async () => {
    if (await page.locator('.screen-splash:not([inert]) .btn-play').count()) await page.locator('.btn-play').click({ force: true, timeout: 1000 });
    await expect(page.locator('.screen-players')).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 20_000 });
  await page.waitForTimeout(400);
}

/** Presses Tab until the thing with the focus is called `name`, as someone without a mouse would. */
async function tabTo(page: Page, name: RegExp): Promise<void> {
  for (let i = 0; i < 40; i++) {
    const now = await page.evaluate(() => {
      const e = document.activeElement;
      return e && e.matches('button, input, a, select') ? e.getAttribute('aria-label') || e.textContent || '' : '';
    });
    if (name.test(now)) return;
    await page.keyboard.press('Tab');
  }
  throw new Error(`Tab never reached ${name}`);
}

for (const { name, url, key } of PAGES) {
  test(`${name} can be played with the keyboard alone`, async ({ page }) => {
    await withAda(page, key);
    await page.addInitScript(() => Object.assign(window, { __GH_PEEK__: true }));
    await page.goto(url);
    await tabTo(page, /tap to|click to|start/i);
    await page.keyboard.press('Enter');
    await expect(page.locator('.screen-players')).toBeFocused();
    await tabTo(page, /^Play as Ada$/);
    await page.keyboard.press('Enter');
    await expect(page.locator('.screen-home')).toBeVisible();
    await tabTo(page, name === 'Milk and Honey' ? /^Place Quiz/ : /^Map Quiz/);
    await page.keyboard.press('Enter');
    await expect(page.locator('.screen-setup')).toBeVisible();
    await tabTo(page, /fly|^Start/i);
    await page.keyboard.press('Enter');
    const right = page.locator('.choice[data-right]:not([disabled])');
    await right.waitFor({ timeout: 20_000 });
    await right.focus();
    await page.keyboard.press('Enter');
    // The answer card takes over the focus, and gives it back to the next choices.
    await expect(page.locator('.feedback .btn-next')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('.choices')).toBeFocused();
    // Escape asks before leaving, and Escape again stays.
    await page.locator('.choice:not([disabled])').first().waitFor({ timeout: 20_000 });
    await page.keyboard.press('Escape');
    const ask = page.getByRole('dialog', { name: 'Leave this game?' });
    await expect(ask).toBeVisible();
    await page.waitForTimeout(500);
    await page.keyboard.press('Escape');
    await expect(ask).toHaveCount(0);
    await expect(page.locator('.screen-game')).toBeVisible();
  });

  test(`${name}: every main screen passes the automatic accessibility checks`, async ({ page }) => {
    await withAda(page, key);
    await page.goto(url);
    const axe = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
    await page.evaluate(axe);
    // (Not Poppy's speech bubble: it comes and goes by itself, and half faded in it always looks pale.)
    const check = async (where: string) => {
      await page.waitForTimeout(900);
      const faults = await page.evaluate(async () => {
        const run = (window as unknown as { axe: { run: (c: object, o: object) => Promise<{ violations: { id: string; impact: string; nodes: { target: string[] }[] }[] }> } }).axe;
        const { violations } = await run.run({ exclude: [['.caption']] }, { resultTypes: ['violations'], runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] });
        return violations.map((v) => `${v.impact} ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
      });
      expect(faults, where).toEqual([]);
    };
    await check('splash');
    await start(page);
    await check('players');
    await page.locator('.player-card.add').click();
    await check('new player');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
    await page.locator('.player-pick').first().click();
    await check('home');
    await page.locator('[aria-label="Settings"]').click();
    await check('settings');
    await page.locator('.settings').evaluate((e) => e.scrollTo(0, 1e6));
    await check('settings, the end');
    await page.locator('.topbar [aria-label="Back"]').click();
    await page.waitForTimeout(400);
    await page.locator('.mode-tile').first().click();
    await check('setup');
  });

  test(`${name} loads and runs only its own files`, async ({ page }) => {
    await page.addInitScript(() => {
      const seen: string[] = [];
      Object.assign(window, { __blocked: seen });
      document.addEventListener('securitypolicyviolation', (e) => seen.push(`${e.violatedDirective} ${e.blockedURI}`));
    });
    await withAda(page, key);
    await page.goto(url);
    await start(page);
    await page.locator('.player-pick').first().click();
    await page.locator('.mode-tile').first().click();
    await page.waitForTimeout(400);
    await page.locator('.btn-go').click();
    await page.locator('.choice:not([disabled])').first().waitFor({ timeout: 20_000 });
    const blocked = () => page.evaluate(() => (window as unknown as { __blocked: string[] }).__blocked);
    expect(await blocked()).toEqual([]);
    // Something that does not belong: a script written into the page, and a call to another place.
    const ran = await page.evaluate(async () => {
      const s = document.createElement('script');
      s.textContent = 'window.__intruder = true';
      document.body.appendChild(s);
      const sent = await fetch('https://example.com/').then(() => true, () => false);
      return { script: '__intruder' in window, sent };
    });
    expect(ran).toEqual({ script: false, sent: false });
    expect((await blocked()).length).toBe(2);
  });
}

test('a window keeps the focus inside it, closes with Escape and hands the focus back', async ({ page }) => {
  await withAda(page, PAGES[0].key);
  await page.goto('/');
  await start(page);
  await tabTo(page, /^Edit Ada$/);
  await page.keyboard.press('Enter');
  const window_ = page.getByRole('dialog', { name: 'Edit explorer' });
  await expect(window_).toBeFocused();
  for (let i = 0; i < 35; i++) {
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => !document.activeElement?.closest('.stage'))).toBe(true);
  }
  // The arrow keys go round the colours, and the chosen one says so.
  await page.getByRole('radio', { name: 'Pink' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('radio', { name: 'Yellow', exact: true })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('radio', { name: 'Yellow', exact: true })).toHaveAttribute('aria-checked', 'true');
  await page.keyboard.press('Escape');
  await expect(window_).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Edit Ada' })).toBeFocused();
});

for (const { name, url, key } of [PAGES[0], PAGES[2]]) {
  test(`${name}: when the map cannot be fetched it says so, and trying again works`, async ({ browser, baseURL }) => {
    const context = await browser.newContext({ serviceWorkers: 'block', baseURL });
    const page = await context.newPage();
    await withAda(page, key);
    await page.route(/data\/(world|bible-map)\.json/, (r) => r.abort());
    await page.goto(url);
    await start(page);
    await page.locator('.player-pick').first().click();
    await page.locator('.mode-tile').first().click();
    await page.waitForTimeout(400);
    await page.locator('.btn-go').click();
    await expect(page.getByRole('alert')).toContainText('could not be loaded');
    await page.unroute(/data\/(world|bible-map)\.json/);
    await page.getByRole('button', { name: 'Try again' }).click();
    await page.locator('.choice:not([disabled])').first().waitFor({ timeout: 20_000 });
    await expect(page.getByRole('alert')).toHaveCount(0);
    await context.close();
  });
}

test('two tabs: what one saves is not lost when the other saves', async ({ page, context }) => {
  const key = PAGES[0].key;
  await withAda(page, key);
  await page.goto('/');
  await start(page);
  const other = await context.newPage();
  await other.goto('/atlas.html');
  await start(other);
  await other.locator('.player-card.add').click();
  await other.locator('.name-input').fill('Ben');
  await other.locator('.player-form .btn-primary').click();
  await expect(other.locator('.screen-home')).toBeVisible();
  // Back in the first tab, which had only heard of Ada.
  await page.locator('.player-pick').first().click();
  await expect(page.locator('.screen-home')).toBeVisible();
  const names = () => page.evaluate((k) => (JSON.parse(localStorage.getItem(k)!) as { players: { name: string }[] }).players.map((p) => p.name), key);
  expect(await names()).toEqual(['Ada', 'Ben']);
  await page.locator('.player-chip').click();
  await expect(page.locator('.player-card:not(.add)')).toHaveCount(2);
  // And in the middle of a game here, a player deleted or added over there is not undone by the score.
  await page.waitForTimeout(400);
  await page.locator('.player-pick').first().click();
  await page.locator('.mode-tile').first().click();
  await page.waitForTimeout(400);
  await page.locator('.btn-go').click();
  await page.locator('.choice:not([disabled])').first().waitFor({ timeout: 20_000 });
  await other.locator('.player-chip').click();
  await other.waitForTimeout(400);
  await other.locator('.player-card.add').click();
  await other.locator('.name-input').fill('Cleo');
  await other.locator('.player-form .btn-primary').click();
  await expect(other.locator('.screen-home')).toBeVisible();
  await page.locator('.choice:not([disabled])').first().click();
  await expect(page.locator('.feedback.show')).toBeVisible();
  expect(await names()).toEqual(['Ada', 'Ben', 'Cleo']);
  const answered = await page.evaluate((k) => (JSON.parse(localStorage.getItem(k)!) as { players: { name: string; stats: { answered: number } }[] }).players[0].stats.answered, key);
  expect(answered).toBe(1);
});

test('"Reset the whole app" deletes the players but not what was bought', async ({ page }) => {
  const key = PAGES[1].key;
  await withAda(page, key, { passOwned: true });
  await page.addInitScript((k) => localStorage.setItem(`${k}.broken`, '{"players":[{"name":"Old"}'), key);
  await page.goto('/atlas.html');
  await start(page);
  await page.locator('[aria-label="Settings"]').click();
  await page.waitForTimeout(400);
  await page.getByRole('button', { name: /grown-up settings|player settings|manage/i }).first().click();
  await page.getByRole('button', { name: /reset the whole app/i }).click();
  await expect(page.getByRole('dialog', { name: /reset everything/i })).toContainText('Globe Hopper as well');
  await page.getByRole('button', { name: /reset all/i }).click();
  await expect(page.locator('.screen-splash')).toBeVisible();
  const left = await page.evaluate((k) => ({ save: JSON.parse(localStorage.getItem(k)!) as { players: unknown[]; passOwned?: boolean }, broken: localStorage.getItem(`${k}.broken`) }), key);
  expect(left.save.players).toEqual([]);
  expect(left.save.passOwned).toBe(true);
  expect(left.broken).toBeNull();
});
