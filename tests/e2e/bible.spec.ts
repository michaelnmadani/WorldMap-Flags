import { expect, test, type Page } from '@playwright/test';

// Lands of Milk and Honey: the third edition, on its own page with its own save.

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    (window as { __GH_PEEK__?: boolean }).__GH_PEEK__ = true;
  });
});

async function newPlayer(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/bible.html');
  await expect(page).toHaveTitle('Lands of Milk and Honey');
  await page.click('.btn-play');
  await page.fill('.name-input', 'Ruth');
  await page.locator('.sheet button.btn-primary').last().click();
  await expect(page.locator('.home-hello .title')).toHaveText('Welcome, Ruth');
  return errors;
}

test('plays a place quiz to the end and collects places', async ({ page }) => {
  const errors = await newPlayer(page);
  await page.click('.mode-tile >> nth=0');
  await expect(page.locator('.setup')).toContainText('More places');
  await expect(page.locator('.setup')).not.toContainText('countries');
  await page.click('.btn-go');
  for (let i = 0; i < 10; i++) {
    await page.locator('.choice[data-right]').click();
    // The card from the last question is still in the page, below the screen: wait for this one.
    await expect(page.locator('.feedback.show')).toContainText('Correct');
    if (i < 9) {
      await page.locator('.feedback.show .btn-next').click();
      await expect(page.locator('.feedback.show')).toHaveCount(0);
    }
  }
  await expect(page.locator('.result-score')).toBeVisible({ timeout: 15_000 });
  await expect(page.locator('body')).toContainText('10 of 10 right');
  await page.locator('button', { hasText: 'Home' }).click();
  await expect(page.locator('.mini-tile', { hasText: 'Places' })).toContainText('/170');
  expect(errors).toEqual([]);
});

test('every kind of question can be answered', async ({ page }) => {
  const errors = await newPlayer(page);
  for (const i of [1, 2, 3]) {
    await page.click(`.mode-tile >> nth=${i}`);
    await page.click('.btn-go');
    await page.locator('[data-right]').click();
    await expect(page.locator('.feedback.show')).toContainText('Correct');
    await page.locator('.topbar .icon-btn, .game-top .icon-btn').first().click();
    const leave = page.locator('.sheet button', { hasText: /Leave|Quit|End/ });
    if (await leave.count()) await leave.first().click();
    await expect(page.locator('.mode-grid')).toBeVisible();
  }
  expect(errors).toEqual([]);
});

test('follows a journey to the end', async ({ page }) => {
  const errors = await newPlayer(page);
  await page.click('.journeys-tile');
  await page.locator('.journey-list button').first().click();
  const next = page.locator('.journey-nav .btn-primary');
  await expect(next).toHaveText(/Begin/);
  for (let i = 0; i < 30; i++) {
    const label = (await next.textContent()) ?? '';
    await next.click();
    if (label.includes('Finish')) break;
    // Wait for the next stop, so a quick second tap cannot skip past the end.
    await expect(page.locator('.journey-kicker')).toContainText(`Stop ${i + 1} of`);
  }
  await expect(page.locator('.journey-list')).toBeVisible();
  await expect(page.locator('.journey-list button').first()).toHaveClass(/done/);
  expect(errors).toEqual([]);
});

test('shows the lie of the land on the Explore map, and remembers when it is turned off', async ({ page }) => {
  // They are fetched as the app starts.
  const pictures = Promise.all(['relief.webp', 'relief-paul.webp', 'relief-near.webp'].map((f) => page.waitForResponse((r) => r.url().endsWith(`/data/${f}`))));
  const errors = await newPlayer(page);
  await page.locator('.mini-tile, .mode-tile', { hasText: 'Explore' }).first().click();
  const canvas = page.locator('.explore-map canvas');
  await expect(canvas).toBeVisible();
  for (const r of await pictures) expect(r.status()).toBeLessThan(400);
  const button = page.getByRole('button', { name: 'Mountains, valleys and deserts' });
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  // How many different colours the map has: many on the shaded relief, few on the plain sheet.
  const colours = () =>
    canvas.evaluate((c: HTMLCanvasElement) => {
      const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
      const seen = new Set<number>();
      for (let i = 0; i < d.length; i += 4 * 7) seen.add((d[i] >> 2) * 4096 + (d[i + 1] >> 2) * 64 + (d[i + 2] >> 2));
      return seen.size;
    });
  await page.waitForTimeout(500);
  const shaded = await colours();
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'false');
  await page.waitForTimeout(300);
  expect(await colours()).toBeLessThan(shaded * 0.8);
  await page.reload();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('globe-hopper.bible.save.v1')!).settings.showGround)).toBe(false);
  expect(errors).toEqual([]);
});

test('draws a chosen journey on the Explore map, and takes it off again', async ({ page }) => {
  const errors = await newPlayer(page);
  await page.locator('.mini-tile, .mode-tile', { hasText: 'Explore' }).first().click();
  await expect(page.locator('.explore-map canvas')).toBeVisible();
  await page.getByRole('button', { name: 'Show a journey' }).click();
  const list = page.getByRole('dialog', { name: 'Show a journey' });
  await list.locator('.journey-row', { hasText: "Paul's first journey" }).click();
  await expect(list).toHaveCount(0);
  await expect(page.locator('.explore-pick')).toHaveText(/Paul's first journey/);
  // Followed stop by stop, it is still on the map on the way back.
  await page.getByRole('button', { name: 'Follow' }).click();
  await expect(page.locator('.journey-card h2')).toHaveText("Paul's first journey");
  await page.locator('.screen-journey:not([inert]) .topbar .icon-btn').first().click();
  await expect(page.locator('.explore-pick')).toHaveText(/Paul's first journey/);
  // A journey of the other testament goes when the testament is changed.
  await page.locator('.explore-top .seg-btn', { hasText: 'Old' }).click();
  await expect(page.locator('.explore-pick')).toHaveText(/Show a journey/);
  await page.locator('.explore-pick').click();
  await expect(list.locator('.journey-row', { hasText: 'The Exodus' })).toBeVisible();
  await expect(list.locator('.journey-row', { hasText: "Paul's first journey" })).toHaveCount(0);
  await list.locator('.journey-row', { hasText: 'The Exodus' }).click();
  await page.getByRole('button', { name: 'Take the journey off the map' }).click();
  await expect(page.locator('.explore-pick')).toHaveText(/Show a journey/);
  expect(errors).toEqual([]);
});

test('shows a verse under the choices only when asked, and the whole of it afterwards', async ({ page }) => {
  const errors = await newPlayer(page);
  await page.click('.mode-tile >> nth=2');
  const toggle = page.getByRole('switch', { name: /Show the scripture/ });
  await expect(toggle).not.toBeChecked();
  await page.click('.btn-go');
  await expect(page.locator('.choice').first()).toBeVisible();
  await expect(page.locator('.scripture')).toBeHidden();
  await page.locator('.game-top .icon-btn').first().click();
  const leave = page.locator('.sheet button', { hasText: /Leave|Quit|End/ });
  if (await leave.count()) await leave.first().click();
  await page.click('.mode-tile >> nth=2');
  await page.locator('.setup-toggle', { hasText: 'Show the scripture' }).locator('.toggle-track').click();
  await expect(toggle).toBeChecked();
  await page.locator('.seg-btn', { hasText: '90s' }).click();
  await page.click('.btn-go');
  for (let i = 0; i < 4; i++) {
    const line = page.locator('.screen-game:not([inert]) .scripture');
    await expect(line).toBeVisible();
    const words = await page.locator('.screen-game:not([inert]) .scripture-text').evaluate((el) => [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent!));
    expect(words.join('').trim().length).toBeGreaterThan(15);
    await expect(page.locator('.screen-game:not([inert]) .scripture .scripture-ref')).toHaveText(/\(BSB\)$|^Berean Standard Bible$/);
    const box = (await line.boundingBox())!;
    const choices = (await page.locator('.choices').last().boundingBox())!;
    expect(box.y).toBeGreaterThanOrEqual(choices.y + choices.height - 1);
    expect(box.y + box.height).toBeLessThanOrEqual(page.viewportSize()!.height);
    await page.locator('.choice[data-right]').click();
    await expect(page.locator('.feedback.show')).toContainText('Correct');
    const verse = page.locator('.feedback.show .fb-verse');
    for (const w of words) await expect(verse).toContainText(w.trim());
    await expect(verse.locator('.scripture-ref')).toHaveText(/^(\d )?[A-Z][a-z]+ \d+:\d+ \(BSB\)$/);
    await page.locator('.feedback.show .btn-next').click();
    await expect(page.locator('.feedback.show')).toHaveCount(0);
  }
  expect(errors).toEqual([]);
});

test('a player who had chosen one of the old short times gets the longer one', async ({ page }) => {
  await page.addInitScript(() => {
    if (localStorage.getItem('globe-hopper.bible.save.v1')) return;
    const p = { id: 'r1', name: 'Ruth', avatar: '', color: '#5b7cfa', created: 1, bible: { mode: 'place', level: 'easy', testament: 'both', region: 'all', length: 10, timer: 12 } };
    localStorage.setItem('globe-hopper.bible.save.v1', JSON.stringify({ version: 1, players: [p], activePlayerId: 'r1', scores: [] }));
  });
  await page.goto('/bible.html');
  await page.click('.btn-play');
  await page.locator('.player-card, .player-row', { hasText: 'Ruth' }).first().click();
  await page.click('.mode-tile >> nth=0');
  await expect(page.locator('.seg-btn.on', { hasText: '60s' })).toBeVisible();
});

test('keeps its own save, apart from Globe Hopper', async ({ page }) => {
  await newPlayer(page);
  const keys = await page.evaluate(() => Object.keys(localStorage));
  expect(keys).toContain('globe-hopper.bible.save.v1');
  expect(keys).not.toContain('globe-hopper.save.v1');
});
