import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AWARDS, newAwards } from '../../src/bible/awards';
import { newStickers, STICKERS } from '../../src/core/achievements';
import { bestDayStreak, dayStreak, habitCounts, HABIT_AWARDS, isPerfect, noteGame, today } from '../../src/core/habits';
import { emptyStats, type Player } from '../../src/core/store';
import { LINE_ICONS } from '../../src/edition/grownupIcons';
import { ART } from '../../src/ui/art';

const player = (): Player => ({ id: 'a', name: 'Ada', avatar: '🦊', color: '#fff', created: 1, prefs: {} as Player['prefs'], stats: emptyStats(), stickers: {} });
/** `count` days in a row starting on a date. */
const days = (from: string, count: number) => Array.from({ length: count }, (_, i) => new Date(Date.parse(`${from}T12:00:00Z`) + i * 86_400_000).toISOString().slice(0, 10));

describe('days in a row', () => {
  it('counts up to today, and yesterday still counts until today is over', () => {
    const played = ['2026-03-01', '2026-03-05', '2026-03-06', '2026-03-07'];
    expect(dayStreak(played, '2026-03-07')).toBe(3);
    expect(dayStreak(played, '2026-03-08')).toBe(3);
    expect(dayStreak(played, '2026-03-09')).toBe(0);
    expect(bestDayStreak(played)).toBe(3);
    expect(dayStreak([], '2026-03-07')).toBe(0);
    expect(bestDayStreak([])).toBe(0);
  });

  it('crosses months, leap days, the new year and clock changes', () => {
    expect(bestDayStreak(['2026-12-30', '2026-12-31', '2027-01-01'])).toBe(3);
    expect(bestDayStreak(['2028-02-28', '2028-02-29', '2028-03-01'])).toBe(3);
    expect(bestDayStreak(['2026-02-28', '2026-03-01'])).toBe(2);
    expect(bestDayStreak(days('2026-03-01', 60))).toBe(60);
    expect(bestDayStreak(days('2026-10-01', 60))).toBe(60);
  });

  it('is not fooled by a date saved twice or out of order', () => {
    expect(bestDayStreak(['2026-03-06', '2026-03-05', '2026-03-05', '2026-03-07'])).toBe(3);
  });
});

describe('counting a finished game', () => {
  it('a day counts once, however many games are played', () => {
    const s = emptyStats();
    noteGame(s, false, '2026-03-01');
    noteGame(s, true, '2026-03-01');
    noteGame(s, true, '2026-03-02');
    expect(habitCounts(s, '2026-03-02')).toEqual({ days: 2, streak: 2, bestStreak: 2, perfect: 2 });
  });

  it('remembers more than the 100 days the longest award needs', () => {
    const s = emptyStats();
    for (const d of days('2026-01-01', 200)) noteGame(s, false, d);
    expect(s.daysPlayed).toHaveLength(200);
  });

  it('a perfect quiz is 10 or more questions, all right, and not Survival', () => {
    expect(isPerfect({ survival: false, correct: 10, total: 10 })).toBe(true);
    expect(isPerfect({ survival: false, correct: 9, total: 10 })).toBe(false);
    expect(isPerfect({ survival: false, correct: 5, total: 5 })).toBe(false);
    expect(isPerfect({ survival: true, correct: 12, total: 12 })).toBe(false);
  });
});

describe('the awards', () => {
  it('are in all three editions, with ids of their own and a picture each', () => {
    for (const list of [STICKERS, AWARDS]) {
      const ids = list.map((a) => a.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const a of HABIT_AWARDS) expect(ids).toContain(a.id);
    }
    for (const a of HABIT_AWARDS) {
      expect(ART[a.emoji], a.emoji).toMatch(/^<svg /);
      expect(LINE_ICONS[a.emoji], a.emoji).toMatch(/^<svg /);
    }
  });

  it('are earned on reaching the count, once, and kept after the streak ends', () => {
    const p = player();
    p.stats.daysPlayed = days('2026-03-01', 7);
    p.stats.perfectGames = 5;
    const won = newStickers(p);
    expect(won).toEqual(expect.arrayContaining(['days3', 'dayrow3', 'dayrow7', 'perfect5']));
    expect(won).not.toContain('days10');
    expect(won).not.toContain('dayrow14');
    expect(won).not.toContain('perfect10');
    expect(newStickers(p)).toEqual([]);
    p.stats.daysPlayed.push('2026-05-01');
    newStickers(p);
    expect(p.stickers.dayrow7).toBeGreaterThan(0);
  });

  it('give Lightning for a star won against the 7 second timer, not for sitting the game out', () => {
    const game = { mode: 'map', level: 'easy', era: 'today', timer: 7, survival: false, correct: 0, total: 10, score: 0, stars: 0, fastestCorrectMs: 0 };
    expect(newStickers(player(), game)).not.toContain('lightning');
    expect(newStickers(player(), { ...game, correct: 6, score: 600, stars: 1 })).toContain('lightning');
    expect(newStickers(player(), { ...game, timer: 0, correct: 10, score: 1000, stars: 3 })).not.toContain('lightning');
  });

  it('are earned the same way in Lands of Milk and Honey', () => {
    const p = player();
    p.stats.daysPlayed = days('2026-03-01', 30);
    p.stats.perfectGames = 50;
    expect(newAwards(p)).toEqual(expect.arrayContaining(['days10', 'days30', 'dayrow3', 'dayrow7', 'dayrow14', 'dayrow30', 'perfect5', 'perfect10', 'perfect25', 'perfect50']));
  });
});

describe('a save from before perfect quizzes were counted', () => {
  const saved = new Map<string, string>();
  beforeEach(() => {
    vi.resetModules();
    const storage = { getItem: (k: string) => saved.get(k) ?? null, setItem: (k: string, v: string) => void saved.set(k, v), removeItem: (k: string) => void saved.delete(k) };
    vi.stubGlobal('window', { localStorage: storage });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    saved.clear();
  });
  const load = async (over: object, scores: object[]) => {
    saved.set('globe-hopper.save.v1', JSON.stringify({ version: 1, players: [{ ...player(), ...over }], activePlayerId: 'a', scores }));
    return (await import('../../src/core/store')).store.player!.stats.perfectGames;
  };

  it('starts from the perfect quizzes still on the scoreboards', async () => {
    const game = { playerId: 'a', name: 'Ada', avatar: '🦊', color: '#fff', length: 10, score: 100, correct: 10, total: 10, stars: 3, date: 1 };
    expect(await load({}, [game, game, { ...game, correct: 9 }, { ...game, length: 'survival' }, { ...game, playerId: 'b' }])).toBe(2);
  });

  it('gives at least one to a player with the award for the first', async () => {
    expect(await load({ stickers: { perfect: 5 } }, [])).toBe(1);
  });

  it('leaves a count that is already kept alone', async () => {
    expect(await load({ stats: { ...emptyStats(), perfectGames: 7 }, stickers: { perfect: 5 } }, [])).toBe(7);
  });
});

it('writes dates the way saves already hold them', () => {
  expect(today(new Date(2026, 2, 5, 23, 59))).toBe('2026-03-05');
});
