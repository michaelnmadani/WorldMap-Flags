import { expect, test, type Page } from '@playwright/test';

// Tap like a finger would (Playwright waits for the button to stop animating and scrolls
// it out from under the sticky "Let's fly!" bar), then let the screen transition finish.
const tap = async (page: Page, selector: string) => {
  await page.locator(selector).first().click();
  await page.waitForTimeout(400);
};

async function newPlayer(page: Page, name: string) {
  await page.goto('/');
  await page.waitForTimeout(300);
  await page.locator('text=Tap to Play!').click({ force: true });
  await page.locator('.name-input').fill(name);
  await tap(page, "text=Let's go!");
  await expect(page.locator('.home-hello')).toContainText(`Hi, ${name}!`);
}

async function playQuestions(page: Page, count: number) {
  for (let i = 0; i < count; i++) {
    await page.waitForSelector('.choice:not([disabled])', { timeout: 20_000 });
    await page.locator('.choice:not([disabled])').nth(i % 2).click({ force: true });
    await expect(page.locator('.feedback.show')).toBeVisible();
    await page.locator('.feedback.show .btn-next').click({ force: true });
  }
}

test.beforeEach(async ({ page }) => {
  page.on('pageerror', (e) => {
    throw e;
  });
});

test('create a player and finish a 10-question map quiz', async ({ page }) => {
  await newPlayer(page, 'Emma');
  await tap(page, 'text=Map Quiz');
  await tap(page, "text=Let's fly!");
  await expect(page.locator('.globe-slot canvas')).toBeVisible();
  await playQuestions(page, 10);
  await expect(page.locator('.screen-results')).toBeVisible();
  await expect(page.locator('.result-chips')).toContainText('of 10 right');

  // The score shows up in the high score table.
  await tap(page, 'text=High scores');
  await expect(page.locator('.score-row')).toHaveCount(1);
  await expect(page.locator('.score-row')).toContainText('Emma');
});

test('flag quiz with a timer, history mode and lifelines', async ({ page }) => {
  await newPlayer(page, 'Leo');
  await tap(page, 'text=Flag Quiz');
  await tap(page, '.seg-btn:has-text("Medium")');
  await tap(page, '.more-btn');
  await tap(page, '.seg-btn:has-text("Both")');
  await tap(page, '.seg-btn:has-text("20s")');
  await tap(page, "text=Let's fly!");
  await page.waitForSelector('.choice:not([disabled])');
  await expect(page.locator('.flag-card img')).toHaveAttribute('src', /flags\//);
  await expect(page.locator('.timer-bar')).toBeVisible();
  await tap(page, '.lifeline:has-text("50:50")');
  await expect(page.locator('.choice.gone')).toHaveCount(2);
  await tap(page, '.lifeline:has-text("Hint")');
  await expect(page.locator('.hint-text')).toBeVisible();
  await page.locator('.choice:not(.gone)').first().click({ force: true });
  await expect(page.locator('.feedback.show')).toBeVisible();
});

test('the timer runs out and counts as a miss', async ({ page }) => {
  await newPlayer(page, 'Zoe');
  await tap(page, 'text=Flag Finder');
  await tap(page, '.more-btn');
  await tap(page, '.seg-btn:has-text("7s")');
  await tap(page, "text=Let's fly!");
  await page.waitForSelector('.choice:not([disabled])');
  await expect(page.locator('.feedback.show')).toBeVisible({ timeout: 12_000 });
  await expect(page.locator('.fb-title')).toContainText("Time's up!");
});

test('explore, passport, stickers and settings open', async ({ page }) => {
  await newPlayer(page, 'Max');
  await tap(page, '.mini-tile:has-text("Explore")');
  const canvas = page.locator('.explore-globe canvas');
  await expect(canvas).toBeVisible();
  const box = (await canvas.boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(page.locator('.explore-card.show')).toBeVisible();
  await tap(page, '.topbar [aria-label="Back"]');
  await tap(page, '.mini-tile:has-text("Passport")');
  await expect(page.locator('.stamp-tile')).toHaveCount(197);
  await tap(page, '.topbar [aria-label="Back"]');
  await tap(page, '.mini-tile:has-text("Stickers")');
  await expect(page.locator('.sticker')).toHaveCount(23);
  await tap(page, '.topbar [aria-label="Back"]');
  await tap(page, '[aria-label="Settings"]');
  await expect(page.locator('.settings')).toContainText('Narrator');
});

test('progress is saved between visits', async ({ page }) => {
  await newPlayer(page, 'Ava');
  await page.reload();
  await page.waitForTimeout(300);
  await page.locator('text=Tap to Play!').click({ force: true });
  await expect(page.locator('.player-card')).toContainText(['Ava']);
});
