import { expect, test, type Page } from '@playwright/test';

// Footprints in the Scriptures: the third edition, on its own page with its own save.

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    (window as { __GH_PEEK__?: boolean }).__GH_PEEK__ = true;
  });
});

async function newPlayer(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/bible.html');
  await expect(page).toHaveTitle('Footprints in the Scriptures');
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

test('keeps its own save, apart from Globe Hopper', async ({ page }) => {
  await newPlayer(page);
  const keys = await page.evaluate(() => Object.keys(localStorage));
  expect(keys).toContain('globe-hopper.bible.save.v1');
  expect(keys).not.toContain('globe-hopper.save.v1');
});
