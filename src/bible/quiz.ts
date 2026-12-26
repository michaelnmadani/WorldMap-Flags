// The Bible edition's quiz: decides what to ask, builds fair choices and keeps score.
// It knows nothing of the screen, so it can be tested on its own.
//
// Four kinds of question:
//   place    a place glows on the map: which one is it?
//   finder   a place is named: which of the lettered pins is it?
//   story    something the Bible tells of: where did it happen?
//   journey  a route draws itself: which journey is it, or where did it go next?
import { MAX_SURVIVAL_QUESTIONS, SURVIVAL_LIVES, pointsFor, shuffle, starsFor } from '../core/quiz';
import type { EntityStat } from '../core/store';
import { kmBetween, spanToHold } from './geo';
import { journeysFor, stopsOf } from './journeys';
import { JOURNEY_VERSES, PLACE_VERSES } from './data/verse-choice';
import { KIND_NAME, PLACES, factsFor, inTestament, onMap, placesFor, spanFor } from './places';
import type { BiblePrefs, BLevel, BMode, BRegion, Journey, Place, PlaceFact, PlaceKind, Tier } from './types';

export type BKind = Exclude<BMode, 'mix'>;

export interface BChoice {
  /** A place id, a journey id, or (for a stop on a journey) 's:' and the stop's name. */
  id: string;
  label: string;
  /** Its full name, for after the answer, when `label` had to leave out a place that gives the answer away. */
  full?: string;
  /** A small second line: who made a journey. */
  sub?: string;
  ll?: [number, number];
  place?: Place;
}

export interface BQuestion {
  kind: BKind;
  number: number;
  prompt: string;
  /** Every choice including the right one, already shuffled. */
  choices: BChoice[];
  /** The id of the right choice. */
  answer: string;
  /** What the answer counts under in a player's progress: a place id, or 'j:' and a journey id. */
  key: string;
  place?: Place;
  /** 'story': the line the question was made from. */
  fact?: PlaceFact;
  journey?: Journey;
  /** 'journey': name the whole journey, or its next stop. */
  form?: 'who' | 'next';
  /** 'next': the stop to be named. The stops before it are on the map. */
  stop?: number;
  /** 'place' and 'finder': how much ground the map shows, in km across its shorter side. */
  spanKm?: number;
}

export interface BAnswerResult {
  correct: boolean;
  timedOut: boolean;
  points: number;
  streak: number;
  lives: number;
  gameOver: boolean;
}

export interface BRecord {
  kind: BKind;
  key: string;
  prompt: string;
  /** The right answer and what was picked, as they were shown. */
  answer: string;
  picked: string | null;
  correct: boolean;
  timeMs: number;
  points: number;
  /** Where the Bible tells of it. */
  ref?: string;
}

// ---------------------------------------------------------------- what a game can ask

const MAX_TIER: Record<BLevel, Tier> = { easy: 1, medium: 2, hard: 3 };
/** Easy shows three choices, the other levels four. */
export const B_CHOICES: Record<BLevel, number> = { easy: 3, medium: 4, hard: 4 };
/** Places that are a point on the map, and so can carry a pin. */
const POINT_KINDS: ReadonlySet<PlaceKind> = new Set<PlaceKind>(['city', 'mountain', 'island']);
/** A part of the map is offered for a testament only when it has this many places to ask about. */
export const MIN_REGION_PLACES = 8;
/**
 * 'place': how far a wrong answer must lie from the right one, as a share of the ground the map
 * shows. Closer than that and the two could not be told apart by eye.
 */
const PLACE_GAP: Record<BLevel, number> = { easy: 0.15, medium: 0.08, hard: 0.05 };
/** 'finder': the least distance between two pins, as a share of the ground the map shows. */
const PIN_GAP = 0.12;
const MIN_PIN_SPAN = 70;
/** When a kind of place has too few of its own for wrong answers, these are the next best. */
const KIN: Record<PlaceKind, PlaceKind[]> = {
  city: ['mountain'],
  mountain: ['city'],
  water: ['region'],
  region: ['island', 'water'],
  island: ['region'],
};

type Cfg = Pick<BiblePrefs, 'testament' | 'region' | 'level'>;

/** Places a game can light up on the map. */
export function mapPlaces(cfg: Pick<Cfg, 'testament' | 'region'>): Place[] {
  return placesFor(cfg.testament, cfg.region).filter(onMap);
}

/** Places a game can ask to be found among pins. */
export function finderPlaces(cfg: Pick<Cfg, 'testament' | 'region'>): Place[] {
  return mapPlaces(cfg).filter((p) => POINT_KINDS.has(p.kind));
}

export interface StoryItem {
  place: Place;
  fact: PlaceFact;
}

/** "Where did it happen?" questions a game can ask. */
export function storyItems(cfg: Pick<Cfg, 'testament' | 'region'>): StoryItem[] {
  const out: StoryItem[] = [];
  for (const place of placesFor(cfg.testament, cfg.region)) {
    for (const fact of place.facts) if (fact.q && (cfg.testament === 'both' || fact.t === cfg.testament)) out.push({ place, fact });
  }
  return out;
}

/**
 * The stops of a journey that can be asked for: places in the list, reached from somewhere else. Not
 * where the stop before already says the name ("where next after The Damascus road?").
 */
export function askableStops(j: Journey): number[] {
  const stops = stopsOf(j);
  const out: number[] = [];
  for (let i = 1; i < stops.length; i++) {
    const s = stops[i];
    if (s.place && s.place.name === s.name && !stops[i - 1].name.includes(s.name)) out.push(i);
  }
  return out;
}

/** The parts of the map with enough places to play in, for a choice of testament. */
export function regionsFor(testament: Cfg['testament']): BRegion[] {
  const all: BRegion[] = ['holyland', 'egypt', 'east', 'north', 'west'];
  return all.filter((region) => mapPlaces({ testament, region }).length >= MIN_REGION_PLACES);
}

/** The items at a level; when that is not enough for the game, the next level's are added to make it up. */
function leveled<T>(items: T[], tierOf: (x: T) => Tier, level: BLevel, need: number, rng: () => number): T[] {
  const out = items.filter((x) => tierOf(x) <= MAX_TIER[level]);
  for (let t = MAX_TIER[level] + 1; t <= 3 && out.length < need; t++) {
    out.push(...shuffle(items.filter((x) => tierOf(x) === t), rng).slice(0, need - out.length));
  }
  return out;
}

/** How much there is to ask about at a level, for the line on the set-up screen. */
export function poolCounts(cfg: Cfg): { places: number; finder: number; stories: number; journeys: number } {
  const max = MAX_TIER[cfg.level];
  return {
    places: mapPlaces(cfg).filter((p) => p.tier <= max).length,
    finder: finderPlaces(cfg).filter((p) => p.tier <= max).length,
    stories: storyItems(cfg).filter((s) => (s.fact.tier ?? s.place.tier) <= max).length,
    journeys: journeysFor(cfg.testament).filter((j) => j.tier <= max).length,
  };
}

/** The kinds of question a game is made of. Journeys cross the whole map, so a game kept to one part has none. */
export function kindsFor(cfg: Pick<BiblePrefs, 'mode' | 'region'>): BKind[] {
  if (cfg.mode !== 'mix') return [cfg.mode];
  return cfg.region === 'all' ? ['place', 'finder', 'story', 'journey'] : ['place', 'finder', 'story'];
}

interface Item {
  kind: BKind;
  /** What it is about, for keeping the same subject from coming up twice running. */
  subject: string;
  /** The entry in the player's progress it counts under. */
  key: string;
  place?: Place;
  fact?: PlaceFact;
  journey?: Journey;
  form?: 'who' | 'next';
  stop?: number;
}

export interface BibleQuizOptions {
  /** How the player has done on each place and journey so far, to bring back what was missed. */
  stats?: Record<string, EntityStat>;
  lifelines?: boolean;
  rng?: () => number;
}

export class BibleQuiz {
  readonly cfg: BiblePrefs;
  readonly survival: boolean;
  readonly total: number;
  asked = 0;
  correct = 0;
  score = 0;
  streak = 0;
  bestStreak = 0;
  lives: number;
  records: BRecord[] = [];
  current: BQuestion | null = null;
  fiftyLeft: number;
  hintLeft: number;
  usedFifty = false;
  usedHint = false;

  private rng: () => number;
  private stats: Record<string, EntityStat>;
  private kinds: BKind[];
  private queues = new Map<BKind, Item[]>();
  private plan: BKind[] = [];
  private recent: string[] = [];
  private answered = true;

  constructor(cfg: BiblePrefs, opts: BibleQuizOptions = {}) {
    this.cfg = cfg;
    this.rng = opts.rng ?? Math.random;
    this.stats = opts.stats ?? {};
    this.survival = cfg.length === 'survival';
    this.total = cfg.length === 'survival' ? MAX_SURVIVAL_QUESTIONS : cfg.length;
    this.lives = this.survival ? SURVIVAL_LIVES : Infinity;
    const lifelines = opts.lifelines ?? true;
    this.fiftyLeft = lifelines ? (this.survival ? 2 : 1) : 0;
    this.hintLeft = lifelines ? (this.survival ? 3 : 2) : 0;
    this.kinds = kindsFor(cfg);
  }

  get isOver(): boolean {
    return this.asked >= this.total || this.lives <= 0;
  }

  get stars(): number {
    return starsFor(this.correct, this.records.length, this.survival);
  }

  // -------------------------------------------------------------- picking what to ask

  /** How many questions of a kind a game of this length needs, so easy games stay with the best-known places. */
  private need(kind: BKind): number {
    const length = this.survival ? 20 : this.total;
    return Math.max(4, Math.ceil(length / this.kinds.length) + (this.kinds.length > 1 ? 1 : 0)) * (kind === 'journey' ? 0.5 : 1);
  }

  private weight(key: string): number {
    const st = this.stats[key];
    if (!st || !st.s) return 1.5;
    if (st.r === 0) return 1.8;
    if (st.r >= 3) return 0.6;
    return 1;
  }

  /** A shuffle that leans towards what the player has not seen yet or got wrong last time. */
  private order<T extends { key: string }>(items: T[]): T[] {
    return items
      .map((it) => ({ it, k: Math.pow(Math.max(this.rng(), 1e-9), 1 / this.weight(it.key)) }))
      .sort((a, b) => b.k - a.k)
      .map((x) => x.it);
  }

  private fill(kind: BKind): Item[] {
    const { level } = this.cfg;
    const need = this.need(kind);
    if (kind === 'place') {
      return this.order(leveled(mapPlaces(this.cfg), (p) => p.tier, level, need, this.rng).map((place): Item => ({ kind, subject: place.id, key: place.id, place })));
    }
    if (kind === 'finder') {
      return this.order(leveled(finderPlaces(this.cfg), (p) => p.tier, level, need, this.rng).map((place): Item => ({ kind, subject: place.id, key: place.id, place })));
    }
    if (kind === 'story') {
      return this.order(
        leveled(storyItems(this.cfg), (s) => s.fact.tier ?? s.place.tier, level, need, this.rng).map((s): Item => ({ kind, subject: s.place.id, key: s.place.id, place: s.place, fact: s.fact })),
      );
    }
    const journeys = leveled(journeysFor(this.cfg.testament), (j) => j.tier, level, Math.max(4, need), this.rng);
    const who = this.order(journeys.map((journey): Item => ({ kind, subject: journey.id, key: `j:${journey.id}`, journey, form: 'who' })));
    const next = shuffle(
      journeys.flatMap((journey) => askableStops(journey).map((stop): Item => ({ kind, subject: journey.id, key: `j:${journey.id}`, journey, form: 'next', stop }))),
      this.rng,
    );
    // One "which journey?" to two "where next?", until one kind runs out.
    const out: Item[] = [];
    while (who.length || next.length) {
      if (who.length) out.push(who.shift()!);
      out.push(...next.splice(0, 2));
    }
    return out;
  }

  private draw(kind: BKind): Item | null {
    let q = this.queues.get(kind);
    if (!q || !q.length) {
      q = this.fill(kind);
      this.queues.set(kind, q);
    }
    if (!q.length) return null;
    // Not the same place or journey as one of the last few questions, if there is anything else.
    let i = q.findIndex((it) => !this.recent.includes(it.subject));
    if (i < 0) i = 0;
    return q.splice(i, 1)[0];
  }

  /** The kind of the next question: in a mixed game, each ten questions hold every kind in a set share. */
  private nextKind(): BKind {
    if (this.kinds.length === 1) return this.kinds[0];
    if (!this.plan.length) {
      const block: BKind[] = this.kinds.includes('journey')
        ? ['place', 'place', 'place', 'finder', 'finder', 'story', 'story', 'story', 'journey', 'journey']
        : ['place', 'place', 'place', 'place', 'finder', 'finder', 'finder', 'story', 'story', 'story'];
      this.plan = shuffle(block, this.rng);
    }
    return this.plan.shift()!;
  }

  next(): BQuestion | null {
    if (this.isOver) return null;
    const first = this.nextKind();
    // If a kind has nothing left to ask (a very small part of the map), another kind steps in.
    const order = [first, ...this.kinds.filter((k) => k !== first)];
    let q: BQuestion | null = null;
    for (const kind of order) {
      for (let tries = 0; tries < 8 && !q; tries++) {
        const item = this.draw(kind);
        if (!item) break;
        q = this.build(item);
        if (q) {
          this.recent.push(item.subject);
          if (this.recent.length > 3) this.recent.shift();
        }
      }
      if (q) break;
    }
    if (!q) return null;
    this.asked++;
    q.number = this.asked;
    this.current = q;
    this.usedFifty = false;
    this.usedHint = false;
    this.answered = false;
    return q;
  }

  // -------------------------------------------------------------- building the choices

  private get count(): number {
    return B_CHOICES[this.cfg.level];
  }

  /**
   * Wrong answers for a place: the same kind of place first (a mountain among mountains), then
   * from the chosen testament. Easy games lean on well-known names from anywhere; hard games on
   * places in the same part of the map. `minKm` keeps out places too close to tell apart.
   */
  private rivals(answer: Place, n: number, o: { minKm: number; mapOnly: boolean }): Place[] {
    const { level, testament } = this.cfg;
    const reach = spanFor(answer) * 4;
    const scored: Array<{ c: Place; s: number }> = [];
    for (const c of PLACES) {
      if (c.id === answer.id || c.name === answer.name) continue;
      if (o.mapOnly && !onMap(c)) continue;
      // A spot inside the answer (or the place the answer is inside) would be right too.
      if (c.at === answer.id || answer.at === c.id) continue;
      const d = kmBetween(c.ll, answer.ll);
      if (d < o.minKm) continue;
      // One lying within the other's bounds: Goshen is in Egypt.
      if (d < Math.max(answer.radius ?? 0, c.radius ?? 0)) continue;
      let s = this.rng();
      if (c.kind === answer.kind) s += 4;
      else if (KIN[answer.kind].includes(c.kind)) s += 2;
      if (inTestament(c, testament)) s += 1.5;
      if (level === 'easy') s += c.tier === 1 ? 1.2 : c.tier === 2 ? 0.6 : 0;
      else if (level === 'medium') s += (c.region === answer.region ? 0.8 : 0) + (c.tier <= 2 ? 0.4 : 0);
      else s += (c.region === answer.region ? 1.2 : 0) + 0.8 * (1 - Math.min(1, d / reach));
      scored.push({ c, s });
    }
    return scored
      .sort((a, b) => b.s - a.s)
      .slice(0, n)
      .map((x) => x.c);
  }

  private placeChoice(p: Place): BChoice {
    return { id: p.id, label: p.name, ll: p.ll, place: p };
  }

  private build(item: Item): BQuestion | null {
    if (item.kind === 'place') return this.buildPlace(item.place!, item.key);
    if (item.kind === 'finder') return this.buildFinder(item.place!, item.key);
    if (item.kind === 'story') return this.buildStory(item.place!, item.fact!, item.key);
    return item.form === 'next' ? this.buildNext(item.journey!, item.stop!, item.key) : this.buildWho(item.journey!, item.key);
  }

  private buildPlace(place: Place, key: string): BQuestion | null {
    const spanKm = spanFor(place);
    const others = this.rivals(place, this.count - 1, { minKm: spanKm * PLACE_GAP[this.cfg.level], mapOnly: true });
    if (others.length < this.count - 1) return null;
    return {
      kind: 'place',
      number: 0,
      prompt: 'Which place is highlighted?',
      choices: shuffle([place, ...others], this.rng).map((p) => this.placeChoice(p)),
      answer: place.id,
      key,
      place,
      spanKm,
    };
  }

  /**
   * Pins to choose between. Every pin must stand clear of every other on the map that holds
   * them all: easy games spread them wide, hard games pick the nearest places that still fit.
   */
  private buildFinder(place: Place, key: string): BQuestion | null {
    const { level, testament } = this.cfg;
    const reach = spanFor(place) * 3;
    const pool = PLACES.filter((c) => c.id !== place.id && c.name !== place.name && onMap(c) && POINT_KINDS.has(c.kind))
      .map((c) => {
        const d = kmBetween(c.ll, place.ll);
        let s = this.rng();
        if (c.kind === place.kind) s += 1;
        if (inTestament(c, testament)) s += 1.5;
        if (level === 'easy') s += (c.tier === 1 ? 1.5 : c.tier === 2 ? 0.7 : 0) + (c.region === place.region ? 0.5 : 0);
        else if (level === 'medium') s += (c.region === place.region ? 1.5 : 0) + (c.tier <= 2 ? 0.4 : 0);
        else s += (c.region === place.region ? 1 : 0) + 2.5 * (1 - Math.min(1, d / reach));
        return { c, s };
      })
      .sort((a, b) => b.s - a.s)
      .map((x) => x.c);
    const chosen: Place[] = [place];
    const clear = (list: Place[]) => {
      const gap = PIN_GAP * spanToHold(list.map((p) => p.ll), MIN_PIN_SPAN);
      for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) if (kmBetween(list[i].ll, list[j].ll) < gap) return false;
      return true;
    };
    for (const c of pool) {
      if (chosen.length >= this.count) break;
      if (clear([...chosen, c])) chosen.push(c);
    }
    if (chosen.length < this.count) return null;
    return {
      kind: 'finder',
      number: 0,
      prompt: `Where is ${place.name}?`,
      choices: shuffle(chosen, this.rng).map((p) => this.placeChoice(p)),
      answer: place.id,
      key,
      place,
      spanKm: spanToHold(chosen.map((p) => p.ll), MIN_PIN_SPAN),
    };
  }

  private buildStory(place: Place, fact: PlaceFact, key: string): BQuestion | null {
    const others = this.rivals(place, this.count - 1, { minKm: 0, mapOnly: false });
    if (others.length < this.count - 1) return null;
    return {
      kind: 'story',
      number: 0,
      prompt: fact.q!,
      choices: shuffle([place, ...others], this.rng).map((p) => this.placeChoice(p)),
      answer: place.id,
      key,
      place,
      fact,
    };
  }

  private buildWho(journey: Journey, key: string): BQuestion | null {
    const { level, testament } = this.cfg;
    const others = journeysFor(testament)
      .filter((j) => j.id !== journey.id)
      .map((j) => {
        let s = this.rng();
        if (level === 'easy') s += (j.group !== journey.group ? 1 : 0) + (j.tier === 1 ? 0.8 : 0);
        else if (level === 'hard') s += j.group === journey.group ? 1.5 : 0;
        return { j, s };
      })
      .sort((a, b) => b.s - a.s)
      .slice(0, this.count - 1)
      .map((x) => x.j);
    if (others.length < this.count - 1) return null;
    return {
      kind: 'journey',
      number: 0,
      prompt: 'Which journey is this?',
      choices: shuffle([journey, ...others], this.rng).map((j) => ({ id: j.id, label: quizName(j), full: j.title, sub: j.who })),
      answer: journey.id,
      key,
      journey,
      form: 'who',
    };
  }

  private buildNext(journey: Journey, stop: number, key: string): BQuestion | null {
    const stops = stopsOf(journey);
    const target = stops[stop];
    const before = stops[stop - 1];
    if (!target?.place || !before) return null;
    const { level, testament } = this.cfg;
    const used = new Set(stops.map((s) => s.name));
    const leg = Math.max(40, kmBetween(before.ll, target.ll));
    const names = new Map<string, { label: string; ll: [number, number]; place?: Place; s: number }>();
    // Places near the way, which the journey never came to.
    for (const c of PLACES) {
      if (used.has(c.name) || !onMap(c)) continue;
      if (c.kind !== target.place.kind && !KIN[target.place.kind].includes(c.kind)) continue;
      const d = kmBetween(c.ll, target.ll);
      if (d < leg * 0.08) continue;
      const s = this.rng() + (c.kind === target.place.kind ? 1 : 0) + (inTestament(c, testament) ? 1 : 0) + 2 * (1 - Math.min(1, d / (leg * 6))) + (level === 'easy' && c.tier <= 2 ? 0.6 : 0);
      names.set(c.name, { label: c.name, ll: c.ll, place: c, s });
    }
    // Hard games also offer stops that come later on the same journey: the order has to be known.
    if (level === 'hard') {
      let later = 0;
      for (let i = stop + 1; i < stops.length && later < 2; i++) {
        const s = stops[i];
        if (s.name === target.name || s.name === before.name || !s.place || s.place.name !== s.name) continue;
        if (stops.slice(0, stop).some((x) => x.name === s.name)) continue;
        // Not a place that also comes straight after this stop's place somewhere on the journey
        // (the Nativity goes from Bethlehem to Jerusalem, and later from Bethlehem to Egypt).
        if (stops.some((x, k) => k > 0 && x.name === s.name && stops[k - 1].name === before.name)) continue;
        names.set(s.name, { label: s.name, ll: s.ll, place: s.place, s: 5 + this.rng() });
        later++;
      }
    }
    const others = [...names.values()].sort((a, b) => b.s - a.s).slice(0, this.count - 1);
    if (others.length < this.count - 1) return null;
    const choices: BChoice[] = [
      { id: `s:${target.name}`, label: target.name, ll: target.ll, place: target.place },
      ...others.map((o) => ({ id: `s:${o.label}`, label: o.label, ll: o.ll, place: o.place })),
    ];
    return {
      kind: 'journey',
      number: 0,
      prompt: `${quizName(journey)}: where next after ${before.name}?`,
      choices: shuffle(choices, this.rng),
      answer: `s:${target.name}`,
      key,
      journey,
      form: 'next',
      stop,
      place: target.place,
    };
  }

  // -------------------------------------------------------------- lifelines

  /** Takes away half of the wrong answers. Returns the ids that went. */
  useFifty(): string[] {
    const q = this.current;
    if (!q || this.answered || this.fiftyLeft <= 0 || this.usedFifty) return [];
    this.fiftyLeft--;
    this.usedFifty = true;
    const wrong = shuffle(q.choices.filter((c) => c.id !== q.answer), this.rng);
    return wrong.slice(0, Math.max(1, Math.floor(wrong.length / 2))).map((c) => c.id);
  }

  /** A clue to the answer, or null when there are none left. */
  useHint(): string | null {
    const q = this.current;
    if (!q || this.answered || this.hintLeft <= 0 || this.usedHint) return null;
    this.hintLeft--;
    this.usedHint = true;
    return hintFor(q);
  }

  // -------------------------------------------------------------- answering

  answer(pickedId: string | null, timeMs: number, timeLimitMs: number): BAnswerResult {
    const q = this.current;
    if (!q || this.answered) return { correct: false, timedOut: false, points: 0, streak: this.streak, lives: this.lives, gameOver: this.isOver };
    this.answered = true;
    const correct = pickedId === q.answer;
    let points = 0;
    if (correct) {
      this.streak++;
      this.correct++;
      this.bestStreak = Math.max(this.bestStreak, this.streak);
      points = pointsFor({ level: this.cfg.level, streak: this.streak, timeMs, timeLimitMs, usedFifty: this.usedFifty, usedHint: this.usedHint });
      this.score += points;
    } else {
      this.streak = 0;
      if (this.survival) this.lives--;
    }
    const label = (id: string | null) => {
      const c = id ? q.choices.find((x) => x.id === id) : undefined;
      return c ? c.full ?? c.label : null;
    };
    this.records.push({
      kind: q.kind,
      key: q.key,
      prompt: q.prompt,
      answer: label(q.answer) ?? '',
      picked: label(pickedId),
      correct,
      timeMs,
      points,
      ref: q.fact?.ref ?? (q.kind === 'journey' ? (q.form === 'next' ? stopsOf(q.journey!)[q.stop!].ref ?? q.journey!.ref : q.journey!.ref) : undefined),
    });
    return { correct, timedOut: pickedId === null, points, streak: this.streak, lives: this.lives, gameOver: this.isOver };
  }
}

/** What a question calls a journey: never by a place its route goes to. */
export const quizName = (j: Journey): string => j.ask ?? j.title;

export interface Lesson {
  text: string;
  /** The passage. */
  ref: string;
  /** The verse of it that says it best (its words are in data/verses.ts). */
  verse: string;
}

/**
 * Whether a scripture reference says the answer by its own name: Ephesians for Ephesus, Ruth 1-4 for
 * the journey of Ruth and Naomi. (Find the Place names its place in the question, so nothing is given away.)
 */
export function givesAway(q: BQuestion, ref: string): boolean {
  if (q.kind === 'finder') return false;
  const right = q.choices.find((c) => c.id === q.answer)!;
  const said = [right.label, right.full, right.sub, right.place?.aka].filter(Boolean).join(' ');
  return (ref.match(/[A-Za-z]{3,}/g) ?? []).some((book) => new RegExp(`\\b${book.replace(/i?ans$/, '')}`, 'i').test(said));
}

/**
 * What to tell about a question: what happened there, and where it is written. A place with several
 * stories takes `turn` about. With `guarded`, one whose reference does not give the answer away, if there is one.
 */
export function lessonFor(q: BQuestion, testament: BiblePrefs['testament'], turn: number, guarded = false): Lesson | null {
  const ofPlace = (p: Place, f: PlaceFact): Lesson => ({ text: f.text, ref: f.ref, verse: PLACE_VERSES[p.id][p.facts.indexOf(f)] });
  if (q.kind === 'story' && q.fact && q.place) return ofPlace(q.place, q.fact);
  if (q.kind === 'journey' && q.journey) {
    if (q.form === 'who') return { text: q.journey.summary, ref: q.journey.ref, verse: JOURNEY_VERSES[q.journey.id][0] };
    const s = stopsOf(q.journey)[q.stop!];
    return { text: s.text, ref: s.ref ?? q.journey.ref, verse: JOURNEY_VERSES[q.journey.id][q.stop! + 1] };
  }
  if (!q.place) return null;
  const own = factsFor(q.place, testament);
  const all = own.length ? own : q.place.facts;
  const quiet = guarded ? all.filter((f) => !givesAway(q, f.ref)) : all;
  const list = quiet.length ? quiet : all;
  const f = list[turn % Math.max(1, list.length)];
  return f ? ofPlace(q.place, f) : null;
}

/** A clue that narrows the answer down without giving it. */
export function hintFor(q: BQuestion): string {
  if (q.kind === 'journey') {
    const stops = stopsOf(q.journey!);
    if (q.form === 'next') {
      const km = kmBetween(stops[q.stop! - 1].ll, stops[q.stop!].ll);
      // Both measures, as on the map's scale bar.
      return `It is about ${roundKm(km)} km (${roundKm(km * 0.621371)} miles) from ${stops[q.stop! - 1].name}.`;
    }
    return `It begins at ${stops[0].name}.`;
  }
  const p = q.place!;
  if (q.kind === 'place') {
    // Something the Bible tells of it, when that can be said without the name.
    const names = [p.name, ...(p.aka ? p.aka.split(',') : [])].map((n) => n.trim().toLowerCase());
    const clue = p.facts.find((f) => !names.some((n) => f.text.toLowerCase().includes(n.replace(/^(the|mount|river) /, ''))));
    if (clue) return clue.text;
  }
  // What kind of place it is and where it lay, said as the other clues are: in sentences.
  const kind = KIND_NAME[p.kind].toLowerCase();
  return `It is ${/^[aeiou]/.test(kind) ? 'an' : 'a'} ${kind}. Where: ${p.area}${p.today ? `, today ${p.today}` : ''}.`;
}

/** A round number for a distance (km or miles): to the nearest 5, 10 or 50. */
function roundKm(km: number): number {
  const step = km < 100 ? 5 : km < 400 ? 10 : 50;
  return Math.max(step, Math.round(km / step) * step);
}
