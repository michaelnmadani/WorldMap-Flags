import { describe, expect, it } from 'vitest';
import { ALL, BY_CODE, MODERN, HISTORY, conflicts, questionPool, supports } from '../../src/core/entities';
import { QuizEngine, pointsFor, seededRng, starsFor } from '../../src/core/quiz';
import { CONTINENT_GAMES, spins, type GamePrefs } from '../../src/core/store';
import { allLines, entityLines } from '../../src/audio/lines';
import { COUNTRIES } from '../../src/data/countries';
import { HISTORICAL } from '../../src/data/historical';
import { existsSync, readFileSync } from 'node:fs';

const root = new URL('../../', import.meta.url).pathname;
const meta = JSON.parse(readFileSync(root + 'public/data/meta.json', 'utf8')) as Record<string, { p: [number, number] }>;
const historicalGeo = JSON.parse(readFileSync(root + 'public/data/historical.json', 'utf8')) as {
  features: { id: string }[];
};
const geo = {
  point: (e: { geoId?: string; ll?: [number, number]; historical: boolean }) =>
    e.ll ?? (e.geoId && !e.historical ? meta[e.geoId]?.p : undefined),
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
    const kind = q.kind === 'map' ? 'map' : 'flag';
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
    expect(HISTORICAL.length).toBeGreaterThanOrEqual(24);
    const ids = new Set(historicalGeo.features.map((f) => String(f.id)));
    for (const h of HISTORICAL) {
      expect(h.code.startsWith('H-')).toBe(true);
      if (h.flag) expect(existsSync(root + `public/flags/${h.flag}`), h.flag).toBe(true);
      if (h.hasMap) expect(ids.has(h.code), `${h.code} shape`).toBe(true);
      for (const c of [...(h.sameMapAs ?? []), ...(h.sameFlagAs ?? [])]) expect(BY_CODE.has(c), `${h.code} -> ${c}`).toBe(true);
    }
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
  it('One Continent uses every country there, whatever the level', () => {
    for (const region of CONTINENT_GAMES) {
      const everyone = MODERN.filter((e) => e.continent === region);
      for (const level of ['easy', 'medium', 'hard'] as const) {
        const pool = questionPool({ era: 'today', level, region, kinds: ['map'], all: true });
        expect(pool.map((e) => e.code).sort()).toEqual(everyone.map((e) => e.code).sort());
      }
      // The everyday Easy game on the same continent is much smaller.
      expect(questionPool({ era: 'today', level: 'easy', region, kinds: ['map'] }).length).toBeLessThan(everyone.length);
    }
  });

  it('a long One Continent game asks about each country once before repeating', () => {
    for (const region of CONTINENT_GAMES) {
      const { engine, seen } = playThrough(prefs({ mode: 'mix', level: 'easy', region, advanced: 'continent', length: 30 }), 11, () => true);
      expect(engine.pool.length).toBe(MODERN.filter((e) => e.continent === region).length);
      expect(new Set(seen).size).toBe(30);
      expect(seen.every((code) => BY_CODE.get(code)!.continent === region)).toBe(true);
      expect(seen.some((code) => BY_CODE.get(code)!.tier === 3)).toBe(true);
    }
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
