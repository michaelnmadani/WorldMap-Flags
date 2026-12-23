// Persistent game state: players, settings and high scores (saved in localStorage).
import { isPerfect } from './habits';
import { bible, grownUp } from './edition';
import { bibleBoardKey, type BiblePrefs, type BibleScore } from '../bible/types';

export type Mode = 'map' | 'flag' | 'finder' | 'mix';
export type Level = 'easy' | 'medium' | 'hard';
export type Era = 'today' | 'history' | 'both';
export type Length = 10 | 20 | 30 | 'survival';
export type TimerSetting = 0 | 20 | 12 | 7;
export type Region = 'world' | 'Africa' | 'Asia' | 'Europe' | 'Americas' | 'Oceania';
export type NarratorMode = 'poppy' | 'device' | 'off';

export interface GamePrefs {
  mode: Mode;
  level: Level;
  era: Era;
  length: Length;
  timer: TimerSetting;
  region: Region;
  /**
   * A challenge. 'pin': Pin Drop, where a pin lands somewhere and the distance to a mystery
   * country is given. 'clock': Beat the Clock, as many answers as possible in `minutes`.
   * 'colours': Flag Colours, where a flag is shown only as how much of each colour it has.
   * 'neighbours': which of the choices shares a border with the country shown.
   * ('continent', every country of one continent, was retired; old scores may still carry it.)
   */
  advanced?: Advanced;
  /** Beat the Clock: how long the run lasts. */
  minutes?: ClockMinutes;
  /** Hard level only: each map question is turned, so north is not at the top. */
  spin?: boolean;
}

export type Advanced = 'continent' | 'pin' | 'clock' | 'colours' | 'neighbours';

/** Beat the Clock: the run lengths, and the games it can be played with (always at Hard). */
export type ClockMinutes = 1 | 3 | 5;
export const CLOCK_MINUTES: readonly ClockMinutes[] = [1, 3, 5];
export type ClockMode = 'map' | 'flag';
export const CLOCK_MODES: readonly ClockMode[] = ['map', 'flag'];
/** How a Beat the Clock board is named on the world scoreboard, e.g. '3m'. */
export type ClockLength = `${ClockMinutes}m`;
export type BoardLength = Length | ClockLength;

export function clockLength(minutes: ClockMinutes): ClockLength {
  return `${minutes}m`;
}

export function isClockLength(l: BoardLength): l is ClockLength {
  return typeof l === 'string' && l.endsWith('m');
}

/** The settings of a Beat the Clock run: Hard, today's countries, the whole world. */
export function clockPrefs(mode: ClockMode, minutes: ClockMinutes): GamePrefs {
  return { mode, level: 'hard', era: 'today', length: 10, timer: 0, region: 'world', advanced: 'clock', minutes };
}

/** True when this game turns its maps (only ever at the Hard level, and only with map questions). */
export function spins(prefs: Pick<GamePrefs, 'level' | 'mode' | 'spin' | 'advanced'>): boolean {
  if (prefs.advanced && prefs.advanced !== 'continent') return false;
  return !!prefs.spin && prefs.level === 'hard' && (prefs.mode === 'map' || prefs.mode === 'mix');
}

export interface EntityStat {
  /** times asked */
  s: number;
  /** times answered correctly */
  c: number;
  /** current correct-in-a-row for this entity */
  r: number;
  /** last asked (epoch ms) */
  t: number;
  /** index of the next fun fact to show */
  f?: number;
}

export interface PlayerStats {
  games: number;
  answered: number;
  correct: number;
  bestStreak: number;
  totalScore: number;
  mapCorrect: number;
  flagCorrect: number;
  finderCorrect: number;
  perEntity: Record<string, EntityStat>;
  /** passport stamps: entity code -> first correct time */
  stamps: Record<string, number>;
  explored: string[];
  continentsCorrect: string[];
  daysPlayed: string[];
  bestSurvival: number;
  /** quizzes of 10 or more with every answer right (see core/habits.ts) */
  perfectGames?: number;
  /** The Bible edition: right answers by kind of question ('place', 'finder', 'story', 'journey'). */
  kinds?: Record<string, number>;
  /** The Bible edition: journeys followed to the end in the journeys viewer. */
  journeys?: string[];
}

export interface Player {
  id: string;
  name: string;
  avatar: string;
  color: string;
  created: number;
  prefs: GamePrefs;
  stats: PlayerStats;
  /** achievement id -> unlock time */
  stickers: Record<string, number>;
  /** set once a grown-up has linked this player to the online community */
  cloud?: CloudLink;
  /** the day (YYYY-MM-DD) this player last used the free Beat the Clock round */
  clockFreeDay?: string;
  /** The Bible edition: the game choices from last time. */
  bible?: BiblePrefs;
}

export interface CloudLink {
  explorerId: string;
  /** word numbers of the safe nickname (see src/community/names.ts) */
  adj: number;
  animal: number;
  num: number;
  club?: { id: string; name: string; code: string } | null;
}

export interface Settings {
  sfx: boolean;
  sfxVolume: number;
  music: boolean;
  musicVolume: number;
  narrator: NarratorMode;
  deviceVoice: string;
  voiceRate: number;
  readFacts: boolean;
  captions: boolean;
  /** seconds to count down to the next question once Poppy has finished talking (0 = wait for a tap) */
  autoNext: 0 | 3 | 5 | 10;
  /** answer by saying the button's colour (touch-free play) */
  voiceAnswers: boolean;
  /** settings schema version, used to migrate old saves */
  v?: number;
  showFacts: boolean;
  /** Lands of Milk and Honey: the verse under the choices while a question is open. */
  showRefs: boolean;
  /** Atlas, and Lands of Milk and Honey: mountains and valleys on the maps. */
  showGround: boolean;
  lifelines: boolean;
  reduceMotion: boolean;
  bigText: boolean;
  /** a little vibration on taps and answers (phones that can) */
  haptics: boolean;
}

export interface ScoreEntry {
  playerId: string;
  name: string;
  avatar: string;
  color: string;
  mode: Mode;
  level: Level;
  era: Era;
  length: Length;
  timer: TimerSetting;
  region: Region;
  advanced?: Advanced;
  minutes?: ClockMinutes;
  spin?: boolean;
  score: number;
  correct: number;
  total: number;
  stars: number;
  date: number;
}

export interface SaveData {
  version: 1;
  players: Player[];
  activePlayerId: string | null;
  settings: Settings;
  /**
   * The grown-up edition's own settings (sound, narration, display). Players, progress and
   * scores are shared between the editions; how each one sounds and looks is not.
   */
  settingsGrownup?: Settings;
  scores: ScoreEntry[];
  /**
   * Set while the signed-in grown-up's account has Challenges unlocked without buying them
   * (the family's own account, gifts: the gh_unlocks table). Kept so it also works offline.
   */
  accountUnlock?: string | null;
  /** The Explorer Pass was bought (or restored) on this device's Apple Account; see core/pass.ts. */
  passOwned?: boolean;
  /** The Bible edition's scoreboards. */
  bibleScores?: BibleScore[];
}

/**
 * Globe Hopper and Atlas share one save. The Bible edition is a different subject, so it keeps
 * its own: its own players, progress, scoreboards and settings.
 */
const saveKey = () => (bible() ? 'globe-hopper.bible.save.v1' : 'globe-hopper.save.v1');

const prefersReducedMotion = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

const SETTINGS_VERSION = 3;

/** Bring settings saved by an older version up to date. */
export function migrateSettings(saved: Partial<Settings>): Settings {
  const s: Settings = { ...defaultSettings(), ...saved };
  if ((saved.v ?? 1) < 2) {
    // v2: counting down to the next question became the default.
    if (saved.autoNext === 0 || saved.autoNext === undefined) s.autoNext = 3;
  }
  if (![0, 3, 5, 10].includes(s.autoNext)) s.autoNext = 3;
  s.v = SETTINGS_VERSION;
  return s;
}

export function defaultSettings(): Settings {
  return {
    sfx: true,
    sfxVolume: 0.8,
    music: true,
    musicVolume: 0.35,
    narrator: 'poppy',
    deviceVoice: '',
    voiceRate: 1,
    readFacts: true,
    captions: true,
    autoNext: 3,
    voiceAnswers: false,
    v: SETTINGS_VERSION,
    showFacts: true,
    showRefs: false,
    showGround: true,
    lifelines: true,
    reduceMotion: prefersReducedMotion(),
    bigText: false,
    haptics: true,
  };
}

/**
 * The grown-up edition starts quiet: no music, no narration and no fact after each answer
 * (all three can be switched on).
 */
export function defaultGrownupSettings(): Settings {
  return { ...defaultSettings(), music: false, narrator: 'off', showFacts: false };
}

/**
 * The Bible edition starts quiet too, but shows what happened at each place after an answer:
 * that is what it is for. It has no recorded narrator, so reading aloud uses the phone's voice.
 */
export function defaultBibleSettings(): Settings {
  return { ...defaultSettings(), music: false, narrator: 'off', showFacts: true };
}

/** The grown-up edition's saved settings, brought up to date. */
export function migrateGrownupSettings(saved: Partial<Settings>): Settings {
  const s = migrateSettings(saved);
  // v3: facts became off unless asked for. A save from before that only held the old default.
  if ((saved.v ?? 1) < 3) s.showFacts = false;
  return s;
}

export function defaultPrefs(): GamePrefs {
  return { mode: 'map', level: 'easy', era: 'today', length: 10, timer: 0, region: 'world' };
}

export function emptyStats(): PlayerStats {
  return {
    games: 0,
    answered: 0,
    correct: 0,
    bestStreak: 0,
    totalScore: 0,
    mapCorrect: 0,
    flagCorrect: 0,
    finderCorrect: 0,
    perEntity: {},
    stamps: {},
    explored: [],
    continentsCorrect: [],
    daysPlayed: [],
    bestSurvival: 0,
  };
}

function freshSave(): SaveData {
  return { version: 1, players: [], activePlayerId: null, settings: bible() ? defaultBibleSettings() : defaultSettings(), scores: [] };
}

function memoryStorage(): Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> {
  const m = new Map<string, string>();
  return {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => void m.set(k, v),
    removeItem: (k) => void m.delete(k),
  };
}

function pickStorage(): Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> {
  try {
    const s = window.localStorage;
    const probe = '__gh_probe__';
    s.setItem(probe, '1');
    s.removeItem(probe);
    return s;
  } catch {
    return memoryStorage();
  }
}

/**
 * Perfect quizzes were not counted at first. For a save from before that, count the ones still on
 * the scoreboards, and at least one for anyone who has the award for a first perfect quiz.
 */
function withPerfectGames(stats: PlayerStats, p: Partial<Player>, save: Partial<SaveData>): PlayerStats {
  if (stats.perfectGames !== undefined) return stats;
  const known = [...(save.scores ?? []), ...(save.bibleScores ?? [])].filter((s) => s.playerId === p.id && isPerfect({ survival: s.length === 'survival', correct: s.correct, total: s.total }));
  return { ...stats, perfectGames: Math.max(known.length, p.stickers?.perfect ? 1 : 0) };
}

class Store {
  data: SaveData;
  private storage = pickStorage();
  private listeners = new Set<() => void>();

  constructor() {
    this.data = this.load();
    // The website can be open in two tabs (Globe Hopper and Atlas share one save). When the other one
    // saves, this one must not write its older copy back over it.
    if (typeof window !== 'undefined')
      window.addEventListener?.('storage', (e) => {
        if (e.key === saveKey() && e.newValue) this.stale = true;
      });
  }

  private stale = false;
  /** Takes in what another tab has saved since. Called between screens, never during a game. */
  refresh(): boolean {
    if (!this.stale) return false;
    this.stale = false;
    this.data = this.load();
    return true;
  }

  /** Saving after another tab has: its players and scores are kept, and only who is playing here is ours. */
  private merge(): void {
    if (!this.stale) return;
    this.stale = false;
    const theirs = this.load();
    const mine = this.player;
    const players = theirs.players.map((p) => (mine && p.id === mine.id ? mine : p));
    if (mine && !players.includes(mine)) players.push(mine);
    const both = <T extends { playerId: string; date: number; score: number }>(a: T[], b: T[]): T[] => {
      const seen = new Set(a.map((s) => `${s.playerId}|${s.date}|${s.score}`));
      return [...a, ...b.filter((s) => !seen.has(`${s.playerId}|${s.date}|${s.score}`))];
    };
    const scores = both(theirs.scores, this.data.scores);
    const bibleScores = both(theirs.bibleScores ?? [], this.data.bibleScores ?? []);
    this.data = { ...theirs, ...this.data, players, scores, ...(bibleScores.length ? { bibleScores } : {}) };
  }

  /** Called once if progress cannot be saved (storage full, or switched off in the browser). */
  onSaveFailed: (() => void) | null = null;

  private load(): SaveData {
    try {
      const raw = this.storage.getItem(saveKey());
      if (!raw) return freshSave();
      const parsed = JSON.parse(raw) as Partial<SaveData>;
      const base = freshSave();
      return {
        version: 1,
        players: (parsed.players ?? []).map((p) => ({
          ...p,
          prefs: { ...defaultPrefs(), ...(p.prefs ?? {}) },
          stats: withPerfectGames({ ...emptyStats(), ...(p.stats ?? {}) }, p, parsed),
          stickers: p.stickers ?? {},
        })),
        activePlayerId: parsed.activePlayerId ?? null,
        settings: parsed.settings ? { ...migrateSettings(parsed.settings), ...(bible() && parsed.settings.narrator === 'poppy' ? { narrator: 'off' as const } : {}) } : base.settings,
        ...(parsed.settingsGrownup ? { settingsGrownup: migrateGrownupSettings(parsed.settingsGrownup) } : {}),
        scores: parsed.scores ?? [],
        accountUnlock: parsed.accountUnlock ?? null,
        ...(parsed.passOwned ? { passOwned: true } : {}),
        ...(parsed.bibleScores ? { bibleScores: parsed.bibleScores } : {}),
      };
    } catch {
      // Never silently throw away a save we couldn't read: keep a copy for recovery.
      try {
        const raw = this.storage.getItem(saveKey());
        if (raw) this.storage.setItem(`${saveKey()}.broken`, raw);
      } catch {
        /* nothing more we can do */
      }
      return freshSave();
    }
  }

  save(): void {
    this.merge();
    try {
      this.storage.setItem(saveKey(), JSON.stringify(this.data));
    } catch {
      // Storage full or unavailable: keep playing in memory, and say so once.
      this.onSaveFailed?.();
      this.onSaveFailed = null;
    }
    this.listeners.forEach((l) => l());
  }

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  /** This edition's settings. */
  get settings(): Settings {
    // The Bible edition has a save of its own, so its settings are simply that save's.
    if (bible() || !grownUp()) return this.data.settings;
    return (this.data.settingsGrownup ??= defaultGrownupSettings());
  }

  updateSettings(patch: Partial<Settings>): void {
    Object.assign(this.settings, patch);
    this.save();
  }

  get player(): Player | null {
    return this.data.players.find((p) => p.id === this.data.activePlayerId) ?? null;
  }

  setActive(id: string | null): void {
    this.refresh();
    this.data.activePlayerId = id;
    this.save();
  }

  addPlayer(name: string, avatar: string, color: string): Player {
    this.refresh();
    const p: Player = {
      id: Math.random().toString(36).slice(2, 10) + Date.now().toString(36),
      name: name.trim().slice(0, 14) || 'Explorer',
      avatar,
      color,
      created: Date.now(),
      prefs: defaultPrefs(),
      stats: emptyStats(),
      stickers: {},
    };
    this.data.players.push(p);
    this.data.activePlayerId = p.id;
    this.save();
    return p;
  }

  updatePlayer(id: string, patch: Partial<Pick<Player, 'name' | 'avatar' | 'color'>>): void {
    this.refresh();
    const p = this.data.players.find((x) => x.id === id);
    if (!p) return;
    Object.assign(p, patch);
    for (const s of [...this.data.scores, ...(this.data.bibleScores ?? [])]) {
      if (s.playerId === id) {
        s.name = p.name;
        s.avatar = p.avatar;
        s.color = p.color;
      }
    }
    this.save();
  }

  deletePlayer(id: string): void {
    this.refresh();
    this.data.players = this.data.players.filter((p) => p.id !== id);
    this.data.scores = this.data.scores.filter((s) => s.playerId !== id);
    if (this.data.bibleScores) this.data.bibleScores = this.data.bibleScores.filter((s) => s.playerId !== id);
    if (this.data.activePlayerId === id) this.data.activePlayerId = null;
    this.save();
  }

  resetPlayerProgress(id: string): void {
    this.refresh();
    const p = this.data.players.find((x) => x.id === id);
    if (!p) return;
    p.stats = emptyStats();
    p.stickers = {};
    this.data.scores = this.data.scores.filter((s) => s.playerId !== id);
    if (this.data.bibleScores) this.data.bibleScores = this.data.bibleScores.filter((s) => s.playerId !== id);
    this.save();
  }

  resetScores(): void {
    this.refresh();
    this.data.scores = [];
    delete this.data.bibleScores;
    this.save();
  }

  /** The Bible edition's scoreboards: the best 25 on each are kept. */
  addBibleScore(entry: BibleScore): void {
    const boards = new Map<string, BibleScore[]>();
    for (const s of [...(this.data.bibleScores ?? []), entry]) {
      const k = bibleBoardKey(s);
      if (!boards.has(k)) boards.set(k, []);
      boards.get(k)!.push(s);
    }
    this.data.bibleScores = [...boards.values()].flatMap((list) => list.sort((a, b) => b.score - a.score || a.date - b.date).slice(0, 25));
    this.save();
  }

  /** Deletes everything about the players. What was bought on this phone stays bought. */
  resetAll(): void {
    this.stale = false;
    const { passOwned, accountUnlock } = this.data;
    this.data = { ...freshSave(), ...(passOwned ? { passOwned } : {}), ...(accountUnlock ? { accountUnlock } : {}) };
    try {
      this.storage.removeItem(`${saveKey()}.broken`);
    } catch {
      /* nothing kept, then */
    }
    this.save();
  }

  addScore(entry: ScoreEntry): void {
    this.data.scores.push(entry);
    // Keep the table from growing forever: best 25 per board.
    const boards = new Map<string, ScoreEntry[]>();
    for (const s of this.data.scores) {
      const k = boardKey(s);
      if (!boards.has(k)) boards.set(k, []);
      boards.get(k)!.push(s);
    }
    this.data.scores = [...boards.values()].flatMap((list) =>
      list.sort((a, b) => b.score - a.score || a.date - b.date).slice(0, 25),
    );
    this.save();
  }
}

export type BoardKey = Pick<ScoreEntry, 'mode' | 'level' | 'length' | 'advanced' | 'minutes'>;

/** The challenges that are set up like an everyday game (level, length, timer). */
export type Challenge = 'pin' | 'colours' | 'neighbours';
export const CHALLENGES: readonly Challenge[] = ['pin', 'colours', 'neighbours'];
export function isChallenge(a: Advanced | undefined): a is Challenge {
  return a === 'pin' || a === 'colours' || a === 'neighbours';
}
/** The everyday game a challenge is built on (which kind of question it counts as). */
export const CHALLENGE_MODE: Record<Challenge, Mode> = { pin: 'map', colours: 'flag', neighbours: 'map' };

/** The challenges are games of their own, so they have their own scoreboards. */
export function boardKey(s: BoardKey): string {
  if (s.advanced === 'clock') return `${s.mode}|hard|${clockLength(s.minutes ?? 1)}`;
  return `${isChallenge(s.advanced) ? s.advanced : s.mode}|${s.level}|${s.length}`;
}

/** The board a score list shows: an everyday game, a challenge, or a Beat the Clock run. */
export function boardFor(mode: Mode | Challenge, level: Level, length: BoardLength): BoardKey {
  const challenge = mode === 'pin' || mode === 'colours' || mode === 'neighbours' ? mode : null;
  if (isClockLength(length)) return { mode: challenge ? 'map' : (mode as Mode), level: 'hard', length: 10, advanced: 'clock', minutes: Number(length.slice(0, -1)) as ClockMinutes };
  if (challenge) return { mode: CHALLENGE_MODE[challenge], advanced: challenge, level, length };
  return { mode: mode as Mode, level, length };
}

export function boardScores(scores: ScoreEntry[], key: BoardKey): ScoreEntry[] {
  const k = boardKey(key);
  return scores.filter((s) => boardKey(s) === k).sort((a, b) => b.score - a.score || a.date - b.date);
}

export const store = new Store();
