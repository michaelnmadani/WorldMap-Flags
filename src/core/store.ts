// Persistent game state: players, settings and high scores (saved in localStorage).
import { isPerfect } from './habits';
import { bible, ed, grownUp, keepAsTyped } from './edition';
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
  /** the keys 1 to 4 pick an answer (for people at a keyboard; it can be switched off) */
  numberKeys: boolean;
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
  /** What a grown-up has deleted, and when (see `Cleared`). */
  cleared?: Cleared;
}

/**
 * The website can be open in two tabs. A tab that saves later must not bring back what a grown-up
 * deleted in the other one, so each delete leaves a note of when it happened: everything, every
 * score, one player, or one player's progress.
 */
export interface Cleared {
  all?: number;
  scores?: number;
  players?: Record<string, number>;
  progress?: Record<string, number>;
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
    numberKeys: true,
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

// ---------------------------------------------------------------- reading a save that may be damaged
//
// A save can come back wrong: edited by hand, written by a faulty version, or changed by another
// page at the same address. One value of the wrong kind must not stop the app from opening, so
// everything read is checked, and whatever does not fit takes its default or is left out.

type Json = Record<string, unknown>;
const isRecord = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v);
const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const oneOf = <T>(allowed: readonly T[], v: unknown, otherwise: T): T => (allowed.includes(v as T) ? (v as T) : otherwise);
const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
const numbers = (v: unknown): Record<string, number> => Object.fromEntries(Object.entries(isRecord(v) ? v : {}).filter((e): e is [string, number] => isNumber(e[1])));

/** Each value keeps its place only if it is the same kind of thing as the default beside it. */
function sameKinds<T extends object>(defaults: T, saved: unknown): T {
  const out: Json = { ...(isRecord(saved) ? saved : {}) };
  for (const [k, d] of Object.entries(defaults)) {
    const v = out[k];
    const fits = Array.isArray(d) ? Array.isArray(v) : isRecord(d) ? isRecord(v) : typeof d === 'number' ? isNumber(v) : typeof v === typeof d;
    if (!fits) out[k] = d;
  }
  return out as T;
}

function soundSettings(saved: Settings, defaults: Settings): Settings {
  const s = sameKinds(defaults, saved);
  const within = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
  return {
    ...s,
    sfxVolume: within(s.sfxVolume, 0, 1),
    musicVolume: within(s.musicVolume, 0, 1),
    voiceRate: within(s.voiceRate, 0.5, 2),
    narrator: oneOf<NarratorMode>(['poppy', 'device', 'off'], s.narrator, defaults.narrator),
    autoNext: oneOf<Settings['autoNext']>([0, 3, 5, 10], s.autoNext, defaults.autoNext),
  };
}

function soundPrefs(saved: unknown): GamePrefs {
  const d = defaultPrefs();
  const p = isRecord(saved) ? saved : {};
  const advanced = oneOf<Advanced | undefined>(['continent', 'pin', 'clock', 'colours', 'neighbours'], p.advanced, undefined);
  const minutes = oneOf<ClockMinutes | undefined>(CLOCK_MINUTES, p.minutes, undefined);
  return {
    mode: oneOf<Mode>(['map', 'flag', 'finder', 'mix'], p.mode, d.mode),
    level: oneOf<Level>(['easy', 'medium', 'hard'], p.level, d.level),
    era: oneOf<Era>(['today', 'history', 'both'], p.era, d.era),
    length: oneOf<Length>([10, 20, 30, 'survival'], p.length, d.length),
    timer: oneOf<TimerSetting>([0, 20, 12, 7], p.timer, d.timer),
    region: oneOf<Region>(['world', 'Africa', 'Asia', 'Europe', 'Americas', 'Oceania'], p.region, d.region),
    ...(advanced ? { advanced } : {}),
    ...(minutes ? { minutes } : {}),
    ...(typeof p.spin === 'boolean' ? { spin: p.spin } : {}),
  };
}

function soundStats(saved: unknown): PlayerStats {
  const s = sameKinds(emptyStats(), saved) as PlayerStats & Json;
  const asked = (e: unknown): e is EntityStat => isRecord(e) && isNumber(e.s) && isNumber(e.c) && isNumber(e.r) && isNumber(e.t);
  const { perfectGames, kinds, journeys, ...rest } = s;
  return {
    ...rest,
    perEntity: Object.fromEntries(Object.entries(s.perEntity).filter((e) => asked(e[1]))),
    stamps: numbers(s.stamps),
    explored: strings(s.explored),
    continentsCorrect: strings(s.continentsCorrect),
    daysPlayed: strings(s.daysPlayed),
    ...(isNumber(perfectGames) ? { perfectGames } : {}),
    ...(isRecord(kinds) ? { kinds: numbers(kinds) } : {}),
    ...(Array.isArray(journeys) ? { journeys: strings(journeys) } : {}),
  };
}

/** A player that can be shown and played, or null for something that is not a player at all. */
function soundPlayer(saved: unknown, save: Partial<SaveData>): Player | null {
  if (!isRecord(saved) || typeof saved.id !== 'string' || !saved.id) return null;
  const { cloud, clockFreeDay, bible: bibleChoices, ...p } = saved as Json & Partial<Player>;
  const known = { id: saved.id, stickers: numbers(p.stickers) };
  return {
    ...p,
    id: saved.id,
    name: (typeof p.name === 'string' && p.name.trim()) || ed('Explorer', 'Player'),
    avatar: typeof p.avatar === 'string' ? p.avatar : '🦊',
    color: typeof p.color === 'string' ? p.color : '#ff5d8f',
    created: isNumber(p.created) ? p.created : 0,
    prefs: soundPrefs(p.prefs),
    stats: withPerfectGames(soundStats(p.stats), known, save),
    stickers: known.stickers,
    ...(isRecord(cloud) && typeof cloud.explorerId === 'string' && isNumber(cloud.adj) && isNumber(cloud.animal) && isNumber(cloud.num) ? { cloud } : {}),
    ...(typeof clockFreeDay === 'string' ? { clockFreeDay } : {}),
    ...(isRecord(bibleChoices) ? { bible: bibleChoices } : {}),
  };
}

/** A line of a scoreboard with everything a board shows. */
const soundScore = (s: unknown): boolean =>
  isRecord(s) && ['playerId', 'name', 'avatar', 'color'].every((k) => typeof s[k] === 'string') && ['score', 'correct', 'total', 'stars', 'date'].every((k) => isNumber(s[k]));

function soundCleared(saved: unknown): Cleared | undefined {
  if (!isRecord(saved)) return undefined;
  const players = numbers(saved.players);
  const progress = numbers(saved.progress);
  return {
    ...(isNumber(saved.all) ? { all: saved.all } : {}),
    ...(isNumber(saved.scores) ? { scores: saved.scores } : {}),
    ...(Object.keys(players).length ? { players } : {}),
    ...(Object.keys(progress).length ? { progress } : {}),
  };
}

class Store {
  data: SaveData;
  private storage = pickStorage();
  private listeners = new Set<() => void>();

  constructor() {
    this.data = this.load();
    this.names();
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
    this.names();
    return true;
  }

  /** The names the players typed are shown as typed in every edition (see `keepAsTyped`). */
  private names(): void {
    keepAsTyped([...this.data.players.map((p) => p.name), ...this.data.scores.map((s) => s.name), ...(this.data.bibleScores ?? []).map((s) => s.name)]);
  }

  /** Called when the player in this tab was deleted in another one (see `merge`). */
  onPlayerGone: (() => void) | null = null;

  /**
   * Saving after another tab has: its players and scores are kept, and only who is playing here is
   * ours. What a grown-up deleted over there stays deleted (see `Cleared`).
   */
  private merge(): void {
    if (!this.stale) return;
    this.stale = false;
    const theirs = this.load();
    const gone = theirs.cleared ?? {};
    const known = this.data.cleared ?? {};
    // Everything was reset over there since this tab last looked: nothing here is newer than that.
    if ((gone.all ?? 0) > (known.all ?? 0)) {
      const playing = !!this.player;
      this.data = theirs;
      if (playing) this.playerGone();
      return;
    }
    let mine = this.player;
    if (mine && gone.players?.[mine.id]) {
      mine = null;
      this.playerGone();
    }
    // Their progress was reset over there: the reset copy is the one to keep.
    const reset = mine && (gone.progress?.[mine.id] ?? 0) > (known.progress?.[mine.id] ?? 0) ? theirs.players.find((p) => p.id === mine!.id) : undefined;
    if (mine && reset) {
      Object.assign(mine, { stats: reset.stats, stickers: reset.stickers });
    }
    const me = mine;
    const players = theirs.players.map((p) => (me && p.id === me.id ? me : p));
    if (me && !players.includes(me)) players.push(me);
    // A deleted player's scores are all gone; after a reset, the ones from before it.
    const clearedAt = (s: { playerId: string }) => (gone.players?.[s.playerId] ? Infinity : Math.max(gone.scores ?? 0, gone.progress?.[s.playerId] ?? 0));
    const both = <T extends { playerId: string; date: number; score: number }>(a: T[], b: T[]): T[] => {
      const seen = new Set(a.map((s) => `${s.playerId}|${s.date}|${s.score}`));
      return [...a, ...b.filter((s) => s.date > clearedAt(s) && !seen.has(`${s.playerId}|${s.date}|${s.score}`))];
    };
    const scores = both(theirs.scores, this.data.scores);
    const bibleScores = both(theirs.bibleScores ?? [], this.data.bibleScores ?? []);
    const { bibleScores: _mine, ...here } = this.data;
    this.data = { ...theirs, ...here, players, scores, ...(bibleScores.length ? { bibleScores } : {}), ...(theirs.cleared ? { cleared: theirs.cleared } : {}) };
    if (!me) this.data.activePlayerId = null;
  }

  /** Tells the app once the save is written, so the screen that was open can finish what it was doing. */
  private playerGone(): void {
    setTimeout(() => this.onPlayerGone?.(), 0);
  }

  /** Notes a delete, for the other tabs (see `Cleared`). */
  private note(what: 'all' | 'scores'): void;
  private note(what: 'players' | 'progress', id: string): void;
  private note(what: keyof Cleared, id?: string): void {
    const now = Date.now();
    const c = (this.data.cleared ??= {});
    if (what === 'all' || what === 'scores') c[what] = now;
    else if (id) (c[what] ??= {})[id] = now;
  }

  /** The copy kept of a save that could not be read may hold names: a delete removes it too. */
  private dropCopy(): void {
    try {
      this.storage.removeItem(`${saveKey()}.broken`);
    } catch {
      /* nothing kept, then */
    }
  }

  /** Called once if progress cannot be saved (storage full, or switched off in the browser). */
  onSaveFailed: (() => void) | null = null;

  private load(): SaveData {
    let raw: string | null = null;
    // Never silently throw away what could not be read: a copy is kept for recovery.
    const keepCopy = () => {
      try {
        if (raw) this.storage.setItem(`${saveKey()}.broken`, raw);
      } catch {
        /* nothing more we can do */
      }
    };
    try {
      raw = this.storage.getItem(saveKey());
      if (!raw) return freshSave();
      const parsed: unknown = JSON.parse(raw);
      if (!isRecord(parsed)) throw new Error('not a save');
      const base = freshSave();
      let lost = false;
      // Each list keeps what is sound. (A list that is not a list at all holds nothing to keep.)
      const sound = <T>(list: unknown, check: (item: unknown) => T | null): T[] => {
        if (list === undefined) return [];
        const all = Array.isArray(list) ? list : [null];
        const kept = all.map(check).filter((x): x is T => x !== null);
        if (kept.length < all.length) lost = true;
        return kept;
      };
      const score = <T>(s: unknown): T | null => (soundScore(s) ? (s as T) : null);
      const scores = sound<ScoreEntry>(parsed.scores, score);
      const bibleScores = sound<BibleScore>(parsed.bibleScores, score);
      const players = sound<Player>(parsed.players, (p) => soundPlayer(p, { scores, bibleScores }));
      const settings = isRecord(parsed.settings) ? (parsed.settings as Partial<Settings>) : null;
      const cleared = soundCleared(parsed.cleared);
      const data: SaveData = {
        version: 1,
        players,
        activePlayerId: players.some((p) => p.id === parsed.activePlayerId) ? (parsed.activePlayerId as string) : null,
        settings: settings ? { ...soundSettings(migrateSettings(settings), base.settings), ...(bible() && settings.narrator === 'poppy' ? { narrator: 'off' as const } : {}) } : base.settings,
        ...(isRecord(parsed.settingsGrownup) ? { settingsGrownup: soundSettings(migrateGrownupSettings(parsed.settingsGrownup as Partial<Settings>), defaultGrownupSettings()) } : {}),
        scores,
        accountUnlock: typeof parsed.accountUnlock === 'string' ? parsed.accountUnlock : null,
        ...(parsed.passOwned === true ? { passOwned: true } : {}),
        ...(bibleScores.length ? { bibleScores } : {}),
        ...(cleared ? { cleared } : {}),
      };
      if (lost) keepCopy();
      return data;
    } catch {
      keepCopy();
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
    this.names();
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
      name: name.trim().slice(0, 14) || ed('Explorer', 'Player'),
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
    this.note('players', id);
    this.dropCopy();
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
    this.note('progress', id);
    this.save();
  }

  resetScores(): void {
    this.refresh();
    this.data.scores = [];
    delete this.data.bibleScores;
    this.note('scores');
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
    this.note('all');
    this.dropCopy();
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
