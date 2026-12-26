import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { allLines, neighbourLine } from '../../src/audio/lines';
import { COLOUR_GAP, colourGap, colourName, flagColours } from '../../src/core/colours';
import { ALL, BY_CODE, MODERN, conflicts } from '../../src/core/entities';
import { challengeLocked, PASS_PERKS, paidFor, PASS_PRODUCT } from '../../src/core/pass';
import { CHOICES, QuizEngine, seededRng } from '../../src/core/quiz';
import { CHALLENGES, boardFor, boardKey, spins, type GamePrefs, type Level } from '../../src/core/store';
import { FLAG_COLOURS } from '../../src/data/flagColours';
import { NEARLY_NEIGHBOURS, NEIGHBOURS, areNeighbours, nearlyNeighbours, neighboursOf } from '../../src/data/neighbours';

const root = new URL('../../', import.meta.url).pathname;
const meta = JSON.parse(readFileSync(root + 'public/data/meta.json', 'utf8')) as Record<string, { p: [number, number]; r: number }>;
const geo = {
  point: (e: { geoId?: string; ll?: [number, number]; historical: boolean }) => e.ll ?? (e.geoId && !e.historical ? meta[e.geoId]?.p : undefined),
  radius: (e: { geoId?: string; historical: boolean }) => (e.geoId && !e.historical ? meta[e.geoId]?.r : undefined),
};
const prefs = (p: Partial<GamePrefs>): GamePrefs => ({ mode: 'map', level: 'easy', era: 'today', length: 10, timer: 0, region: 'world', ...p });
const LEVELS: Level[] = ['easy', 'medium', 'hard'];
const modern = new Set(MODERN.map((e) => e.code));

describe('neighbours: the border table', () => {
  it('only names today\'s countries, and every border goes both ways', () => {
    for (const [code, list] of Object.entries(NEIGHBOURS)) {
      expect(modern.has(code), code).toBe(true);
      expect(list.length, code).toBeGreaterThan(0);
      expect(new Set(list).size, code).toBe(list.length);
      for (const other of list) {
        expect(modern.has(other), `${code} -> ${other}`).toBe(true);
        expect(other).not.toBe(code);
        expect(areNeighbours(other, code), `${other} -> ${code}`).toBe(true);
      }
    }
  });

  it('knows the borders a child might be asked about', () => {
    const names = (code: string) => [...neighboursOf(code)].sort().join(' ');
    expect(names('FR')).toBe('AD BE CH DE ES IT LU MC');
    expect(names('US')).toBe('CA MX');
    expect(names('PT')).toBe('ES');
    expect(names('BR')).toBe('AR BO CO GY PE PY SR UY VE');
    expect(names('DE')).toBe('AT BE CH CZ DK FR LU NL PL');
    expect(names('IN')).toBe('BD BT CN MM NP PK');
    expect(neighboursOf('RU')).toHaveLength(14);
    expect(neighboursOf('CN')).toHaveLength(14);
    expect(areNeighbours('BW', 'ZM')).toBe(true);
    expect(areNeighbours('KR', 'KP')).toBe(true);
    expect(areNeighbours('IE', 'GB')).toBe(true);
    // Islands have none.
    for (const island of ['JP', 'AU', 'IS', 'NZ', 'MG', 'CU', 'LK', 'PH', 'SG', 'BH', 'MT', 'CY']) expect(neighboursOf(island), island).toHaveLength(0);
  });

  it('keeps the pairs people could argue about out of the wrong answers', () => {
    for (const [a, b] of NEARLY_NEIGHBOURS) {
      expect(modern.has(a) && modern.has(b), `${a} ${b}`).toBe(true);
      expect(areNeighbours(a, b), `${a} ${b} are real neighbours`).toBe(false);
      expect(nearlyNeighbours(a, b) && nearlyNeighbours(b, a)).toBe(true);
    }
    expect(nearlyNeighbours('FR', 'BR')).toBe(true);
    expect(nearlyNeighbours('FR', 'JP')).toBe(false);
  });

  it('has a spoken question for every country with a neighbour', () => {
    const ids = new Set(allLines(ALL).map((l) => l.id));
    for (const code of Object.keys(NEIGHBOURS)) expect(ids.has(`n_${code.toLowerCase()}`), code).toBe(true);
    expect(ids.has('n_jp')).toBe(false);
    expect(neighbourLine(BY_CODE.get('US')!).caption).toBe('Which country is a neighbour of the United States?');
    expect(neighbourLine(BY_CODE.get('FR')!).text).toBe('Which country is a neighbour of France?');
  });
});

describe('neighbours: the game', () => {
  it('shows a country and offers exactly one of its neighbours', () => {
    for (const level of LEVELS) {
      for (let seed = 1; seed <= 12; seed++) {
        const engine = new QuizEngine(prefs({ advanced: 'neighbours', level, length: 30 }), { geo: geo as never, rng: seededRng(seed) });
        let q;
        while ((q = engine.next())) {
          expect(q.kind).toBe('neighbour');
          const about = q.about!;
          expect(about.historical).toBe(false);
          expect(q.choices).toHaveLength(CHOICES[level]);
          expect(new Set(q.choices.map((c) => c.code)).size).toBe(q.choices.length);
          expect(q.choices.map((c) => c.code)).not.toContain(about.code);
          expect(areNeighbours(about.code, q.answer.code), `${about.code} ${q.answer.code}`).toBe(true);
          const next = q.choices.filter((c) => areNeighbours(about.code, c.code));
          expect(next.map((c) => c.code), `neighbours of ${about.code} among the choices`).toEqual([q.answer.code]);
          for (const c of q.choices) {
            expect(c.historical).toBe(false);
            expect(nearlyNeighbours(about.code, c.code), `${about.code} ${c.code}`).toBe(false);
          }
          engine.answer(q.answer, 1000, 0);
        }
        expect(engine.correct).toBe(30);
      }
    }
  });

  it('never asks about an island, in any region', () => {
    for (const region of ['world', 'Africa', 'Americas', 'Asia', 'Europe', 'Oceania'] as const) {
      const engine = new QuizEngine(prefs({ advanced: 'neighbours', level: 'hard', region }), { geo: geo as never, rng: seededRng(3) });
      expect(engine.pool.length).toBeGreaterThanOrEqual(6);
      for (const e of engine.pool) expect(neighboursOf(e.code).length, e.code).toBeGreaterThan(0);
    }
    const europe = new QuizEngine(prefs({ advanced: 'neighbours', level: 'hard', region: 'Europe' }), { geo: geo as never });
    for (const e of europe.pool) expect(e.continent).toBe('Europe');
  });

  it('is about today\'s countries even when "long ago" was chosen for everyday games', () => {
    const engine = new QuizEngine(prefs({ advanced: 'neighbours', level: 'hard', era: 'history' }), { geo: geo as never, rng: seededRng(5) });
    for (const e of engine.pool) expect(e.historical).toBe(false);
  });

  it('on Easy the answer is one of the best-known neighbours; on Hard the wrong answers are nearby', () => {
    const easy = new QuizEngine(prefs({ advanced: 'neighbours', level: 'easy', length: 30 }), { geo: geo as never, rng: seededRng(9) });
    let q;
    while ((q = easy.next())) {
      const famous = Math.min(...neighboursOf(q.about!.code).map((c) => BY_CODE.get(c)!.tier));
      expect(q.answer.tier).toBe(famous);
      easy.answer(q.answer, 500, 0);
    }
    const hard = new QuizEngine(prefs({ advanced: 'neighbours', level: 'hard', length: 30 }), { geo: geo as never, rng: seededRng(9) });
    const rad = (a: [number, number], b: [number, number]) => {
      const t = Math.PI / 180;
      const s = Math.sin(((b[1] - a[1]) * t) / 2) ** 2 + Math.cos(a[1] * t) * Math.cos(b[1] * t) * Math.sin(((b[0] - a[0]) * t) / 2) ** 2;
      return 2 * Math.asin(Math.sqrt(s));
    };
    while ((q = hard.next())) {
      const here = geo.point(q.about!)!;
      for (const c of q.choices) expect(rad(here, geo.point(c)!) * 6371, `${q.about!.code} ${c.code}`).toBeLessThan(6000);
      hard.answer(q.answer, 500, 0);
    }
  });

  it('records which country each question was about', () => {
    const engine = new QuizEngine(prefs({ advanced: 'neighbours' }), { geo: geo as never, rng: seededRng(2) });
    const q = engine.next()!;
    engine.answer(null, 0, 0);
    expect(engine.records[0]).toMatchObject({ kind: 'neighbour', answer: q.answer.code, about: q.about!.code, correct: false });
  });
});

describe('flag colours: the measurements', () => {
  it('has every current flag, with colours that add up to 100', () => {
    expect(Object.keys(FLAG_COLOURS).sort()).toEqual([...modern].sort());
    for (const [code, list] of Object.entries(FLAG_COLOURS)) {
      expect(list.length, code).toBeGreaterThanOrEqual(1);
      expect(list.length, code).toBeLessThanOrEqual(6);
      expect(list.reduce((n, [, pct]) => n + pct, 0), code).toBe(100);
      expect(new Set(list.map(([f]) => f)).size, code).toBe(list.length);
      list.forEach(([, pct, shade], i) => {
        expect(pct).toBeGreaterThan(0);
        if (i) expect(pct, code).toBeLessThanOrEqual(list[i - 1][1]);
        expect(shade).toMatch(/^#[0-9a-f]{6}$/);
      });
    }
  });

  it('matches flags everybody knows', () => {
    const of = (code: string) => Object.fromEntries(flagColours(code).map(([f, pct]) => [f, pct]));
    expect(of('FR')).toEqual({ red: 34, blue: 33, white: 33 });
    expect(of('UA')).toEqual({ blue: 50, yellow: 50 });
    expect(of('ID')).toEqual({ red: 50, white: 50 });
    expect(of('DE')).toEqual({ black: 34, red: 33, yellow: 33 });
    expect(of('JP').white).toBeGreaterThan(70);
    expect(of('AR').lightblue).toBeGreaterThan(60);
    expect(of('BR').green).toBeGreaterThan(55);
    expect(of('JM')).toEqual({ yellow: 34, green: 33, black: 33 });
    expect(of('KI').yellow).toBeGreaterThan(0);
    expect(of('KI').orange).toBeUndefined();
  });

  it('names colours the way a child would', () => {
    const name = (code: string, i = 0) => colourName(flagColours(code)[i][0], flagColours(code)[i][2]);
    expect(name('QA')).toBe('Dark red');
    expect(name('LV')).toBe('Dark red');
    expect(name('CA')).toBe('Red');
    expect(name('JP', 1)).toBe('Red');
    expect(name('AR')).toBe('Light blue');
    expect(name('SE')).toBe('Blue');
  });

  it('measures how different two flags are', () => {
    expect(colourGap('ID', 'MC')).toBe(0);
    expect(colourGap('ID', 'PL')).toBe(0);
    expect(colourGap('FR', 'FR')).toBe(0);
    expect(colourGap('JM', 'FR')).toBe(100);
    expect(colourGap('FR', 'NL')).toBeLessThan(5);
    expect(colourGap('AT', 'CA')).toBe(colourGap('CA', 'AT'));
    expect(colourGap('FR', 'H-SU')).toBe(100);
  });
});

describe('flag colours: the game', () => {
  it('only one choice can have the colours shown', () => {
    for (const level of LEVELS) {
      for (let seed = 1; seed <= 12; seed++) {
        const engine = new QuizEngine(prefs({ advanced: 'colours', mode: 'flag', level, length: 30 }), { geo: geo as never, rng: seededRng(seed) });
        let q;
        while ((q = engine.next())) {
          expect(q.kind).toBe('colours');
          expect(q.answer.historical).toBe(false);
          expect(flagColours(q.answer.code).length).toBeGreaterThan(0);
          expect(q.choices).toHaveLength(CHOICES[level]);
          expect(new Set(q.choices.map((c) => c.code)).size).toBe(q.choices.length);
          for (const c of q.choices) {
            if (c === q.answer) continue;
            expect(c.historical).toBe(false);
            expect(conflicts(q.answer, c, 'flag')).toBe(false);
            expect(colourGap(q.answer.code, c.code), `${q.answer.code} vs ${c.code} at ${level}`).toBeGreaterThanOrEqual(COLOUR_GAP[level]);
          }
          engine.answer(q.answer, 1000, 0);
        }
      }
    }
  });

  it('gets closer calls as the level goes up', () => {
    const closest = (level: Level) => {
      const engine = new QuizEngine(prefs({ advanced: 'colours', mode: 'flag', level, length: 30 }), { geo: geo as never, rng: seededRng(4) });
      const gaps: number[] = [];
      let q;
      while ((q = engine.next())) {
        gaps.push(Math.min(...q.choices.filter((c) => c !== q!.answer).map((c) => colourGap(q!.answer.code, c.code))));
        engine.answer(q.answer, 1000, 0);
      }
      return gaps.reduce((a, b) => a + b, 0) / gaps.length;
    };
    expect(closest('hard')).toBeLessThan(closest('medium'));
    expect(closest('medium')).toBeLessThan(closest('easy'));
  });

  it('uses today\'s flags only, whatever the everyday choice was', () => {
    const engine = new QuizEngine(prefs({ advanced: 'colours', mode: 'flag', level: 'hard', era: 'both' }), { geo: geo as never });
    expect(engine.pool).toHaveLength(197);
    for (const e of engine.pool) expect(e.historical).toBe(false);
  });
});

describe('challenges: scoreboards and the map', () => {
  it('each challenge has scoreboards of its own', () => {
    const keys = new Set([boardKey(prefs({})), boardKey(prefs({ mode: 'flag' })), ...CHALLENGES.map((c) => boardKey(prefs({ advanced: c })))]);
    expect(keys.size).toBe(2 + CHALLENGES.length);
    for (const c of CHALLENGES) {
      expect(boardKey(boardFor(c, 'medium', 20))).toBe(boardKey(prefs({ advanced: c, level: 'medium', length: 20 })));
      // The mode a challenge is saved with does not matter.
      expect(boardKey(prefs({ advanced: c, mode: 'mix' }))).toBe(boardKey(prefs({ advanced: c, mode: 'map' })));
    }
  });

  it('never turns the map in a challenge', () => {
    for (const c of CHALLENGES) expect(spins(prefs({ advanced: c, level: 'hard', spin: true }))).toBe(false);
  });
});

describe('the Explorer Pass', () => {
  const g = globalThis as { __GH_PASS__?: boolean; __GH_APP__?: boolean };
  afterEach(() => {
    delete g.__GH_PASS__;
    delete g.__GH_APP__;
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it('every level and long ago are free; only the challenges are in the pass', () => {
    expect(PASS_PERKS.map((p) => p.title)).toEqual(['Beat the Clock', 'Pin Drop', 'Flag Colours', 'Neighbours']);
    for (const c of CHALLENGES) expect(challengeLocked(c)).toBe(true);
    expect(challengeLocked('clock')).toBe(false);
    expect(challengeLocked(undefined)).toBe(false);
  });

  it('opens everything once it is owned', () => {
    g.__GH_PASS__ = true;
    for (const c of CHALLENGES) expect(challengeLocked(c)).toBe(false);
  });

  it('a purchase that is not paid yet opens nothing', () => {
    const pass = { productIdentifier: PASS_PRODUCT };
    // Apple reports finished purchases only, and gives no state.
    expect(paidFor(pass)).toBe(true);
    // Google Play: "1" is paid; anything else (cash not handed over, a parent still to approve) is not.
    expect(paidFor({ ...pass, purchaseState: '1' })).toBe(true);
    expect(paidFor({ ...pass, purchaseState: '2' })).toBe(false);
    expect(paidFor({ ...pass, purchaseState: '0' })).toBe(false);
    expect(paidFor({ ...pass, revocationDate: '2026-01-01T00:00:00Z' })).toBe(false);
    expect(paidFor({ productIdentifier: 'something_else', purchaseState: '1' })).toBe(false);
  });

  it('a free pass written into a save opens nothing while the community is off', async () => {
    const saved = new Map<string, string>([['globe-hopper.save.v1', JSON.stringify({ version: 1, players: [], scores: [], accountUnlock: 'family' })]]);
    vi.stubGlobal('window', { localStorage: { getItem: (k: string) => saved.get(k) ?? null, setItem: (k: string, v: string) => void saved.set(k, v), removeItem: (k: string) => void saved.delete(k) } });
    g.__GH_APP__ = true;
    vi.resetModules();
    const pass = await import('../../src/core/pass');
    expect((await import('../../src/core/store')).store.data.accountUnlock).toBe('family');
    expect(pass.hasPass()).toBe(false);
    (globalThis as { __GH_COMMUNITY__?: boolean }).__GH_COMMUNITY__ = true;
    expect(pass.hasPass()).toBe(true);
    delete (globalThis as { __GH_COMMUNITY__?: boolean }).__GH_COMMUNITY__;
  });

  it('is still owned after the app is closed and opened again', async () => {
    const saved = new Map<string, string>();
    const localStorage = { getItem: (k: string) => saved.get(k) ?? null, setItem: (k: string, v: string) => void saved.set(k, v), removeItem: (k: string) => void saved.delete(k) };
    vi.stubGlobal('window', { localStorage });
    g.__GH_APP__ = true;
    vi.resetModules();
    const first = await import('../../src/core/store');
    first.store.data.passOwned = true;
    first.store.save();
    vi.resetModules();
    const again = await import('../../src/core/store');
    expect(again.store.data.passOwned).toBe(true);
    const pass = await import('../../src/core/pass');
    expect(pass.hasPass()).toBe(true);
  });
});
