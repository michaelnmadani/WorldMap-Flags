import { describe, expect, it } from 'vitest';
import { ALL, BY_CODE, MODERN, HISTORY, conflicts, questionPool, supports } from '../../src/core/entities';
import { CLOCK_MAX_PER_MINUTE, PIN_MAX_LAT, PIN_RANGE, QuizEngine, destination, distanceKm, pointsFor, roundDistance, seededRng, starsFor } from '../../src/core/quiz';
import { CLOCK_MINUTES, boardFor, boardKey, clockPrefs, spins, type GamePrefs } from '../../src/core/store';
import { allLines, entityLines } from '../../src/audio/lines';
import { COUNTRIES } from '../../src/data/countries';
import { HISTORICAL } from '../../src/data/historical';
import { FLAG_LOOKALIKES } from '../../src/data/lookalikes';
import { existsSync, readFileSync } from 'node:fs';

const root = new URL('../../', import.meta.url).pathname;
/** Quiet flag-only entries whose old borders follow no modern line we can draw: flag questions only. */
const NO_MAP = new Set(['H-WES', 'H-DAN', 'H-KRA', 'H-FIU', 'H-SAM', 'H-RIF', 'H-BAD', 'H-HES']);
const meta = JSON.parse(readFileSync(root + 'public/data/meta.json', 'utf8')) as Record<string, { p: [number, number]; r: number }>;
const historicalGeo = JSON.parse(readFileSync(root + 'public/data/historical.json', 'utf8')) as {
  features: { id: string }[];
};
const geo = {
  point: (e: { geoId?: string; ll?: [number, number]; historical: boolean }) =>
    e.ll ?? (e.geoId && !e.historical ? meta[e.geoId]?.p : undefined),
  radius: (e: { geoId?: string; historical: boolean }) => (e.geoId && !e.historical ? meta[e.geoId]?.r : undefined),
};

const prefs = (p: Partial<GamePrefs>): GamePrefs => ({
  mode: 'map',
  level: 'easy',
  era: 'today',
  length: 10,
  timer: 0,
  region: 'world',
  ...p,
});

function playThrough(cfg: GamePrefs, seed: number, answerRight: (i: number) => boolean) {
  const engine = new QuizEngine(cfg, { geo: geo as never, rng: seededRng(seed) });
  const seen: string[] = [];
  let q;
  let i = 0;
  while ((q = engine.next())) {
    seen.push(q.answer.code);
    // Every question is well formed.
    expect(q.choices).toContain(q.answer);
    expect(new Set(q.choices.map((c) => c.code)).size).toBe(q.choices.length);
    expect(q.choices.length).toBe(engine.choiceCount);
    const kind = q.kind === 'map' || q.kind === 'pin' ? 'map' : 'flag';
    for (const c of q.choices) {
      expect(supports(c, kind)).toBe(true);
      if (c !== q.answer) expect(conflicts(q.answer, c, kind)).toBe(false);
    }
    const pick = answerRight(i) ? q.answer : q.choices.find((c) => c !== q!.answer)!;
    engine.answer(pick, 1500, cfg.timer * 1000);
    i++;
    if (i > 400) throw new Error('runaway game');
  }
  return { engine, seen };
}

describe('data', () => {
  it('has 197 countries with unique codes and flags', () => {
    expect(COUNTRIES.length).toBe(197);
    expect(new Set(COUNTRIES.map((c) => c.code)).size).toBe(197);
    for (const c of COUNTRIES) {
      expect(existsSync(root + `public/flags/${c.code.toLowerCase()}.svg`), c.code).toBe(true);
      expect(meta[c.num] ?? c.ll, `${c.name} needs a map point`).toBeTruthy();
    }
  });

  it('has historical entities with flags and shapes that exist', () => {
    expect(HISTORICAL.length).toBeGreaterThanOrEqual(77);
    expect(HISTORICAL.filter((h) => h.flag).length).toBeGreaterThanOrEqual(72);
    expect(new Set(HISTORICAL.map((h) => h.code)).size).toBe(HISTORICAL.length);
    expect(new Set(HISTORICAL.filter((h) => h.flag).map((h) => h.flag)).size).toBe(HISTORICAL.filter((h) => h.flag).length);
    const ids = new Set(historicalGeo.features.map((f) => String(f.id)));
    for (const h of HISTORICAL) {
      expect(h.code.startsWith('H-')).toBe(true);
      if (h.flag) expect(existsSync(root + `public/flags/${h.flag}`), h.flag).toBe(true);
      if (h.hasMap) expect(ids.has(h.code), `${h.code} shape`).toBe(true);
      for (const c of [...(h.sameMapAs ?? []), ...(h.sameFlagAs ?? [])]) expect(BY_CODE.has(c), `${h.code} -> ${c}`).toBe(true);
      if (h.oldFlagOf) expect(BY_CODE.get(h.oldFlagOf)?.historical, `${h.code} oldFlagOf ${h.oldFlagOf}`).toBe(false);
      if (h.mapOf) {
        expect(h.hasMap, `${h.code} has its own map and a shared one`).toBe(false);
        const target = BY_CODE.get(h.mapOf);
        expect(target && (!target.historical || target.hasMap), `${h.code} mapOf ${h.mapOf}`).toBe(true);
      }
    }
  });

  it('shows a map on the card for every new quiet flag', () => {
    for (const e of HISTORY.filter((x) => x.silent)) expect(!!e.geoId || NO_MAP.has(e.code), `${e.code} has no map`).toBe(true);
  });

  it('only names real entities in the look-alike flag groups', () => {
    for (const group of FLAG_LOOKALIKES) for (const c of group) expect(BY_CODE.get(c)?.flag, c).toBeTruthy();
  });

  it('asks about an old flag only with a way to tell it from the modern one', () => {
    for (const h of HISTORICAL.filter((x) => !x.hasMap)) {
      expect(h.flag, h.code).toBeTruthy();
      // Either it is never offered alongside the country it came from, or it is a whole family of its own,
      // or it is a small former state with no map and no modern flag to mix it up with.
      expect((h.sameFlagAs?.length ?? 0) > 0 || !!h.oldFlagOf || !!h.mapOf || NO_MAP.has(h.code), h.code).toBe(true);
    }
  });

  it('gives every historical entity with a fact extra fun facts, and the quiet ones none', () => {
    const extra: Record<string, string[]> = {};
    for (let i = 1; existsSync(root + `src/data/facts/group${i}.json`); i++) {
      Object.assign(extra, JSON.parse(readFileSync(root + `src/data/facts/group${i}.json`, 'utf8')));
    }
    for (const h of HISTORICAL) {
      if (h.fact) expect(extra[h.code]?.length ?? 0, h.code).toBeGreaterThanOrEqual(10);
      else expect(extra[h.code], h.code).toBeUndefined();
    }
  });

  it('never gives the quiet flag-only entries a voice', () => {
    const quiet = HISTORY.filter((e) => e.silent);
    expect(quiet.length).toBeGreaterThan(150);
    const ids = new Set(allLines(ALL).map((l) => l.id));
    for (const e of quiet) {
      const k = e.code.toLowerCase();
      for (const p of ['a_', 'c_', 'q_', 'f_', 'x_']) expect(ids.has(p + k), p + k).toBe(false);
      for (const s of Object.values(entityLines(e))) expect(s.silent, `${e.code} ${s.id}`).toBe(true);
    }
  });

  it('never offers two old flags of one country together', () => {
    const fam = HISTORY.filter((e) => e.family);
    for (const a of fam) for (const b of fam) if (a !== b && a.family === b.family) expect(conflicts(a, b, 'flag'), `${a.code}/${b.code}`).toBe(true);
    for (const a of fam) expect(conflicts(a, BY_CODE.get(a.family!)!, 'flag'), a.code).toBe(true);
  });

  it('gives every entity a unique set of voice lines', () => {
    const lines = allLines(ALL);
    expect(new Set(lines.map((l) => l.id)).size).toBe(lines.length);
    for (const l of lines) expect(l.text.length, l.id).toBeGreaterThan(1);
  });

  it('never says "the the"', () => {
    for (const e of ALL) {
      for (const l of Object.values(entityLines(e))) {
        expect(l.text.toLowerCase()).not.toContain('the the ');
        expect(l.caption.toLowerCase()).not.toContain('the the ');
      }
    }
  });
});

describe('question pools', () => {
  it('easy map pool only uses famous countries', () => {
    const pool = questionPool({ era: 'today', level: 'easy', region: 'world', kinds: ['map'] });
    expect(pool.length).toBeGreaterThanOrEqual(40);
    expect(pool.every((e) => e.tier === 1 && !e.historical)).toBe(true);
  });

  it('hard pool includes everything', () => {
    const pool = questionPool({ era: 'today', level: 'hard', region: 'world', kinds: ['flag'] });
    expect(pool.length).toBe(MODERN.length);
  });

  it('small regions grow to a playable size', () => {
    const pool = questionPool({ era: 'today', level: 'easy', region: 'Oceania', kinds: ['map'] });
    expect(pool.length).toBeGreaterThanOrEqual(8);
    expect(pool.every((e) => e.continent === 'Oceania')).toBe(true);
  });

  it('history pools only use entities that support the question kind', () => {
    const maps = questionPool({ era: 'history', level: 'easy', region: 'world', kinds: ['map'] });
    expect(maps.length).toBeGreaterThanOrEqual(8);
    expect(maps.every((e) => e.historical && e.hasMap)).toBe(true);
    const flags = questionPool({ era: 'history', level: 'hard', region: 'world', kinds: ['flag'] });
    expect(flags.every((e) => e.historical && !!e.flag)).toBe(true);
    expect(flags.length).toBe(HISTORY.filter((e) => e.flag).length);
  });
});

describe('advanced modes', () => {
  it('Beat the Clock is a Hard Map or Flag game of the whole world, with no lifelines', () => {
    for (const mode of ['map', 'flag'] as const) {
      for (const minutes of CLOCK_MINUTES) {
        const cfg = clockPrefs(mode, minutes);
        expect(cfg).toMatchObject({ mode, level: 'hard', era: 'today', region: 'world', timer: 0, advanced: 'clock', minutes });
        expect(spins({ ...cfg, spin: true })).toBe(false);
        const engine = new QuizEngine(cfg, { geo: geo as never, rng: seededRng(minutes) });
        expect(engine.clock).toBe(true);
        expect(engine.survival).toBe(false);
        expect(engine.total).toBe(CLOCK_MAX_PER_MINUTE * minutes);
        expect(engine.fiftyLeft).toBe(0);
        expect(engine.hintLeft).toBe(0);
        // Same countries as an everyday Hard game.
        const everyday = new QuizEngine(prefs({ mode, level: 'hard' }), { geo: geo as never });
        expect(engine.pool.map((e) => e.code).sort()).toEqual(everyday.pool.map((e) => e.code).sort());
      }
    }
  });

  it('a Beat the Clock run keeps going after wrong answers and never runs out of questions', () => {
    const engine = new QuizEngine(clockPrefs('flag', 1), { geo: geo as never, rng: seededRng(5) });
    for (let i = 0; i < 60; i++) {
      const q = engine.next()!;
      expect(q).toBeTruthy();
      const pick = i % 3 === 0 ? q.choices.find((c) => c !== q.answer)! : q.answer;
      engine.answer(pick, 800, 0);
    }
    expect(engine.isOver).toBe(false);
    expect(engine.correct).toBe(40);
  });

  it('Beat the Clock stars grow with the length of the run', () => {
    expect(starsFor(4, 4, false, 1)).toBe(0);
    expect(starsFor(5, 9, false, 1)).toBe(1);
    expect(starsFor(10, 30, false, 1)).toBe(2);
    expect(starsFor(15, 15, false, 1)).toBe(3);
    expect(starsFor(15, 15, false, 3)).toBe(1);
    expect(starsFor(45, 50, false, 3)).toBe(3);
    expect(starsFor(74, 80, false, 5)).toBe(2);
  });

  it('maps only turn at the Hard level, in games that show a map', () => {
    expect(spins(prefs({ level: 'hard', mode: 'map', spin: true }))).toBe(true);
    expect(spins(prefs({ level: 'hard', mode: 'mix', spin: true }))).toBe(true);
    expect(spins(prefs({ level: 'hard', mode: 'map' }))).toBe(false);
    expect(spins(prefs({ level: 'medium', mode: 'map', spin: true }))).toBe(false);
    expect(spins(prefs({ level: 'easy', mode: 'map', spin: true }))).toBe(false);
    expect(spins(prefs({ level: 'hard', mode: 'flag', spin: true }))).toBe(false);
    expect(spins(prefs({ level: 'hard', mode: 'finder', spin: true }))).toBe(false);
  });
});

describe('Pin Drop', () => {
  const levels = ['easy', 'medium', 'hard'] as const;

  it('uses the same countries as an everyday game at each level', () => {
    for (const level of levels) {
      const engine = new QuizEngine(prefs({ advanced: 'pin', level, region: 'Europe', mode: 'flag' }), { geo: geo as never });
      const everyday = questionPool({ era: 'today', level, region: 'world', kinds: ['map'] });
      expect(engine.pool.map((e) => e.code).sort()).toEqual(everyday.map((e) => e.code).sort());
    }
    expect(questionPool({ era: 'today', level: 'hard', region: 'world', kinds: ['map'] }).length).toBe(MODERN.length);
  });

  it('drops a pin at the stated distance, and only the answer sits on the ring', () => {
    for (const level of levels) {
      const cfg = prefs({ advanced: 'pin', level, length: 30 });
      for (const seed of [1, 2, 3, 4]) {
        const engine = new QuizEngine(cfg, { geo: geo as never, rng: seededRng(seed) });
        let q;
        while ((q = engine.next())) {
          expect(q.kind).toBe('pin');
          const pin = q.pin!;
          const [min, max] = PIN_RANGE[level];
          expect(pin.km).toBeGreaterThanOrEqual(min - 1);
          expect(pin.km).toBeLessThanOrEqual(max + 1);
          expect(Math.abs(pin.point[1])).toBeLessThanOrEqual(PIN_MAX_LAT);
          expect(Math.abs(pin.point[0])).toBeLessThanOrEqual(180);
          expect(distanceKm(pin.point, geo.point(q.answer)!)).toBeCloseTo(pin.km, 3);
          expect(q.choices.length).toBe(engine.choiceCount);
          expect(new Set(q.choices.map((c) => c.code)).size).toBe(q.choices.length);
          for (const c of q.choices) {
            if (c === q.answer) continue;
            expect(engine.pool).toContain(c);
            // The ring misses every wrong answer, even allowing for how big the country is.
            const size = (geo.radius(c) ?? 0) * 6371;
            const miss = Math.abs(distanceKm(pin.point, geo.point(c)!) - pin.km) - size;
            expect(miss).toBeGreaterThanOrEqual(level === 'hard' ? 450 : level === 'medium' ? 900 : 1500);
          }
          engine.answer(q.answer, 1000, 0);
        }
        expect(engine.records.length).toBe(30);
        expect(engine.records.every((r) => r.kind === 'pin')).toBe(true);
      }
    }
  });

  it('works for long-ago countries and in survival', () => {
    const { engine } = playThrough(prefs({ advanced: 'pin', era: 'history', level: 'hard', length: 'survival' }), 5, (i) => i < 6);
    expect(engine.lives).toBe(0);
    expect(engine.records.every((r) => r.kind === 'pin')).toBe(true);
  });

  it('never turns the map, and has scoreboards of its own', () => {
    expect(spins(prefs({ advanced: 'pin', level: 'hard', mode: 'map', spin: true }))).toBe(false);
    expect(boardKey(prefs({ advanced: 'pin' }))).not.toBe(boardKey(prefs({})));
    expect(boardKey(prefs({ advanced: 'continent' }))).toBe(boardKey(prefs({})));
    // Each Beat the Clock length has its own board for each game, whatever else is set.
    const clock = (mode: 'map' | 'flag', minutes: 1 | 3 | 5) => boardKey(clockPrefs(mode, minutes));
    expect(new Set([clock('map', 1), clock('map', 3), clock('map', 5), clock('flag', 1)]).size).toBe(4);
    expect(clock('map', 1)).not.toBe(boardKey(prefs({ level: 'hard' })));
    expect(boardKey({ ...clockPrefs('map', 3), level: 'easy', length: 30 })).toBe(clock('map', 3));
    expect(boardKey(boardFor('flag', 'easy', '5m'))).toBe(clock('flag', 5));
    expect(boardKey(boardFor('map', 'medium', 20))).toBe(boardKey(prefs({ level: 'medium', length: 20 })));
  });

  it('measures and rounds distances', () => {
    // London to Paris is about 340 km; a quarter of the way round the world is about 10,000 km.
    expect(distanceKm([-0.13, 51.5], [2.35, 48.86])).toBeGreaterThan(330);
    expect(distanceKm([-0.13, 51.5], [2.35, 48.86])).toBeLessThan(350);
    expect(distanceKm([0, 0], [90, 0])).toBeCloseTo(10007.5, 0);
    const there = destination([10, 20], 73, 2500);
    expect(distanceKm([10, 20], there)).toBeCloseTo(2500, 3);
    expect(destination([179, 0], 90, 500)[0]).toBeLessThan(-170);
    expect(roundDistance(437)).toBe(440);
    expect(roundDistance(2437)).toBe(2450);
    expect(roundDistance(5449)).toBe(5400);
  });
});

describe('games', () => {
  const modes = ['map', 'flag', 'finder', 'mix'] as const;
  const levels = ['easy', 'medium', 'hard'] as const;
  const eras = ['today', 'history', 'both'] as const;
  const regions = ['world', 'Africa', 'Americas', 'Asia', 'Europe', 'Oceania'] as const;

  for (const mode of modes)
    for (const level of levels)
      for (const era of eras)
        it(`${mode} / ${level} / ${era} builds valid questions`, () => {
          for (const region of regions) {
            const { engine, seen } = playThrough(prefs({ mode, level, era, region, length: 30 }), 7, (i) => i % 3 !== 0);
            expect(engine.records.length).toBe(30);
            // No repeats until the pool is used up.
            const firstRound = seen.slice(0, Math.min(seen.length, engine.pool.length));
            expect(new Set(firstRound).size).toBe(firstRound.length);
          }
        });

  it('survival ends after three mistakes', () => {
    const { engine } = playThrough(prefs({ length: 'survival' }), 3, (i) => i < 5);
    expect(engine.lives).toBe(0);
    expect(engine.records.length).toBe(8);
    expect(engine.correct).toBe(5);
    expect(engine.isOver).toBe(true);
  });

  it('scores streaks, timers and difficulty', () => {
    expect(pointsFor({ level: 'easy', streak: 1, timeMs: 0, timeLimitMs: 0, usedFifty: false, usedHint: false })).toBe(100);
    expect(pointsFor({ level: 'hard', streak: 1, timeMs: 0, timeLimitMs: 0, usedFifty: false, usedHint: false })).toBe(200);
    expect(pointsFor({ level: 'easy', streak: 4, timeMs: 0, timeLimitMs: 0, usedFifty: false, usedHint: false })).toBe(130);
    expect(pointsFor({ level: 'easy', streak: 1, timeMs: 0, timeLimitMs: 10000, usedFifty: false, usedHint: false })).toBe(150);
    expect(pointsFor({ level: 'easy', streak: 1, timeMs: 0, timeLimitMs: 0, usedFifty: true, usedHint: false })).toBe(50);
    expect(starsFor(10, 10, false)).toBe(3);
    expect(starsFor(7, 10, false)).toBe(2);
    expect(starsFor(4, 10, false)).toBe(1);
    expect(starsFor(3, 10, false)).toBe(0);
    expect(starsFor(12, 15, true)).toBe(2);
  });

  it('50:50 leaves the answer and one wrong choice', () => {
    const engine = new QuizEngine(prefs({ level: 'medium' }), { geo: geo as never, rng: seededRng(1) });
    const q = engine.next()!;
    const gone = engine.useFifty();
    expect(gone.length).toBe(2);
    expect(gone).not.toContain(q.answer.code);
    expect(engine.useFifty()).toEqual([]);
  });

  it('hint mentions the continent', () => {
    const engine = new QuizEngine(prefs({}), { geo: geo as never, rng: seededRng(2) });
    const q = engine.next()!;
    expect(engine.useHint()).toContain(q.answer.continent);
    expect(engine.hintLeft).toBe(1);
  });

  it('never offers twin flags together', () => {
    const chad = BY_CODE.get('TD')!;
    const romania = BY_CODE.get('RO')!;
    expect(conflicts(chad, romania, 'flag')).toBe(true);
    const engine = new QuizEngine(prefs({ mode: 'flag', level: 'hard' }), { geo: geo as never, rng: seededRng(5) });
    for (let i = 0; i < 50; i++) {
      const wrong = engine.distractors(chad, 'flag', 3);
      expect(wrong.map((e) => e.code)).not.toContain('RO');
    }
  });
});
