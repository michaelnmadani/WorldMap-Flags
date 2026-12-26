import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Player, ScoreEntry } from '../../src/core/store';

const KEY = 'globe-hopper.save.v1';
type StoreModule = typeof import('../../src/core/store');

/** One browser's storage, and as many tabs of the game as a test opens on it. */
function browser() {
  const saved = new Map<string, string>();
  const tabs: ((e: { key: string; newValue: string | null }) => void)[] = [];
  const open = async (): Promise<StoreModule['store']> => {
    let mine = -1;
    const localStorage = {
      getItem: (k: string) => saved.get(k) ?? null,
      setItem: (k: string, v: string) => {
        saved.set(k, v);
        // Every other tab hears about it, as a browser's "storage" event does.
        tabs.forEach((hear, i) => i !== mine && hear({ key: k, newValue: v }));
      },
      removeItem: (k: string) => void saved.delete(k),
    };
    vi.stubGlobal('window', { localStorage, addEventListener: (_: string, fn: (typeof tabs)[number]) => (mine = tabs.push(fn) - 1) });
    vi.resetModules();
    return (await import('../../src/core/store')).store;
  };
  return { saved, open };
}

const stats = () => ({ games: 3, answered: 30, correct: 20, bestStreak: 5, totalScore: 900, mapCorrect: 20, flagCorrect: 0, finderCorrect: 0, perEntity: { fr: { s: 2, c: 1, r: 1, t: 5 } }, stamps: { fr: 5 }, explored: ['fr'], continentsCorrect: ['Europe'], daysPlayed: ['2026-03-01'], bestSurvival: 0, perfectGames: 0 });
const player = (id: string, name: string): Player => ({ id, name, avatar: '🦊', color: '#ff5d8f', created: 1, prefs: { mode: 'map', level: 'easy', era: 'today', length: 10, timer: 0, region: 'world' }, stats: stats(), stickers: { first: 5 } });
const score = (playerId: string, name: string, points: number, date: number): ScoreEntry => ({ playerId, name, avatar: '🦊', color: '#ff5d8f', mode: 'map', level: 'easy', era: 'today', length: 10, timer: 0, region: 'world', score: points, correct: 9, total: 10, stars: 3, date });

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
  vi.useRealTimers();
});

describe('a save that has been damaged', () => {
  it('opens as it was when nothing is wrong with it', async () => {
    const b = browser();
    const whole = { version: 1, players: [player('a', 'Ada')], activePlayerId: 'a', scores: [score('a', 'Ada', 900, 10)] };
    b.saved.set(KEY, JSON.stringify(whole));
    const store = await b.open();
    expect(store.data.players).toEqual(whole.players);
    expect(store.data.scores).toEqual(whole.scores);
    expect(store.player?.name).toBe('Ada');
    expect(b.saved.has(`${KEY}.broken`)).toBe(false);
  });

  it('keeps everything that is sound, and gives the rest its usual value', async () => {
    const b = browser();
    const bad = {
      players: [
        { id: 'a', name: 'Ada', stats: { stamps: null, games: 'many', perEntity: { fr: null, de: { s: 1, c: 1, r: 1, t: 1 } }, explored: 'fr' }, prefs: { mode: 'sideways', length: 'survival', timer: '20' }, stickers: [1, 2] },
        5,
        { name: 'nobody' },
        { id: 'b', name: 42 },
      ],
      activePlayerId: 'gone',
      settings: { sfxVolume: 'loud', musicVolume: 9, voiceRate: 'fast', narrator: 'robot', bigText: 'yes', autoNext: 4 },
      scores: [score('a', 'Ada', 900, 10), { playerId: 'a' }, null],
      passOwned: 'yes',
      accountUnlock: { any: 'thing' },
    };
    b.saved.set(KEY, JSON.stringify(bad));
    const store = await b.open();
    expect(store.data.players.map((p) => p.id)).toEqual(['a', 'b']);
    const [ada, other] = store.data.players;
    expect(ada.stats.stamps).toEqual({});
    expect(ada.stats.games).toBe(0);
    expect(ada.stats.perEntity).toEqual({ de: { s: 1, c: 1, r: 1, t: 1 } });
    expect(ada.stats.explored).toEqual([]);
    expect(ada.prefs).toEqual({ mode: 'map', level: 'easy', era: 'today', length: 'survival', timer: 0, region: 'world' });
    expect(ada.stickers).toEqual({});
    expect(other.name).toBe('Explorer');
    expect(store.data.activePlayerId).toBeNull();
    expect(store.data.settings).toMatchObject({ sfxVolume: 0.8, musicVolume: 1, voiceRate: 1, narrator: 'poppy', bigText: false, autoNext: 3 });
    expect(store.data.scores).toHaveLength(1);
    expect(store.data.passOwned).toBeUndefined();
    expect(store.data.accountUnlock).toBeNull();
    // Something was left out, so the save as it was found is kept beside the new one.
    expect(b.saved.get(`${KEY}.broken`)).toBe(JSON.stringify(bad));
  });

  it('starts afresh from something that is not a save at all', async () => {
    for (const raw of ['{not json', 'null', '[1,2]', '"text"', '7']) {
      const b = browser();
      b.saved.set(KEY, raw);
      const store = await b.open();
      expect(store.data.players).toEqual([]);
      expect(b.saved.get(`${KEY}.broken`)).toBe(raw);
    }
  });
});

describe('the game open in two tabs', () => {
  const two = async () => {
    const b = browser();
    b.saved.set(KEY, JSON.stringify({ version: 1, players: [player('ben', 'Ben'), player('cy', 'Cy')], activePlayerId: 'ben', scores: [score('ben', 'Ben', 900, 10), score('cy', 'Cy', 700, 11)] }));
    const gone = vi.fn();
    const playing = await b.open();
    playing.onPlayerGone = gone;
    const grownUp = await b.open();
    return { b, playing, grownUp, gone, saved: () => JSON.parse(b.saved.get(KEY)!) as { players: Player[]; scores: ScoreEntry[] } };
  };
  beforeEach(() => void vi.useFakeTimers({ now: 1_000_000 }));

  it('a player deleted in one stays deleted when the other saves', async () => {
    const { playing, grownUp, gone, saved } = await two();
    const ben = playing.player!;
    grownUp.deletePlayer('ben');
    // The other tab is in the middle of Ben's game: it finishes, and saves.
    ben.stats.games++;
    playing.addScore(score('ben', 'Ben', 1200, Date.now() + 5));
    expect(saved().players.map((p) => p.name)).toEqual(['Cy']);
    expect(saved().scores.map((s) => s.name)).toEqual(['Cy']);
    expect(playing.player).toBeNull();
    vi.runAllTimers();
    expect(gone).toHaveBeenCalledTimes(1);
  });

  it('a whole reset in one is not undone by the other', async () => {
    const { playing, grownUp, gone, saved } = await two();
    grownUp.resetAll();
    playing.updateSettings({ bigText: true });
    expect(saved().players).toEqual([]);
    expect(saved().scores).toEqual([]);
    vi.runAllTimers();
    expect(gone).toHaveBeenCalledTimes(1);
  });

  it('scores cleared in one stay cleared, and a game finished afterwards still counts', async () => {
    const { playing, grownUp, gone, saved } = await two();
    grownUp.resetScores();
    vi.setSystemTime(1_000_500);
    playing.addScore(score('ben', 'Ben', 1200, Date.now()));
    expect(saved().scores.map((s) => s.score)).toEqual([1200]);
    expect(saved().players.map((p) => p.name)).toEqual(['Ben', 'Cy']);
    vi.runAllTimers();
    expect(gone).not.toHaveBeenCalled();
  });

  it("one player's progress reset in one stays reset", async () => {
    const { playing, grownUp, saved } = await two();
    grownUp.resetPlayerProgress('ben');
    playing.save();
    const ben = saved().players.find((p) => p.id === 'ben')!;
    expect(ben.stats.games).toBe(0);
    expect(ben.stickers).toEqual({});
    expect(saved().scores.map((s) => s.name)).toEqual(['Cy']);
  });

  it('with nothing deleted, each keeps what the other saved', async () => {
    const { playing, grownUp, saved } = await two();
    grownUp.addPlayer('Dee', '🦊', '#ffb703');
    playing.addScore(score('ben', 'Ben', 1200, Date.now()));
    expect(saved().players.map((p) => p.name)).toEqual(['Ben', 'Cy', 'Dee']);
    expect(saved().scores.map((s) => s.score).sort()).toEqual([1200, 700, 900]);
  });
});
