import { expect, test, type Page } from '@playwright/test';

// Tap like a finger would (Playwright waits for the button to stop animating and scrolls
// it into view), then let the screen transition finish.
const tap = async (page: Page, selector: string) => {
  await page.locator(selector).first().click();
  await page.waitForTimeout(400);
};

// The website is the free version; this lets a test try the iPhone and Android app's screens.
const asApp = (page: Page) => page.addInitScript(() => ((window as unknown as { __GH_APP__: boolean }).__GH_APP__ = true));
// As if the Explorer Pass had been bought (the Challenges open).
// The community is switched off for version 1; these tests switch it back on to keep testing it.
const withCommunity = (page: Page) => page.addInitScript(() => ((window as unknown as { __GH_COMMUNITY__: boolean }).__GH_COMMUNITY__ = true));
const withPass = (page: Page) => page.addInitScript(() => ((window as unknown as { __GH_PASS__: boolean }).__GH_PASS__ = true));

/** Answers the grown-ups question: a multiplication written in words. */
async function passGate(page: Page) {
  const words: Record<string, number> = { three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19 };
  const q = (await page.locator('.gate-q b').textContent())!;
  const [a, , b] = q.split(' ');
  await page.locator('.gate-input').fill(String(words[a] * words[b]));
  await tap(page, '.gate .btn:has-text("OK")');
}

async function newPlayer(page: Page, name: string) {
  await page.goto('/');
  await page.waitForTimeout(300);
  await page.locator('text=Tap to Play!').click({ force: true });
  await page.locator('.name-input').fill(name);
  await tap(page, "text=Let's go!");
  await expect(page.locator('.home-hello')).toContainText(`Hi, ${name}!`);
}

// Answers `count` questions. The first is answered correctly, so the game always scores: a game
// with nothing right is not put on the scoreboard, and guessing all ten wrong does happen now and then.
async function playQuestions(page: Page, count: number) {
  for (let i = 0; i < count; i++) {
    await page.waitForSelector('.choice:not([disabled])', { timeout: 20_000 });
    const pick = i === 0 ? page.locator('.choice[data-right]:not([disabled])') : page.locator('.choice:not([disabled])').nth(i % 2);
    await pick.click({ force: true });
    await expect(page.locator('.feedback.show')).toBeVisible();
    await page.locator('.feedback.show .btn-next').click({ force: true });
  }
}

test.beforeEach(async ({ page }) => {
  // Lets playQuestions find the right answer (see `__GH_PEEK__` in src/ui/screens/game.ts).
  await page.addInitScript(() => ((window as unknown as { __GH_PEEK__: boolean }).__GH_PEEK__ = true));
  page.on('pageerror', (e) => {
    throw e;
  });
});

test('create a player and finish a 10-question map quiz', async ({ page }) => {
  await newPlayer(page, 'Emma');
  await tap(page, 'text=Map Quiz');
  await tap(page, "text=Let's fly!");
  await expect(page.locator('.globe-slot > .globe canvas')).toBeVisible();
  await playQuestions(page, 10);
  await expect(page.locator('.screen-results')).toBeVisible();
  await expect(page.locator('.result-chips')).toContainText('of 10 right');

  // The score shows up in the high score table.
  await tap(page, 'text=High scores');
  await expect(page.locator('.score-row')).toHaveCount(1);
  await expect(page.locator('.score-row')).toContainText('Emma');
});

test('flag quiz with a timer, history mode and lifelines', async ({ page }) => {
  await withPass(page);
  await newPlayer(page, 'Leo');
  await tap(page, 'text=Flag Quiz');
  await tap(page, '.seg-btn:has-text("Medium")');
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
  await expect(page.locator('.sticker')).toHaveCount(34);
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

test('counts down to the next question by itself after an answer', async ({ page }) => {
  await newPlayer(page, 'Kai');
  await tap(page, 'text=Flag Quiz');
  await tap(page, "text=Let's fly!");
  await page.waitForSelector('.choice:not([disabled])');
  await expect(page.locator('.progress-text')).toHaveText('1 / 10');
  await page.locator('.choice:not([disabled])').first().click({ force: true });
  await expect(page.locator('.feedback.show')).toBeVisible();
  // No tap on Next: the countdown appears once Poppy has finished, then the game moves on.
  await expect(page.locator('.btn-next .next-count')).toBeVisible({ timeout: 25_000 });
  await expect(page.locator('.progress-text')).toHaveText('2 / 10', { timeout: 15_000 });
});

test('"Tap Next" in settings turns the countdown off', async ({ page }) => {
  await newPlayer(page, 'Ida');
  await tap(page, '[aria-label="Settings"]');
  await tap(page, '.seg-btn:has-text("Tap Next")');
  await tap(page, '.topbar [aria-label="Back"]');
  await tap(page, 'text=Flag Quiz');
  await tap(page, "text=Let's fly!");
  await page.waitForSelector('.choice:not([disabled])');
  await page.locator('.choice:not([disabled])').first().click({ force: true });
  await expect(page.locator('.feedback.show')).toBeVisible();
  await page.waitForTimeout(12_000);
  await expect(page.locator('.btn-next .next-count')).toHaveCount(0);
  await expect(page.locator('.progress-text')).toHaveText('1 / 10');
});

test('answers by voice: say a colour, then "next"', async ({ page }) => {
  // A stand-in for the browser's speech recogniser, so the test can "speak".
  await page.addInitScript(() => {
    class FakeRecognition {
      onresult: ((ev: unknown) => void) | null = null;
      onend: (() => void) | null = null;
      onerror: ((ev: unknown) => void) | null = null;
      start() {
        (window as unknown as { __rec: FakeRecognition }).__rec = this;
      }
      stop() {
        this.onend?.();
      }
      abort() {
        this.onend?.();
      }
    }
    const w = window as unknown as { webkitSpeechRecognition: unknown; SpeechRecognition: unknown };
    w.webkitSpeechRecognition = FakeRecognition;
    w.SpeechRecognition = FakeRecognition;
  });
  const say = (text: string) =>
    page.evaluate((t) => {
      const rec = (window as unknown as { __rec: { onresult: (ev: unknown) => void } }).__rec;
      rec.onresult({ resultIndex: 0, results: [Object.assign([{ transcript: t }], { isFinal: true })] });
    }, text);

  await newPlayer(page, 'Noa');
  await tap(page, '[aria-label="Settings"]');
  await tap(page, '.seg-btn:has-text("Tap Next")');
  // The microphone is a grown-up's to switch on: the switch stays off until the question is answered.
  const voice = page.locator('.toggle:has-text("Answer with your voice")');
  await voice.locator('.toggle-track').click();
  await expect(page.locator('.gate')).toBeVisible();
  await expect(voice.locator('input')).not.toBeChecked();
  await passGate(page);
  await expect(voice.locator('input')).toBeChecked();
  await tap(page, '.topbar [aria-label="Back"]');
  await tap(page, 'text=Map Quiz');
  await tap(page, "text=Let's fly!");
  await page.waitForSelector('.choice:not([disabled])', { timeout: 20_000 });
  await expect(page.locator('.choice .choice-say')).toHaveText(['Red', 'Yellow', 'Green']);
  await expect(page.locator('.mic')).toBeVisible();
  await page.waitForTimeout(600);
  await say('yellow');
  await expect(page.locator('.feedback.show')).toBeVisible();
  await expect(page.locator('.choice.c1')).toHaveClass(/correct|wrong/);
  // "next" is ignored while Poppy talks, so keep saying it until she has finished.
  await expect(async () => {
    await say('next');
    await expect(page.locator('.progress-text')).toHaveText('2 / 10', { timeout: 500 });
  }).toPass({ timeout: 30_000 });
});

test('the community is switched off: no Community tile, in the app or on the website', async ({ page }) => {
  await asApp(page);
  await newPlayer(page, 'Ava');
  await expect(page.locator('.community-tile')).toHaveCount(0);
  await expect(page.locator('.home-link').filter({ hasText: 'Challenges' })).toBeVisible();
});

// The community database is a real service, so the tests answer for it.
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };

test('the community shows the world board to a player who has not joined', async ({ page }) => {
  await withCommunity(page);
  let asked: Record<string, unknown> | null = null;
  await page.route('**/rest/v1/rpc/gh_leaderboard', (route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
    asked = route.request().postDataJSON();
    return route.fulfill({
      headers: CORS,
      json: [
        { place: 1, explorer_id: 'e1', nickname: 'Brave Otter 42', avatar: '🦊', color: '#ff8800', score: 1500, stars: 3, played_at: new Date().toISOString(), mine: false },
        { place: 2, explorer_id: 'e2', nickname: 'Mighty Penguin 77', avatar: '🐼', color: '#00aaff', score: 1200, stars: 2, played_at: new Date().toISOString(), mine: false },
      ],
    });
  });
  await newPlayer(page, 'Zoe');
  await tap(page, '.community-tile');
  await expect(page.locator('.screen-community')).toBeVisible();
  await expect(page.locator('.screen-community .score-name')).toHaveText(['Brave Otter 42', 'Mighty Penguin 77']);
  expect(asked).toMatchObject({ p_mode: 'map', p_level: 'easy', p_length: '10', p_period: 'week', p_club: null });
  // The website is the free version: the world board only, no signing in and no clubs.
  await expect(page.locator('.community-ask')).toContainText('Globe Hopper app');
  await expect(page.locator('[aria-label="Grown-ups: account and clubs"]')).toHaveCount(0);
  await expect(page.locator('.seg-btn:has-text("My club")')).toHaveCount(0);
  await tap(page, '[aria-label=Back]');
  await expect(page.locator('.home-hello')).toBeVisible();
});

test('the website: one free Beat the Clock round a day; the Explorer Pass is described, not sold', async ({ page }) => {
  await newPlayer(page, 'Wes');
  await expect(page.locator('.advanced-tile')).toContainText('free Beat the Clock round today');
  await tap(page, '.advanced-tile');
  await expect(page.locator('.pass-card')).toContainText('Explorer Pass');
  await expect(page.locator('.clock-tile.locked')).toHaveCount(0);
  await expect(page.locator('.clock-tile').first()).toContainText('Free round today');
  // Pin Drop is in the pass; on the website the pass screen only describes it.
  await tap(page, '.pin-tile');
  await expect(page.locator('.screen-pass')).toBeVisible();
  await expect(page.locator('.pass-web')).toContainText('part of the Globe Hopper app');
  await expect(page.locator('.pass-actions .btn-primary')).toHaveCount(0);
});

test('without the Explorer Pass: the Hard level and Long ago are free; three challenges are locked; the free round is used once a day', async ({ page }) => {
  await asApp(page);
  await page.clock.install();
  await newPlayer(page, 'Ola');
  await tap(page, 'text=Map Quiz');
  // Nothing on an everyday game's own screen is locked.
  await expect(page.locator('.seg-btn.locked')).toHaveCount(0);
  // Hard is free, and so is "Rotate the map".
  await expect(page.locator('.seg-btn:has-text("Hard")')).not.toHaveClass(/locked/);
  await tap(page, '.seg-btn:has-text("Hard")');
  await expect(page.locator('.screen-pass')).toHaveCount(0);
  await expect(page.locator('.seg-btn.on:has-text("Hard")')).toBeVisible();
  await expect(page.locator('.setup-toggle')).toBeVisible();
  // Long ago is free too: it is chosen like any other option.
  await tap(page, '.seg-btn:has-text("Long ago")');
  await expect(page.locator('.screen-pass')).toHaveCount(0);
  await expect(page.locator('.seg-btn.on:has-text("Long ago")')).toBeVisible();
  await tap(page, '[aria-label=Back]');
  // A locked challenge opens the pass, behind the grown-ups question, with Restore.
  await tap(page, '.advanced-tile');
  await tap(page, '.pin-tile.locked');
  await expect(page.locator('.screen-pass')).toBeVisible();
  await expect(page.locator('.pass-actions .btn-primary')).toContainText('Get it for $2.99');
  await expect(page.locator('.pass-actions')).toContainText('Restore purchase');
  await tap(page, '.pass-actions .btn-primary');
  await expect(page.locator('.gate')).toBeVisible();
  await tap(page, '.sheet-backdrop');
  await tap(page, '[aria-label=Back]');
  // Pin Drop, Flag Colours and Neighbours come with the pass.
  await expect(page.locator('.pin-tile.locked')).toHaveCount(3);
  for (const c of ['colours', 'neighbours']) {
    await tap(page, `.${c}-tile`);
    await expect(page.locator('.screen-pass')).toBeVisible();
    await tap(page, '[aria-label=Back]');
  }
  await expect(page.locator('.pass-card')).toContainText('Flag Colours');
  await tap(page, '.pass-card .btn-primary');
  for (const perk of ['Beat the Clock', 'Pin Drop', 'Flag Colours', 'Neighbours']) await expect(page.locator('.screen-pass')).toContainText(perk);
  await expect(page.locator('.screen-pass')).not.toContainText('Hard');
  await expect(page.locator('.pass-perks')).not.toContainText('Long ago');
  await expect(page.locator('.pass-free')).toContainText('long ago');
  await expect(page.locator('.pass-free')).toContainText('every level');
  await tap(page, '[aria-label=Back]');
  // Today's free Beat the Clock round...
  await tap(page, '.clock-tile:has-text("1 min")');
  await page.waitForSelector('.choice:not([disabled])', { timeout: 20_000 });
  await page.clock.fastForward('01:05');
  await expect(page.locator('.screen-results')).toBeVisible({ timeout: 10_000 });
  // ...and then it is free again tomorrow.
  await page.goto('/');
  await page.locator('text=Tap to Play!').click({ force: true });
  await tap(page, '.player-card:has-text("Ola")');
  await tap(page, '.advanced-tile');
  await expect(page.locator('.clock-tile.locked')).toHaveCount(3);
  await expect(page.locator('.clock-tile').first()).toContainText('Free again tomorrow');
  await tap(page, '.clock-tile:has-text("1 min")');
  await expect(page.locator('.screen-pass')).toBeVisible();
});

test('in the app, the community is behind a grown-ups question', async ({ page }) => {
  await withCommunity(page);
  await asApp(page);
  await page.route('**/rest/v1/rpc/gh_leaderboard', (route) =>
    route.request().method() === 'OPTIONS' ? route.fulfill({ status: 204, headers: CORS }) : route.fulfill({ headers: CORS, json: [] }),
  );
  await newPlayer(page, 'Ivy');
  await tap(page, '.community-tile');
  await expect(page.locator('.community-ask')).toContainText('Ask a grown-up');
  await tap(page, '[aria-label="Grown-ups: account and clubs"]');
  const words: Record<string, number> = { three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19 };
  // A wrong answer asks another question; the right one opens the grown-ups' page.
  await page.locator('.gate-input').fill('1');
  await tap(page, '.gate .btn:has-text("OK")');
  await expect(page.locator('.gate-note')).toContainText('Try this one');
  const q = (await page.locator('.gate-q b').textContent())!;
  const [a, , b] = q.split(' ');
  await page.locator('.gate-input').fill(String(words[a] * words[b]));
  await tap(page, '.gate .btn:has-text("OK")');
  await expect(page.locator('.community-grownups input[type=email]')).toBeVisible();
  await expect(page.locator('.community-grownups')).toContainText('Email me a code');
});


test('in the app, a grown-up signs in once and the whole family comes back, unlocked', async ({ page }) => {
  await withCommunity(page);
  await asApp(page);
  const json = (body: unknown) => ({ headers: { ...CORS, 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const pre = (route: import('@playwright/test').Route) => route.request().method() === 'OPTIONS';
  const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const user = { id: '00000000-0000-4000-8000-000000000001', email: 'parent@example.com', aud: 'authenticated', role: 'authenticated', app_metadata: {}, user_metadata: {}, created_at: new Date().toISOString() };
  const token = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: user.id, exp, role: 'authenticated', aud: 'authenticated', email: user.email })}.sig`;
  const kid = (id: string, name: string, avatar: string) => ({
    id: `cloud-${id}`, local_id: id, nickname: 'Brave Turtle 98', updated_at: new Date().toISOString(),
    save: { id, name, avatar, color: '#5b7cfa', created: 1, prefs: {}, stats: {}, stickers: {} },
  });
  await page.route('**/auth/v1/otp**', (route) => (pre(route) ? route.fulfill({ status: 204, headers: CORS }) : route.fulfill(json({}))));
  await page.route('**/auth/v1/verify**', (route) =>
    pre(route) ? route.fulfill({ status: 204, headers: CORS }) : route.fulfill(json({ access_token: token, token_type: 'bearer', expires_in: 3600, expires_at: exp, refresh_token: 'r', user })),
  );
  await page.route('**/rest/v1/gh_unlocks**', (route) => {
    if (pre(route)) return route.fulfill({ status: 204, headers: CORS });
    const one = (route.request().headers()['accept'] ?? '').includes('vnd.pgrst.object');
    return route.fulfill(json(one ? { reason: 'family' } : [{ reason: 'family' }]));
  });
  await page.route('**/rest/v1/gh_explorers**', (route) =>
    pre(route) ? route.fulfill({ status: 204, headers: CORS }) : route.fulfill(json([kid('mike0001', 'Mike', '🦁'), kid('rosie001', 'Rosie', '🦄'), kid('jasper01', 'Jasper', '🦖')])),
  );
  await page.route('**/rest/v1/rpc/gh_leaderboard', (route) => (pre(route) ? route.fulfill({ status: 204, headers: CORS }) : route.fulfill(json([]))));

  await newPlayer(page, 'Dad');
  await tap(page, '.community-tile');
  await tap(page, '[aria-label="Grown-ups: account and clubs"]');
  const words: Record<string, number> = { three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19 };
  const [a, , b] = (await page.locator('.gate-q b').textContent())!.split(' ');
  await page.locator('.gate-input').fill(String(words[a] * words[b]));
  await tap(page, '.gate .btn:has-text("OK")');
  await page.locator('.community-grownups input[type=email]').fill('parent@example.com');
  await tap(page, 'text=Email me a code');
  await page.locator('.community-grownups input[inputmode=numeric]').fill('123456');
  await tap(page, '.community-grownups .btn:has-text("Sign in")');
  await expect(page.locator('.toast')).toContainText('Mike, Rosie, Jasper are back!');
  await expect(page.locator('.family-row')).toHaveCount(4);
  await expect(page.locator('.family-list')).toContainText('Rosie');
  await expect(page.locator('.unlock-note')).toContainText('Explorer Pass is unlocked');
});

test('the community says so kindly when it cannot be reached', async ({ page }) => {
  await withCommunity(page);
  await page.route('**/rest/v1/rpc/gh_leaderboard', (route) => route.abort('internetdisconnected'));
  await newPlayer(page, 'Zoe');
  await tap(page, '.community-tile');
  await expect(page.locator('.screen-community .empty')).toContainText('No internet connection');
  await tap(page, '[aria-label=Back]');
  await expect(page.locator('.home-hello')).toBeVisible();
});

test('a double-tap does not press what appears on the next screen', async ({ page }) => {
  await newPlayer(page, 'Ada');
  const tile = page.locator('.mode-title', { hasText: 'Map Quiz' });
  const box = (await tile.boundingBox())!;
  await page.touchscreen.tap(box.x + 20, box.y + 10);
  await page.touchscreen.tap(box.x + 20, box.y + 10);
  await page.waitForTimeout(600);
  await expect(page.locator('.screen-setup')).toBeVisible();
  await expect(page.locator('.sheet-backdrop')).toHaveCount(0);
});

test('every setting shows at once, with "Let\'s fly!" after "How hard?"', async ({ page }) => {
  await newPlayer(page, 'Ada');
  await expect(page.locator('.advanced-tile')).toContainText('Challenges');
  await tap(page, 'text=Map Quiz');
  await expect(page.locator('.more-btn')).toHaveCount(0);
  const top = async (sel: string) => (await page.locator(sel).first().boundingBox())!.y;
  const hard = await top('.setup-section:has-text("How hard?")');
  const go = await top('.setup-go');
  const from = await top('.setup-section:has-text("Countries from")');
  expect(hard).toBeLessThan(go);
  expect(go).toBeLessThan(from);
  for (const name of ['Where?', 'How long?', 'Timer']) await expect(page.locator(`.setup-section:has-text("${name}")`)).toHaveCount(1);
});

test('Beat the Clock: as many as you can in a minute, then the score goes on its own board', async ({ page }) => {
  await asApp(page);
  await page.clock.install();
  await newPlayer(page, 'Bea');
  await tap(page, '.advanced-tile');
  await expect(page.locator('.topbar-title')).toContainText('Challenges');
  await expect(page.locator('.continent-tile')).toHaveCount(0);
  await expect(page.locator('.clock-tile')).toHaveCount(3);
  await tap(page, '.clock-card .seg-btn:has-text("Flags")');
  await tap(page, '.clock-tile:has-text("1 min")');

  // 3, 2, 1, Go! Then the minute starts.
  await page.waitForSelector('.choice:not([disabled])', { timeout: 20_000 });
  await expect(page.locator('.timer-num.clock')).toHaveText(/^(1:00|0:5\d)$/);
  await expect(page.locator('.lifeline')).toHaveCount(2);
  await expect(page.locator('.lifelines')).toBeHidden();
  // No fun facts between questions: the next one comes straight away.
  for (let i = 0; i < 4; i++) {
    const before = await page.locator('.flag-card img').getAttribute('src');
    // Answer right: the flag's file is named after the country's code.
    const code = before!.match(/flags\/([a-z0-9-]+)\.svg/)![1].toUpperCase();
    await page.locator(`.choice[data-code="${code}"]`).click({ force: true });
    await expect(page.locator('.feedback.show')).toHaveCount(0);
    await expect(page.locator('.flag-card img')).not.toHaveAttribute('src', before!);
    await page.waitForSelector('.choice:not([disabled])', { timeout: 5_000 });
  }
  await page.clock.fastForward('01:00');
  await expect(page.locator('.clock-banner')).toContainText("Time's up!");
  await expect(page.locator('.screen-results')).toBeVisible({ timeout: 10_000 });
  await expect(page.locator('.result-chips')).toContainText('1 min');
  await expect(page.locator('.result-chips')).toContainText(/\d+ right/);

  await tap(page, 'text=High scores');
  await expect(page.locator('.seg-btn.on:has-text("1 min")')).toBeVisible();
  await expect(page.locator('.score-row')).toHaveCount(1);
  // Not on the everyday Flag Quiz board.
  await tap(page, '.seg-btn:has-text("10")');
  await expect(page.locator('.score-row')).toHaveCount(0);
});

test('hard level: "Rotate the map" turns each map, then shows the answer the right way up', async ({ page }) => {
  await withPass(page);
  await newPlayer(page, 'Kai');
  await tap(page, 'text=Map Quiz');
  // Only offered at the Hard level.
  await expect(page.locator('.setup-toggle')).toBeHidden();
  await tap(page, '.seg-btn:has-text("Hard")');
  await expect(page.locator('.setup-toggle')).toBeVisible();
  await page.locator('.setup-toggle .toggle').click();
  await tap(page, "text=Let's fly!");
  await page.waitForSelector('.choice:not([disabled])', { timeout: 20_000 });
  const roll = Number(await page.locator('.globe-slot').getAttribute('data-roll'));
  expect(roll).toBeGreaterThanOrEqual(60);
  expect(roll).toBeLessThanOrEqual(300);
  await page.locator('.choice:not([disabled])').first().click({ force: true });
  await expect(page.locator('.feedback.show')).toBeVisible();
  await expect(page.locator('.globe-slot')).toHaveAttribute('data-roll', '0');

  // The choice is remembered, but it does nothing below Hard and is not offered for flag games.
  await tap(page, '.quit-btn');
  await tap(page, '.btn-danger');
  await tap(page, 'text=Flag Quiz');
  await expect(page.locator('.seg-btn.on:has-text("Hard")')).toBeVisible();
  await expect(page.locator('.setup-toggle')).toBeHidden();
});

test('advanced modes: Pin Drop says how far the mystery country is from a pin', async ({ page }) => {
  await asApp(page);
  await withPass(page);
  await newPlayer(page, 'Pip');
  await tap(page, '.advanced-tile');
  await tap(page, '.pin-tile');
  await expect(page.locator('.topbar-title')).toContainText('Pin Drop');
  // The usual number of countries for each level.
  await expect(page.locator('.setup-note')).toContainText('45 countries');
  await tap(page, '.seg-btn:has-text("Hard")');
  await expect(page.locator('.setup-note')).toContainText('197 countries');
  await expect(page.locator('.setup-toggle')).toBeHidden();
  await tap(page, '.seg-btn:has-text("Easy")');
  await tap(page, "text=Let's fly!");
  await page.waitForSelector('.choice:not([disabled])', { timeout: 20_000 });
  await expect(page.locator('.globe-slot > .globe canvas')).toBeVisible();
  await expect(page.locator('.choice')).toHaveCount(3);
  const shown = (await page.locator('.pin-km').textContent()) ?? '';
  expect(shown).toMatch(/^[\d,]+ km$/);
  const km = Number(shown.replace(/[^\d]/g, ''));
  expect(km).toBeGreaterThanOrEqual(1000);
  expect(km).toBeLessThanOrEqual(5000);
  await expect(page.locator('.pin-miles')).toContainText('miles');
  await expect(page.locator('.prompt-text')).toContainText(`Which country is ${shown} from the pin?`);
  await playQuestions(page, 10);
  await expect(page.locator('.screen-results')).toBeVisible();

  // Pin Drop scores go on their own board, not the Map Quiz one.
  await tap(page, 'text=High scores');
  await expect(page.locator('.seg-btn.on:has-text("Pin")')).toBeVisible();
  const rows = await page.locator('.score-row').count();
  await tap(page, '.seg-btn:has-text("Maps")');
  await expect(page.locator('.score-row')).toHaveCount(0);
  expect(rows).toBeLessThanOrEqual(1);
});

test('a free player plays a whole game on the Hard level, with the map turned', async ({ page }) => {
  await asApp(page);
  await newPlayer(page, 'Hal');
  await tap(page, 'text=Map Quiz');
  await tap(page, '.seg-btn:has-text("Hard")');
  await page.locator('.setup-toggle .toggle').click();
  await tap(page, "text=Let's fly!");
  await page.waitForSelector('.choice:not([disabled])', { timeout: 20_000 });
  await expect(page.locator('.screen-pass')).toHaveCount(0);
  await expect(page.locator('.choice')).toHaveCount(4);
  expect(Number(await page.locator('.globe-slot').getAttribute('data-roll'))).toBeGreaterThanOrEqual(60);
  await playQuestions(page, 10);
  await expect(page.locator('.screen-results')).toBeVisible();
  // The choice is still there on the next visit.
  await page.goto('/');
  await page.locator('text=Tap to Play!').click({ force: true });
  await tap(page, '.player-card:has-text("Hal")');
  await tap(page, 'text=Map Quiz');
  await expect(page.locator('.seg-btn.on:has-text("Hard")')).toBeVisible();
});

test('Flag Colours: a pie chart of a flag\'s colours, then the flag itself', async ({ page }) => {
  await asApp(page);
  await withPass(page);
  await newPlayer(page, 'Col');
  await tap(page, '.advanced-tile');
  await expect(page.locator('.pin-tile.locked')).toHaveCount(0);
  await tap(page, '.colours-tile');
  await expect(page.locator('.topbar-title')).toContainText('Flag Colours');
  // Today's flags only: there is nothing to choose about "long ago", and no map to turn.
  await expect(page.locator('.setup-section:has-text("Countries from")')).toHaveCount(0);
  await expect(page.locator('.setup-note')).toContainText("flags of today's countries");
  await tap(page, '.seg-btn:has-text("Hard")');
  await expect(page.locator('.setup-note')).toContainText('197 flags');
  await expect(page.locator('.setup-toggle')).toBeHidden();
  await tap(page, '.seg-btn:has-text("Easy")');
  await tap(page, "text=Let's fly!");
  await page.waitForSelector('.choice:not([disabled])', { timeout: 20_000 });

  await expect(page.locator('.prompt-text')).toContainText('Whose flag has these colours?');
  await expect(page.locator('.choice')).toHaveCount(3);
  await expect(page.locator('.colours-stage .colour-pie')).toBeVisible();
  await expect(page.locator('.flag-card')).toBeHidden();
  // The legend names each colour with its share, and the shares add up to the whole flag.
  const rows = await page.locator('.colour-row').count();
  expect(rows).toBeGreaterThanOrEqual(1);
  expect(rows).toBeLessThanOrEqual(6);
  const shares = await page.locator('.colour-pct').allTextContents();
  expect(shares.every((t) => /^\d+%$/.test(t))).toBe(true);
  expect(shares.reduce((n, t) => n + parseInt(t, 10), 0)).toBe(100);
  await expect(page.locator('.colour-name').first()).toHaveText(/^[A-Z][a-z]+( [a-z]+)?$/);
  await expect(page.locator('.colour-chart')).toHaveAttribute('aria-label', /\d+ percent/);

  // Answering shows the real flag.
  await page.locator('.choice:not([disabled])').first().click({ force: true });
  await expect(page.locator('.feedback.show')).toBeVisible();
  await expect(page.locator('.colours-stage')).toBeHidden();
  await expect(page.locator('.flag-card img')).toBeVisible();
  await expect(page.locator('.flag-card img')).toHaveAttribute('src', /flags\/[a-z]{2}\.svg/);
  await page.locator('.feedback.show .btn-next').click({ force: true });
  await playQuestions(page, 9);
  await expect(page.locator('.screen-results')).toBeVisible();

  // Its scores go on a board of their own.
  await tap(page, 'text=High scores');
  await expect(page.locator('.seg-btn.on:has-text("Colours")')).toBeVisible();
  await expect(page.locator('.score-row')).toHaveCount(1);
  await tap(page, '.seg-btn:has-text("Flags")');
  await expect(page.locator('.score-row')).toHaveCount(0);
  await tap(page, '.seg-btn:has-text("Neighbours")');
  await expect(page.locator('.score-row')).toHaveCount(0);
});

test('Neighbours: a country lights up, and one answer shares a border with it', async ({ page }) => {
  await asApp(page);
  await withPass(page);
  await newPlayer(page, 'Ned');
  await tap(page, '.advanced-tile');
  await tap(page, '.neighbours-tile');
  await expect(page.locator('.topbar-title')).toContainText('Neighbours');
  await expect(page.locator('.setup-section:has-text("Countries from")')).toHaveCount(0);
  await expect(page.locator('.setup-note')).toContainText('countries with a neighbour');
  await expect(page.locator('.setup-note')).toContainText('share a border on land');
  // Oceania is nearly all islands, so it is not offered.
  await expect(page.locator('.seg-btn:has-text("Oceania")')).toHaveCount(0);
  await tap(page, '.seg-btn:has-text("Hard")');
  await expect(page.locator('.setup-note')).toContainText('157 countries');
  await expect(page.locator('.setup-toggle')).toBeHidden();
  await tap(page, "text=Let's fly!");
  await page.waitForSelector('.choice:not([disabled])', { timeout: 20_000 });

  await expect(page.locator('.globe-slot > .globe canvas')).toBeVisible();
  await expect(page.locator('.choice')).toHaveCount(4);
  const prompt = (await page.locator('.prompt-text').textContent()) ?? '';
  expect(prompt).toMatch(/^Which country is a neighbour of .+\?$/);
  const about = prompt.replace(/^Which country is a neighbour of (the )?/, '').replace(/\?$/, '');
  await page.locator('.choice:not([disabled])').first().click({ force: true });
  await expect(page.locator('.feedback.show')).toBeVisible();
  // The answer card lists every neighbour of the country that was shown, the answer among them.
  const list = (await page.locator('.fb-neighbours').textContent()) ?? '';
  expect(list).toMatch(/has (one neighbour|\d+ neighbours): .+\.$/);
  expect(list.toLowerCase()).toContain(about.toLowerCase());
  const answer = (await page.locator('.choice.correct .choice-name').textContent()) ?? '';
  expect(list).toContain(answer.replace(/^the /i, ''));
  await page.locator('.feedback.show .btn-next').click({ force: true });
  await playQuestions(page, 9);
  await expect(page.locator('.screen-results')).toBeVisible();
  // Anything missed is listed with the country it was a neighbour of.
  if (await page.locator('.review-item').count()) await expect(page.locator('.review-item').first()).toContainText('A neighbour of');

  await tap(page, 'text=High scores');
  await expect(page.locator('.seg-btn.on:has-text("Neighbours")')).toBeVisible();
  await expect(page.locator('.score-row')).toHaveCount(1);
  await tap(page, '.seg-btn:has-text("Maps")');
  await expect(page.locator('.score-row')).toHaveCount(0);
});

test('the website describes the new challenges but does not open them', async ({ page }) => {
  await newPlayer(page, 'Web');
  await tap(page, '.advanced-tile');
  for (const c of ['colours', 'neighbours']) {
    await expect(page.locator(`.${c}-tile.locked`)).toHaveCount(1);
    await tap(page, `.${c}-tile`);
    await expect(page.locator('.pass-web')).toContainText('part of the Globe Hopper app');
    await tap(page, '[aria-label=Back]');
  }
  // On the website too, the Hard level is free.
  await tap(page, '[aria-label=Back]');
  await tap(page, 'text=Flag Quiz');
  await tap(page, '.seg-btn:has-text("Hard")');
  await expect(page.locator('.seg-btn.on:has-text("Hard")')).toBeVisible();
});

// ---- The grown-up edition (atlas.html): the same game set in space, with plainer words ----

test('the grown-up edition: plain words, no balloon guide, the same game', async ({ page }) => {
  await page.goto('/atlas.html');
  await expect(page.locator('html')).toHaveClass(/edition-grownup/);
  await expect(page).toHaveTitle('Globe Hopper Atlas');
  await expect(page.locator('.logo-word')).toHaveText('Atlas');
  // No Poppy and no sky anywhere on the title screen.
  await expect(page.locator('.poppy')).toBeHidden();
  await expect(page.locator('.sky')).toBeHidden();
  await tap(page, '.btn-play');
  await expect(page.locator('.sheet')).toContainText('New player');
  // A player's picture is the first letter of the name, not an animal.
  await expect(page.locator('.avatar-grid')).toBeHidden();
  await page.locator('.name-input').fill('Morgan');
  await expect(page.locator('.player-preview .avatar-initial')).toHaveText('M');
  await tap(page, 'text=Continue');
  await expect(page.locator('.home-hello')).toContainText('Welcome, Morgan');
  await expect(page.locator('.home-hello')).toContainText('Choose a quiz');
  await expect(page.locator('.mini-grid')).toContainText('Progress');
  await expect(page.locator('.mini-grid')).toContainText('Awards');
  // No emoji and none of the kids' drawings: Atlas has its own pictures on the tiles, and line icons elsewhere.
  await expect(page.locator('.mode-tile .mode-art img[src*="art/atlas/"]')).toHaveCount(4);
  await expect(page.locator('.mode-tile .no-picture')).toHaveCount(0);
  await expect(page.locator('.mini-tile .art-line')).toHaveCount(4);
  await expect(page.locator('.screen-home .art:not(.art-line)')).toHaveCount(0);

  await tap(page, 'text=Map Quiz');
  await expect(page.locator('.screen-setup')).toContainText('Difficulty');
  await tap(page, '.screen-setup .btn-primary:has-text("Start")');
  await page.waitForSelector('.choice:not([disabled])', { timeout: 20_000 });
  await expect(page.locator('.game-prompt')).toContainText('Which country is highlighted?');
  await page.locator('.choice:not([disabled])').first().click({ force: true });
  await expect(page.locator('.feedback.show .fb-title')).toHaveText(/^(Correct|Incorrect)$/);
  // No fact after the answer unless it is asked for.
  await expect(page.locator('.feedback.show .fb-fact')).toHaveCount(0);
  await page.locator('.feedback.show .btn-next').click({ force: true });
  await playQuestions(page, 9);
  await expect(page.locator('.screen-results')).toBeVisible();
  await expect(page.locator('.result-chips')).toContainText('of 10 right');
  // No confetti or balloons in this edition.
  await expect(page.locator('.balloons')).toHaveCount(0);
  await tap(page, 'text=High scores');
  await expect(page.locator('.score-row')).toHaveCount(1);
  await expect(page.locator('.score-row')).toContainText('Morgan');
});

test('the grown-up edition plays in space: stars, and the Earth turning slowly behind the screens', async ({ page }) => {
  const lon = async () => Number(await page.locator('.space-earth').getAttribute('data-lon'));
  await page.goto('/atlas.html');
  // Stars are painted, and the Earth is there, drawn by the graphics chip and bigger than the phone is wide.
  await expect(page.locator('.space.earth-ready')).toHaveCount(1);
  await expect(page.locator('.space-earth')).toHaveAttribute('data-earth', 'webgl');
  const sky = await page.evaluate(() => {
    const stars = document.querySelector<HTMLCanvasElement>('.space-stars')!;
    const data = stars.getContext('2d')!.getImageData(0, 0, stars.width, stars.height).data;
    let lit = 0;
    for (let i = 3; i < data.length; i += 4) if (data[i] > 60) lit++;
    const earth = document.querySelector('.space-earth')!.getBoundingClientRect();
    return { lit, earthWidth: earth.width, screenWidth: window.innerWidth, screenHeight: window.innerHeight };
  });
  expect(sky.lit).toBeGreaterThan(200);
  expect(sky.earthWidth).toBeGreaterThan(sky.screenWidth);
  expect(sky.earthWidth).toBeGreaterThan(sky.screenHeight * 0.6);
  // The Earth really is drawn: the middle of its canvas is sea or land, bluer or greener than it is red.
  // (A WebGL canvas can only be read in the frame it was drawn in, so look on a few frames running.)
  const middle = await page.evaluate(
    () =>
      new Promise<number[]>((resolve) => {
        let tries = 0;
        const look = () => {
          const c = document.querySelector<HTMLCanvasElement>('.space-earth canvas')!;
          const copy = document.createElement('canvas');
          copy.width = copy.height = 8;
          const ctx = copy.getContext('2d')!;
          ctx.drawImage(c, c.width / 2 - 4, c.height / 2 - 4, 8, 8, 0, 0, 8, 8);
          const px = [...ctx.getImageData(4, 4, 1, 1).data];
          if (px[3] > 0 || ++tries > 40) resolve(px);
          else requestAnimationFrame(look);
        };
        requestAnimationFrame(look);
      }),
  );
  expect(middle[3]).toBe(255);
  expect(Math.max(middle[1], middle[2])).toBeGreaterThan(middle[0]);
  // It turns, slowly: towards the east, a few degrees in a second and a half, not a spin.
  const first = await lon();
  await page.waitForTimeout(1600);
  const second = await lon();
  expect(second).toBeLessThan(first);
  expect(first - second).toBeLessThan(12);

  // The background is deep blue, and the words on it are light.
  const colours = await page.evaluate(() => ({
    sky: getComputedStyle(document.documentElement).getPropertyValue('--space-1').trim(),
    title: getComputedStyle(document.querySelector('.logo-word')!).color,
  }));
  expect(colours.sky).toBe('#06113c');
  expect(colours.title).toBe('rgb(255, 255, 255)');

  // It keeps turning behind the menus...
  await tap(page, '.btn-play');
  await page.locator('.name-input').fill('Morgan');
  await tap(page, 'text=Continue');
  await expect(page.locator('.home-hello')).toContainText('Welcome, Morgan');
  const home = await lon();
  await page.waitForTimeout(1200);
  expect(await lon()).toBeLessThan(home);
  await expect(page.locator('.space')).not.toHaveClass(/earth-away/);

  // ...and steps aside, and stops, while a game shows its own globe.
  await tap(page, 'text=Map Quiz');
  await tap(page, '.screen-setup .btn-primary:has-text("Start")');
  await page.waitForSelector('.choice:not([disabled])', { timeout: 20_000 });
  await expect(page.locator('.space')).toHaveClass(/earth-away/);
  await page.waitForTimeout(700);
  const paused = await lon();
  await page.waitForTimeout(1200);
  expect(await lon()).toBe(paused);

  // With "Reduce motion" on, the Earth stands still.
  await page.evaluate(() => {
    const save = JSON.parse(localStorage.getItem('globe-hopper.save.v1')!);
    save.settingsGrownup = { ...save.settingsGrownup, reduceMotion: true };
    localStorage.setItem('globe-hopper.save.v1', JSON.stringify(save));
  });
  await page.goto('/atlas.html');
  await expect(page.locator('.space.earth-ready')).toHaveCount(1);
  const still = await lon();
  await page.waitForTimeout(1200);
  expect(await lon()).toBe(still);
});

test('the grown-up edition shows facts only when asked: off to begin with, a switch to turn them on', async ({ page }) => {
  const answerOne = async () => {
    await page.waitForSelector('.choice:not([disabled])', { timeout: 20_000 });
    await page.locator('.choice[data-right]:not([disabled])').click({ force: true });
    await expect(page.locator('.feedback.show')).toBeVisible();
  };
  const factSwitch = page.locator('.setup-facts .toggle-input');

  // A player from the kids' edition, where every answer comes with a fact.
  await newPlayer(page, 'Iris');
  await tap(page, 'text=Map Quiz');
  await expect(page.locator('.setup-facts')).toHaveCount(0);
  await tap(page, '.btn-go');
  await answerOne();
  await expect(page.locator('.feedback.show .fb-fact')).toBeVisible();

  // The same player in the grown-up edition: no fact, and the switch on the quiz's own screen is off.
  await page.goto('/atlas.html');
  await page.waitForTimeout(300);
  await tap(page, '.btn-play');
  await tap(page, '.player-card:not(.add)');
  await tap(page, 'text=Map Quiz');
  await expect(page.locator('.setup-facts')).toContainText('Show a fact after each answer');
  await expect(factSwitch).not.toBeChecked();
  await tap(page, '.btn-go');
  await answerOne();
  await expect(page.locator('.feedback.show .fb-fact')).toHaveCount(0);

  // Switched on, the fact is there, without the kids' exclamation marks.
  await page.goto('/atlas.html');
  await page.waitForTimeout(300);
  await tap(page, '.btn-play');
  await tap(page, '.player-card:not(.add)');
  await tap(page, 'text=Map Quiz');
  await tap(page, '.setup-facts .toggle');
  await expect(factSwitch).toBeChecked();
  await tap(page, '.btn-go');
  await answerOne();
  await expect(page.locator('.feedback.show .fb-fact')).toBeVisible();
  await expect(page.locator('.feedback.show .fb-fact')).not.toContainText('!');

  // It is the same switch as the one in Settings, and it is this edition's own: the kids' facts stay on.
  let save = await page.evaluate(() => JSON.parse(localStorage.getItem('globe-hopper.save.v1')!));
  expect(save.settingsGrownup.showFacts).toBe(true);
  expect(save.settings.showFacts).toBe(true);
  await page.goto('/atlas.html');
  await page.waitForTimeout(300);
  await tap(page, '.btn-play');
  await tap(page, '.player-card:not(.add)');
  await tap(page, '[aria-label="Settings"]');
  const inSettings = page.locator('.screen-settings .toggle:has-text("Show a fact after each answer")');
  await expect(inSettings.locator('.toggle-input')).toBeChecked();
  await inSettings.click();
  save = await page.evaluate(() => JSON.parse(localStorage.getItem('globe-hopper.save.v1')!));
  expect(save.settingsGrownup.showFacts).toBe(false);
  expect(save.settings.showFacts).toBe(true);

  // A save from before facts were off by default (it only ever held the old default) starts with them off too.
  await page.evaluate(() => {
    const old = JSON.parse(localStorage.getItem('globe-hopper.save.v1')!);
    old.settingsGrownup = { ...old.settingsGrownup, showFacts: true, v: 2 };
    localStorage.setItem('globe-hopper.save.v1', JSON.stringify(old));
  });
  await page.goto('/atlas.html');
  await page.waitForTimeout(300);
  await tap(page, '.btn-play');
  await tap(page, '.player-card:not(.add)');
  await tap(page, 'text=Map Quiz');
  await expect(factSwitch).not.toBeChecked();
});

test('the grown-up edition answers with a sound effect, not a voice', async ({ page }) => {
  // Note every tone the game plays and every voice clip it fetches.
  await page.addInitScript(() => {
    const w = window as unknown as { __tones: number };
    w.__tones = 0;
    const make = AudioContext.prototype.createOscillator;
    AudioContext.prototype.createOscillator = function () {
      w.__tones++;
      return make.call(this);
    };
  });
  const clips: string[] = [];
  const folders = new Set<string>();
  page.on('request', (r) => {
    const m = /\/(voice(?:-atlas)?)\/([^/]+)\.mp3/.exec(r.url());
    if (!m) return;
    folders.add(m[1]);
    clips.push(m[2]);
  });
  const tones = () => page.evaluate(() => (window as unknown as { __tones: number }).__tones);

  await newPlayer(page, 'Quinn');
  // The kids' edition speaks with Poppy's voice.
  await expect.poll(() => [...folders]).toEqual(['voice']);
  // Even with the narrator and the facts switched on, the answer itself is not spoken.
  await page.evaluate(() => {
    const save = JSON.parse(localStorage.getItem('globe-hopper.save.v1')!);
    save.settingsGrownup = { ...save.settings, music: false, narrator: 'poppy', showFacts: true, readFacts: true };
    localStorage.setItem('globe-hopper.save.v1', JSON.stringify(save));
  });
  await page.goto('/atlas.html');
  await page.waitForTimeout(300);
  clips.length = 0;
  folders.clear();
  await tap(page, '.btn-play');
  await tap(page, '.player-card:not(.add)');
  await tap(page, 'text=Map Quiz');
  await tap(page, '.btn-go');

  // A right answer: a chime.
  await page.waitForSelector('.choice[data-right]:not([disabled])', { timeout: 20_000 });
  await page.waitForTimeout(600);
  let before = await tones();
  await page.locator('.choice[data-right]:not([disabled])').click({ force: true });
  await expect(page.locator('.feedback.show .fb-title')).toHaveText('Correct');
  expect((await tones()) - before).toBeGreaterThanOrEqual(2);
  await page.locator('.feedback.show .btn-next').click({ force: true });

  // A wrong answer: a different, lower sound.
  await page.waitForSelector('.choice[data-right]:not([disabled])', { timeout: 20_000 });
  await page.waitForTimeout(600);
  before = await tones();
  await page.locator('.choice:not([data-right]):not([disabled])').first().click({ force: true });
  await expect(page.locator('.feedback.show .fb-title')).toHaveText('Incorrect');
  expect((await tones()) - before).toBeGreaterThanOrEqual(2);
  await page.waitForTimeout(1500);

  // The only voice clips asked for were facts: no praise, no "The answer is…", no guide's chatter.
  expect(clips.length).toBeGreaterThan(0);
  expect(clips.filter((c) => !c.startsWith('f_'))).toEqual([]);
  // ...and they came from this edition's own, deeper voice.
  expect([...folders]).toEqual(['voice-atlas']);
});

test('the kids\' edition keeps its sky: no stars or backdrop Earth', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.sky').first()).toBeVisible();
  await expect(page.locator('.space')).toHaveCount(0);
  await expect(page.locator('html')).not.toHaveClass(/edition-grownup/);
});

test('both editions share the players and the scoreboards, but keep their own settings', async ({ page }) => {
  // Play a game in the kids' edition...
  await newPlayer(page, 'Emma');
  await tap(page, 'text=Map Quiz');
  await tap(page, "text=Let's fly!");
  await playQuestions(page, 10);
  await expect(page.locator('.screen-results')).toBeVisible();
  const kidsScore = await page.evaluate(() => JSON.parse(localStorage.getItem('globe-hopper.save.v1')!).scores[0].score as number);

  // ...then open the grown-up edition: Emma is there, and so is her score.
  await page.goto('/atlas.html');
  await page.waitForTimeout(300);
  await tap(page, '.btn-play');
  await expect(page.locator('.player-card:not(.add)')).toHaveCount(1);
  await expect(page.locator('.player-card:not(.add)')).toContainText('Emma');
  await tap(page, '.player-card:not(.add)');
  await expect(page.locator('.home-hello')).toContainText('Welcome, Emma');
  await tap(page, '.mini-tile:has-text("Scores")');
  await expect(page.locator('.score-row')).toHaveCount(1);
  await expect(page.locator('.score-row')).toContainText('Emma');
  await expect(page.locator('.score-row')).toContainText(kidsScore.toLocaleString('en-US'));

  // A second game, in the grown-up edition, lands on the same board.
  await page.locator('.topbar .icon-btn').first().click();
  await page.waitForTimeout(400);
  await tap(page, 'text=Map Quiz');
  await tap(page, '.screen-setup .btn-primary:has-text("Start")');
  await playQuestions(page, 10);
  await expect(page.locator('.screen-results')).toBeVisible();

  // Back in the kids' edition both games are on the board.
  await page.goto('/');
  await page.waitForTimeout(300);
  await page.locator('text=Tap to Play!').click({ force: true });
  await tap(page, '.player-card:not(.add)');
  await expect(page.locator('.home-hello')).toContainText('Hi, Emma!');
  await tap(page, '.mini-tile:has-text("Scores")');
  await expect(page.locator('.score-row')).toHaveCount(2);

  // Sound and narration are each edition's own: the kids' music stays on, the grown-up edition starts quiet.
  const save = await page.evaluate(() => JSON.parse(localStorage.getItem('globe-hopper.save.v1')!));
  expect(save.settings.music).toBe(true);
  expect(save.settings.narrator).toBe('poppy');
  expect(save.settingsGrownup.music).toBe(false);
  expect(save.settingsGrownup.narrator).toBe('off');
  expect(save.players).toHaveLength(1);
});

test('each edition links to the other from Settings on the website', async ({ page }) => {
  await newPlayer(page, 'Noor');
  await tap(page, '[aria-label="Settings"]');
  await expect(page.locator('.edition-link')).toHaveAttribute('href', './atlas.html');
  // The grown-up edition has no grown-ups question of its own, so the way there asks it.
  await tap(page, '.edition-link');
  await expect(page).toHaveURL(/\/$/);
  await passGate(page);
  await expect(page).toHaveURL(/atlas\.html$/);
  await page.waitForTimeout(300);
  await tap(page, '.btn-play');
  await tap(page, '.player-card:not(.add)');
  await tap(page, '[aria-label="Settings"]');
  await expect(page.locator('.edition-link')).toHaveAttribute('href', './');
  await expect(page.locator('.screen-settings')).not.toContainText('Poppy');
  await expect(page.locator('.screen-settings')).not.toContainText('Grown-up');
});

test('Android: the Back button does what the button on the screen would do', async ({ page }) => {
  await page.addInitScript(() => Object.assign(window, { __GH_ANDROID__: true, __GH_APP__: true }));
  const back = async () => {
    const went = await page.evaluate(() => (window as unknown as { __ghBack: () => boolean }).__ghBack());
    await page.waitForTimeout(500);
    return went;
  };
  const screen = (name: string) => expect(page.locator('#app')).toHaveAttribute('data-screen', name);
  await newPlayer(page, 'Ada');
  expect(await back()).toBe(false); // nowhere to go from here: the app is put away

  // Explore: first the card, then the screen.
  await tap(page, '.mini-tile:has-text("Explore")');
  await page.waitForTimeout(1200);
  await tap(page, '[aria-label="Surprise me"]');
  await expect(page.locator('.explore-card.show')).toBeVisible();
  expect(await back()).toBe(true);
  await expect(page.locator('.explore-card.show')).toHaveCount(0);
  expect(await back()).toBe(true);
  await screen('home');

  // A game: it asks, and Back again means stay.
  await tap(page, 'text=Map Quiz');
  await tap(page, "text=Let's fly!");
  await page.waitForSelector('.choice:not([disabled])');
  expect(await back()).toBe(true);
  await expect(page.locator('.sheet-backdrop.open')).toContainText('Leave this game?');
  expect(await back()).toBe(true);
  await expect(page.locator('.sheet-backdrop')).toHaveCount(0);
  await screen('game');
  await back();
  await tap(page, '.sheet-backdrop.open .btn-danger');
  await screen('home');
});

test('Android test app: the pass opens without a payment and says so', async ({ page }) => {
  await page.addInitScript(() => Object.assign(window, { __GH_ANDROID__: true, __GH_APP__: true, __GH_TEST_BUILD__: true, __GH_EDITION__: 'grownup' }));
  await page.goto('/');
  await page.locator('.btn-play').click({ force: true });
  await page.locator('.name-input').fill('Ada');
  await tap(page, '.sheet .btn-primary');
  await tap(page, '.advanced-tile');
  await tap(page, '.pin-tile.locked');
  await expect(page.locator('.pass-actions')).toContainText('nothing is charged');
  await expect(page.locator('.pass-actions')).not.toContainText('Family Sharing');
  await tap(page, '.pass-actions .btn-primary');
  await expect(page.locator('.screen-pass')).toContainText('You have the Explorer Pass');
});

test('a screen lets go of its opening animation, so Chrome never leaves it undrawn', async ({ page }) => {
  for (const edition of ['', 'atlas.html', 'bible.html']) {
    await page.goto(`./${edition}`);
    await expect(page.locator('.btn-play')).toBeVisible();
    // An animation with "both" would still be listed after it has finished.
    await expect.poll(() => page.evaluate(() => document.querySelector('.stage > .screen')!.getAnimations().length)).toBe(0);
  }
  // Nor do the tiles that pop in one after another ("5 min" went missing on Android).
  await newPlayer(page, 'Ada');
  await tap(page, '.advanced-tile');
  await expect(page.locator('.screen-advanced .mode-tile', { hasText: '5 min' })).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => document.querySelector('.screen-advanced')!.getAnimations({ subtree: true }).filter((a) => a.effect!.getTiming().iterations === 1).length))
    .toBe(0);
});

test('every game tile shows its own picture, in all three editions', async ({ page }) => {
  for (const [url, folder, tiles] of [
    ['./', 'kids', 4],
    ['./atlas.html', 'atlas', 4],
    ['./bible.html', 'bible', 5],
  ] as const) {
    await page.goto(url);
    await page.waitForLoadState('networkidle');
    const sizes = await page.evaluate(
      async ([f, n]) => {
        const names = n === 5 ? ['place', 'finder', 'story', 'journey', 'mix', 'journeys'] : ['map', 'flag', 'finder', 'mix'];
        return Promise.all(
          names.map(async (name) => {
            const img = new Image();
            img.src = `art/${f}/${name}.webp`;
            await img.decode();
            return img.naturalWidth;
          }),
        );
      },
      [folder, tiles] as const,
    );
    expect(Math.min(...sizes), folder).toBeGreaterThan(300);
  }
});

test('Atlas: mountains and valleys on the globe, unless they are switched off; none in Globe Hopper', async ({ page }) => {
  await page.addInitScript(() => {
    if (localStorage.length) return;
    const ada = { id: 'ada1', name: 'Ada', avatar: '🦊', color: '#5b7cfa', created: 1 };
    localStorage.setItem('globe-hopper.save.v1', JSON.stringify({ version: 1, players: [ada], activePlayerId: 'ada1', scores: [] }));
  });
  const home = async (url: string) => {
    await page.goto(url);
    await page.waitForTimeout(300);
    await page.locator('.btn-play').click({ force: true });
    await tap(page, '.player-card:not(.add)');
  };
  const explore = async () => {
    await page.locator('button', { hasText: /Explore/ }).first().click();
    await expect(page.locator('.explore-globe .globe canvas')).toBeVisible();
  };
  await home('/atlas.html');
  await explore();
  await expect(page.locator('.explore-globe .globe')).toHaveAttribute('data-relief', 'on');

  await home('/atlas.html');
  await tap(page, '[aria-label="Settings"]');
  const toggle = page.locator('.screen-settings .toggle:has-text("Mountains and valleys")');
  await expect(toggle.locator('.toggle-input')).toBeChecked();
  await toggle.click();
  await expect(toggle.locator('.toggle-input')).not.toBeChecked();
  await home('/atlas.html');
  await explore();
  await page.waitForTimeout(3000);
  await expect(page.locator('.explore-globe .globe')).not.toHaveAttribute('data-relief');

  await home('/');
  await tap(page, '[aria-label="Settings"]');
  await expect(page.locator('.screen-settings')).not.toContainText('Mountains and valleys');
  await home('/');
  await explore();
  await page.waitForTimeout(1500);
  await expect(page.locator('.explore-globe .globe')).not.toHaveAttribute('data-relief');
});

test('every window has a Close button, and three wrong answers shut the grown-ups gate', async ({ page }) => {
  await newPlayer(page, 'Ivy');
  await tap(page, '[aria-label="Settings"]');
  const open = page.locator('text=Open grown-up settings');
  await open.scrollIntoViewIfNeeded();
  await open.click();
  await expect(page.locator('.gate')).toBeVisible();
  // A way out that can be seen, not only a tap on the dimmed part of the screen.
  await tap(page, '.sheet .sheet-close');
  await expect(page.locator('.gate')).toHaveCount(0);

  await open.click();
  await expect(page.locator('.gate')).toBeVisible();
  for (let i = 0; i < 3; i++) {
    await page.locator('.gate-input').fill('1');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(300);
  }
  // The third Enter used to go on to press the button underneath, which opened a fresh gate.
  await page.waitForTimeout(500);
  await expect(page.locator('.gate')).toHaveCount(0);
  await expect(page.locator('.toast')).toContainText('Ask a grown-up');
});

test('a star that was not won is not gold, and Ctrl+1 is not an answer', async ({ page }) => {
  await newPlayer(page, 'Noor');
  await tap(page, 'text=Map Quiz');
  await tap(page, "text=Let's fly!");
  await page.waitForSelector('.choice:not([disabled])', { timeout: 20_000 });
  // Ctrl+1 is the browser's (its first tab). Only a number pressed on its own answers.
  await page.keyboard.press('Control+1');
  await page.waitForTimeout(300);
  await expect(page.locator('.feedback.show')).toHaveCount(0);

  for (let i = 0; i < 10; i++) {
    await page.waitForSelector('.choice:not([disabled])', { timeout: 20_000 });
    await page.locator('.choice:not([data-right]):not([disabled])').first().click({ force: true });
    await expect(page.locator('.feedback.show')).toBeVisible();
    await page.locator('.feedback.show .btn-next').click({ force: true });
  }
  await expect(page.locator('.screen-results')).toBeVisible();
  await expect(page.locator('.big-stars')).toHaveAttribute('aria-label', '0 of 3 stars');
  // The kids' star is a drawn gold one: one that was not won has to be greyed.
  const filters = await page.locator('.big-star svg').evaluateAll((els) => els.map((e) => getComputedStyle(e).filter));
  expect(filters).toHaveLength(3);
  for (const f of filters) expect(f).toContain('grayscale');
});

test.describe('on a short phone', () => {
  test.use({ viewport: { width: 320, height: 568 } });

  test('the little locator globe stays in a corner of the globe it helps with', async ({ page }) => {
    await newPlayer(page, 'Kit');
    await tap(page, 'text=Map Quiz');
    await tap(page, "text=Let's fly!");
    let seen = false;
    for (let i = 0; i < 10 && !seen; i++) {
      await page.waitForSelector('.choice:not([disabled])', { timeout: 20_000 });
      await page.waitForTimeout(1200);
      if (await page.locator('.mini-globe:not(.hidden)').count()) {
        const size = await page.evaluate(() => {
          const width = (s: string) => document.querySelector(s)!.getBoundingClientRect().width;
          return { mini: width('.mini-globe'), inner: width('.mini-globe canvas'), globe: width('.globe-slot > .globe') };
        });
        // It used to be at least 124 px across, on a globe of 190 or less.
        expect(size.mini / size.globe).toBeLessThan(0.45);
        expect(Math.abs(size.inner - size.mini)).toBeLessThan(2);
        seen = true;
      }
      await page.locator('.choice[data-right]:not([disabled])').click({ force: true });
      await expect(page.locator('.feedback.show')).toBeVisible();
      await page.locator('.feedback.show .btn-next').click({ force: true });
    }
    expect(seen).toBe(true);
  });
});
