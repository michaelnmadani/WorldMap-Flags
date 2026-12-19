// Quiz engine: picks questions, builds multiple-choice options and keeps score.
import { FLAG_LOOKALIKES } from '../data/lookalikes';
import { nearlyNeighbours, neighboursOf } from '../data/neighbours';
import { COLOUR_GAP, colourGap, flagColours } from './colours';
import { ALL, BY_CODE, MODERN, conflicts, inEra, inRegion, questionPool, supports, tierWeight, type Entity } from './entities';
import type { EntityStat, GamePrefs, Level } from './store';

/**
 * 'colours': Flag Colours, a flag shown only as how much of each colour it has.
 * 'neighbour': Neighbours, where the answer shares a border with the country in `about`.
 */
export type QKind = 'map' | 'flag' | 'finder' | 'pin' | 'colours' | 'neighbour';

export interface Question {
  kind: QKind;
  answer: Entity;
  /** All options including the answer, already shuffled. */
  choices: Entity[];
  number: number;
  /** Pin Drop: where the pin landed and how far it is from the middle of the answer. */
  pin?: { point: [number, number]; km: number };
  /** Neighbours: the country shown on the map. The answer is one of its neighbours. */
  about?: Entity;
}

export interface AnswerResult {
  correct: boolean;
  timedOut: boolean;
  points: number;
  streak: number;
  lives: number;
  gameOver: boolean;
}

export interface AnswerRecord {
  kind: QKind;
  answer: string;
  picked: string | null;
  correct: boolean;
  timeMs: number;
  points: number;
  /** Neighbours: the country the question was about. */
  about?: string;
}

export interface GeoLookup {
  point(e: Entity): [number, number] | undefined;
  /** Rough size of the place: the angle from its middle to its edge, in radians. */
  radius?(e: Entity): number | undefined;
}

export const EARTH_KM = 6371;
/**
 * Pin Drop: how far from the mystery country the pin may land, in km. Never further than
 * 6,000 km, so the whole distance ring fits on the side of the globe facing the player.
 */
export const PIN_RANGE: Record<Level, [number, number]> = { easy: [1000, 5000], medium: [700, 5500], hard: [400, 6000] };
/** The pin stays out of the polar ice, where there is nothing to see on the globe. */
export const PIN_MAX_LAT = 65;

/** Distances as they are shown: 2,437 km reads as 2,450 km. */
export function roundDistance(n: number): number {
  const step = n < 1000 ? 10 : n < 3000 ? 50 : 100;
  return Math.round(n / step) * step;
}

export const CHOICES: Record<Level, number> = { easy: 3, medium: 4, hard: 4 };
export const LEVEL_MULT: Record<Level, number> = { easy: 1, medium: 1.5, hard: 2 };
export const SURVIVAL_LIVES = 3;
export const MAX_SURVIVAL_QUESTIONS = 150;
/**
 * Beat the Clock: the most questions a run may hold. The game waits at least 0.45 s between
 * questions, so nobody gets near it; the world scoreboard refuses runs with more answers.
 * (5 minutes x 100 answers x 400 points = 200,000, the most a score can be.)
 */
export const CLOCK_MAX_PER_MINUTE = 100;
/** Beat the Clock stars: right answers per minute for one, two and three stars. */
export const CLOCK_STARS_PER_MINUTE = [5, 10, 15] as const;

const LOOKALIKE_INDEX = new Map<string, Set<string>>();
for (const group of FLAG_LOOKALIKES) {
  for (const code of group) {
    if (!LOOKALIKE_INDEX.has(code)) LOOKALIKE_INDEX.set(code, new Set());
    for (const other of group) if (other !== code) LOOKALIKE_INDEX.get(code)!.add(other);
  }
}

export function lookalikes(code: string): Entity[] {
  return [...(LOOKALIKE_INDEX.get(code) ?? [])].map((c) => BY_CODE.get(c)).filter((e): e is Entity => !!e);
}

/** Great-circle distance in radians. */
function distance(a: [number, number], b: [number, number]): number {
  const toRad = Math.PI / 180;
  const [l1, p1] = [a[0] * toRad, a[1] * toRad];
  const [l2, p2] = [b[0] * toRad, b[1] * toRad];
  const s = Math.sin((p2 - p1) / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin((l2 - l1) / 2) ** 2;
  return 2 * Math.asin(Math.min(1, Math.sqrt(s)));
}

/** Great-circle distance in km. */
export function distanceKm(a: [number, number], b: [number, number]): number {
  return distance(a, b) * EARTH_KM;
}

/** The point reached by travelling `km` from `from` on a compass bearing (degrees, 0 = north). */
export function destination(from: [number, number], bearing: number, km: number): [number, number] {
  const toRad = Math.PI / 180;
  const d = km / EARTH_KM;
  const b = bearing * toRad;
  const l1 = from[0] * toRad;
  const p1 = from[1] * toRad;
  const p2 = Math.asin(Math.sin(p1) * Math.cos(d) + Math.cos(p1) * Math.sin(d) * Math.cos(b));
  const l2 = l1 + Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(p1), Math.cos(d) - Math.sin(p1) * Math.sin(p2));
  const lon = ((((l2 / toRad + 180) % 360) + 360) % 360) - 180;
  return [lon, p2 / toRad];
}

export function shuffle<T>(arr: T[], rng: () => number = Math.random): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Mulberry32: small seeded RNG (used by tests). */
export function seededRng(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export function starsFor(correct: number, total: number, survival: boolean, minutes = 0): number {
  if (minutes > 0) return CLOCK_STARS_PER_MINUTE.filter((n) => correct >= n * minutes).length;
  if (survival) return correct >= 20 ? 3 : correct >= 10 ? 2 : correct >= 4 ? 1 : 0;
  if (total === 0) return 0;
  const pct = correct / total;
  return pct >= 0.9 ? 3 : pct >= 0.7 ? 2 : pct >= 0.4 ? 1 : 0;
}

export function pointsFor(opts: {
  level: Level;
  streak: number;
  timeMs: number;
  timeLimitMs: number;
  usedFifty: boolean;
  usedHint: boolean;
}): number {
  let p = 100;
  if (opts.timeLimitMs > 0) {
    const left = Math.max(0, Math.min(1, 1 - opts.timeMs / opts.timeLimitMs));
    p += Math.round(50 * left);
  }
  p += 10 * Math.min(Math.max(opts.streak - 1, 0), 10);
  if (opts.usedFifty) p *= 0.5;
  if (opts.usedHint) p *= 0.75;
  return Math.max(5, Math.round((p * LEVEL_MULT[opts.level]) / 5) * 5);
}

export class QuizEngine {
  readonly cfg: GamePrefs;
  readonly pool: Entity[];
  readonly survival: boolean;
  /** Beat the Clock: no question limit and no lifelines; the game screen stops it when time is up. */
  readonly clock: boolean;
  readonly total: number;
  readonly choiceCount: number;
  score = 0;
  streak = 0;
  bestStreak = 0;
  correct = 0;
  lives: number;
  asked = 0;
  records: AnswerRecord[] = [];
  current: Question | null = null;
  fiftyLeft: number;
  hintLeft: number;
  usedFifty = false;
  usedHint = false;

  private bag: Entity[] = [];
  private rng: () => number;
  private geo: GeoLookup;
  private stats: Record<string, EntityStat>;
  private lastCode = '';
  private lastAnswer = '';

  constructor(
    cfg: GamePrefs,
    opts: { geo: GeoLookup; stats?: Record<string, EntityStat>; rng?: () => number; lifelines?: boolean },
  ) {
    this.cfg = cfg;
    this.rng = opts.rng ?? Math.random;
    this.geo = opts.geo;
    this.stats = opts.stats ?? {};
    this.clock = cfg.advanced === 'clock';
    this.survival = !this.clock && cfg.length === 'survival';
    this.total = this.clock ? CLOCK_MAX_PER_MINUTE * (cfg.minutes ?? 1) : cfg.length === 'survival' ? MAX_SURVIVAL_QUESTIONS : cfg.length;
    this.lives = this.survival ? SURVIVAL_LIVES : Infinity;
    this.choiceCount = CHOICES[cfg.level];
    const pin = cfg.advanced === 'pin';
    const colours = cfg.advanced === 'colours';
    const neighbours = cfg.advanced === 'neighbours';
    const kinds: ('map' | 'flag')[] = colours ? ['flag'] : pin || neighbours || cfg.mode === 'map' ? ['map'] : cfg.mode === 'mix' ? ['map', 'flag'] : ['flag'];
    // Pin Drop: the same countries as an everyday game at this level, anywhere in the world.
    // Flag Colours and Neighbours are about today's countries only.
    const era = colours || neighbours ? 'today' : cfg.era;
    let pool = questionPool({ era, level: cfg.level, region: pin ? 'world' : cfg.region, kinds });
    if (colours) pool = pool.filter((e) => flagColours(e.code).length > 0);
    if (neighbours) {
      // Only countries that have a neighbour can be asked about (no islands).
      const bordered = (e: Entity) => supports(e, 'map') && this.neighbours(e).length > 0;
      pool = pool.filter(bordered);
      if (pool.length < 6) pool = MODERN.filter((e) => bordered(e) && inRegion(e, cfg.region));
      if (pool.length < 6) pool = MODERN.filter(bordered);
    }
    this.pool = pool;
    const lifelines = (opts.lifelines ?? true) && !this.clock;
    this.fiftyLeft = lifelines ? (this.survival ? 2 : 1) : 0;
    this.hintLeft = lifelines ? (this.survival ? 3 : 2) : 0;
  }

  get isOver(): boolean {
    return this.asked >= this.total || this.lives <= 0;
  }

  /** How much we want to ask about an entity right now (spaced-repetition-ish). */
  private weight(e: Entity): number {
    let w = tierWeight(e, this.cfg.level);
    const s = this.stats[e.code];
    if (!s || s.s === 0) w *= 1.2;
    else {
      if (s.s > s.c && s.r < 2) w *= 2;
      else if (s.r >= 3) w *= 0.5;
      if (Date.now() - s.t < 10 * 60 * 1000) w *= 0.6;
    }
    return w;
  }

  private refillBag(): void {
    // Efraimidis–Spirakis weighted shuffle.
    const keyed = this.pool.map((e) => ({ e, k: Math.pow(this.rng(), 1 / Math.max(0.01, this.weight(e))) }));
    keyed.sort((a, b) => b.k - a.k);
    this.bag = keyed.map((x) => x.e);
    if (this.bag.length > 1 && this.bag[0].code === this.lastCode) {
      this.bag.push(this.bag.shift()!);
    }
  }

  /** Today's countries that share a land border with this one (and can be shown on the map). */
  private neighbours(e: Entity): Entity[] {
    return neighboursOf(e.code)
      .map((c) => BY_CODE.get(c))
      .filter((n): n is Entity => !!n && supports(n, 'map'));
  }

  private kindFor(e: Entity): QKind {
    if (this.cfg.advanced === 'pin') return 'pin';
    if (this.cfg.advanced === 'colours') return 'colours';
    if (this.cfg.advanced === 'neighbours') return 'neighbour';
    switch (this.cfg.mode) {
      case 'map':
        return 'map';
      case 'flag':
        return 'flag';
      case 'finder':
        return 'finder';
      default: {
        const options: QKind[] = [];
        if (supports(e, 'map')) options.push('map', 'map');
        if (supports(e, 'flag')) options.push('flag', 'finder');
        return options[Math.floor(this.rng() * options.length)] ?? 'flag';
      }
    }
  }

  next(): Question | null {
    if (this.isOver) return null;
    if (this.bag.length === 0) this.refillBag();
    let answer = this.bag.shift();
    if (!answer) return null;
    let kind = this.kindFor(answer);
    if (kind === 'neighbour') return this.nextNeighbour(answer);
    // Pin Drop needs to know where the country is; without the map it becomes a plain question.
    const here = kind === 'pin' && supports(answer, 'map') ? this.geo.point(answer) : undefined;
    if (kind === 'pin' && !here) kind = supports(answer, 'map') ? 'map' : 'flag';
    // Safety net: never ask a kind the entity can't support.
    if ((kind === 'map' && !supports(answer, 'map')) || ((kind === 'flag' || kind === 'finder') && !supports(answer, 'flag'))) {
      kind = supports(answer, 'map') ? 'map' : 'flag';
    }
    const pin = kind === 'pin' && here ? this.dropPin(here) : undefined;
    const distractors = pin
      ? this.pinDistractors(answer, pin, this.choiceCount - 1)
      : kind === 'colours'
        ? this.colourDistractors(answer, this.choiceCount - 1)
        : this.distractors(answer, kind, this.choiceCount - 1);
    this.asked++;
    this.lastCode = answer.code;
    this.usedFifty = false;
    this.usedHint = false;
    this.current = {
      kind,
      answer,
      choices: shuffle([answer, ...distractors], this.rng),
      number: this.asked,
      ...(pin ? { pin } : {}),
    };
    return this.current;
  }

  /** Neighbours: `about` is shown on the map; one of its neighbours is the right answer. */
  private nextNeighbour(about: Entity): Question {
    let options = this.neighbours(about);
    // Easy: the best-known neighbours. Never the answer we have just had, when there is a choice.
    if (this.cfg.level === 'easy') {
      const famous = Math.min(...options.map((e) => e.tier));
      options = options.filter((e) => e.tier === famous);
    }
    const fresh = options.filter((e) => e.code !== this.lastAnswer);
    if (fresh.length) options = fresh;
    const answer = options[Math.floor(this.rng() * options.length)];
    const distractors = this.neighbourDistractors(about, this.choiceCount - 1);
    this.asked++;
    this.lastCode = about.code;
    this.lastAnswer = answer.code;
    this.usedFifty = false;
    this.usedHint = false;
    this.current = { kind: 'neighbour', answer, about, choices: shuffle([answer, ...distractors], this.rng), number: this.asked };
    return this.current;
  }

  /**
   * Neighbours: wrong answers never touch the country, and are never a pair someone could
   * argue about (see NEARLY_NEIGHBOURS). Hard: the closest countries that are not neighbours.
   */
  private neighbourDistractors(about: Entity, n: number): Entity[] {
    const level = this.cfg.level;
    const maxTier = level === 'easy' ? 2 : 3;
    const next = new Set(neighboursOf(about.code));
    const eligible = (e: Entity) => e.code !== about.code && supports(e, 'map') && !next.has(e.code) && !nearlyNeighbours(about.code, e.code);
    let candidates = MODERN.filter((e) => eligible(e) && e.tier <= maxTier);
    if (candidates.length < n) candidates = MODERN.filter(eligible);
    const here = this.geo.point(about);
    const far = (e: Entity) => {
      const p = this.geo.point(e);
      return here && p ? distance(here, p) : 9;
    };
    const picked: Entity[] = [];
    const take = (list: Entity[]) => {
      for (const e of list) {
        if (picked.length >= n) break;
        if (!picked.includes(e)) picked.push(e);
      }
    };
    if (level === 'hard') {
      const near = [...candidates].sort((a, b) => far(a) - far(b)).slice(0, n + 5);
      take(shuffle(near, this.rng));
    } else if (level === 'medium') {
      take(shuffle(candidates.filter((e) => e.continent === about.continent), this.rng));
    } else {
      take(shuffle(candidates.filter((e) => e.continent !== about.continent && far(e) > 0.5), this.rng));
    }
    take(shuffle(candidates, this.rng));
    return picked;
  }

  /**
   * Flag Colours: wrong answers are flags whose colours are clearly not the ones shown, so
   * exactly one choice fits. Hard: the flags that come closest without matching.
   */
  private colourDistractors(answer: Entity, n: number): Entity[] {
    const level = this.cfg.level;
    const maxTier = level === 'easy' ? 2 : 3;
    const eligible = (e: Entity) => !e.historical && flagColours(e.code).length > 0 && !conflicts(answer, e, 'flag');
    const ranked = MODERN.filter(eligible)
      .map((e) => ({ e, gap: colourGap(answer.code, e.code) }))
      .sort((a, b) => a.gap - b.gap);
    let min: number = COLOUR_GAP[level];
    let ok = ranked.filter((x) => x.gap >= min);
    // (Never needed with today's 197 flags: every flag has plenty of flags unlike it.)
    while (ok.length < n && min > 4) {
      min /= 2;
      ok = ranked.filter((x) => x.gap >= min);
    }
    const picked: Entity[] = [];
    const take = (list: { e: Entity }[]) => {
      for (const { e } of list) {
        if (picked.length >= n) break;
        if (picked.some((p) => p.code === e.code || conflicts(p, e, 'flag'))) continue;
        picked.push(e);
      }
    };
    const known = ok.filter((x) => x.e.tier <= maxTier);
    if (level === 'hard') take(shuffle(ok.slice(0, n + 5), this.rng));
    else if (level === 'medium') take(shuffle(known.filter((x) => x.e.continent === answer.continent || inRegion(x.e, this.cfg.region)).slice(0, 40), this.rng));
    take(shuffle(known, this.rng));
    take(shuffle(ok, this.rng));
    return picked;
  }

  /** Pin Drop: a pin in a random direction and at a random distance from the answer. */
  private dropPin(target: [number, number]): { point: [number, number]; km: number } {
    const [min, max] = PIN_RANGE[this.cfg.level];
    let point = target;
    for (let i = 0; i < 40; i++) {
      point = destination(target, this.rng() * 360, min + this.rng() * (max - min));
      if (Math.abs(point[1]) <= PIN_MAX_LAT) break;
    }
    return { point, km: distanceKm(point, target) };
  }

  /**
   * Pin Drop: wrong answers are countries that are clearly NOT that far from the pin.
   * A country only qualifies when the distance ring misses it altogether (its size is
   * taken into account), so exactly one of the choices sits on the ring.
   */
  private pinDistractors(answer: Entity, pin: { point: [number, number]; km: number }, n: number): Entity[] {
    const level = this.cfg.level;
    const off = (e: Entity): number => {
      const p = this.geo.point(e);
      if (!p) return -1;
      const size = (this.geo.radius?.(e) ?? 0) * EARTH_KM;
      return Math.abs(distanceKm(pin.point, p) - pin.km) - size;
    };
    const eligible = (e: Entity) => !conflicts(answer, e, 'map') && supports(e, 'map');
    let candidates = this.pool.filter(eligible);
    if (candidates.length < n + 2) candidates = ALL.filter((e) => eligible(e) && inEra(e, this.cfg.era));
    const ranked = candidates.map((e) => ({ e, off: off(e) })).sort((a, b) => a.off - b.off);

    // How far off the ring a wrong answer must be: a lot on Easy, not much on Hard.
    let margin = level === 'easy' ? Math.max(1500, pin.km * 0.45) : level === 'medium' ? Math.max(900, pin.km * 0.3) : Math.max(450, pin.km * 0.15);
    let ok = ranked.filter((x) => x.off >= margin);
    for (let i = 0; i < 6 && ok.length < n; i++) {
      margin *= 0.6;
      ok = ranked.filter((x) => x.off >= margin);
    }
    // Hard: the nearest misses. Medium: fairly near. Easy: anywhere.
    const near = level === 'hard' ? ok.slice(0, n + 4) : level === 'medium' ? ok.slice(0, Math.max(n + 12, 20)) : ok;
    const picked: Entity[] = [];
    const take = (list: { e: Entity }[]) => {
      for (const { e } of list) {
        if (picked.length >= n) break;
        if (picked.some((p) => p.code === e.code || conflicts(p, e, 'map'))) continue;
        picked.push(e);
      }
    };
    take(shuffle(near, this.rng));
    take(shuffle(ok, this.rng));
    // Last resort (tiny pools): the furthest from the ring that are left.
    take([...ranked].reverse());
    return picked;
  }

  /** Wrong options, chosen to match the difficulty level. */
  distractors(answer: Entity, kind: QKind, n: number): Entity[] {
    const conflictKind: 'map' | 'flag' = kind === 'map' ? 'map' : 'flag';
    const supportKind: 'map' | 'flag' = kind === 'map' ? 'map' : 'flag';
    const level = this.cfg.level;
    const maxTier = level === 'easy' ? 2 : 3;

    const eligible = (e: Entity) => !conflicts(answer, e, conflictKind) && supports(e, supportKind);
    let candidates = ALL.filter(
      (e) => eligible(e) && inEra(e, this.cfg.era) && e.tier <= maxTier && inRegion(e, this.cfg.region),
    );
    if (candidates.length < n + 2) candidates = ALL.filter((e) => eligible(e) && inEra(e, this.cfg.era));
    if (candidates.length < n) candidates = ALL.filter(eligible);

    const picked: Entity[] = [];
    const take = (list: Entity[], max: number) => {
      for (const e of list) {
        if (picked.length >= n || max <= 0) break;
        if (picked.some((p) => p.code === e.code || conflicts(p, e, conflictKind))) continue;
        if (!candidates.includes(e)) continue;
        picked.push(e);
        max--;
      }
    };

    const here = this.geo.point(answer);
    const byDistance = (list: Entity[]) => {
      if (!here) return shuffle(list, this.rng);
      return list
        .map((e) => ({ e, d: this.geo.point(e) ? distance(here, this.geo.point(e)!) : 9 }))
        .sort((a, b) => a.d - b.d)
        .map((x) => x.e);
    };

    if (kind === 'map') {
      if (level === 'hard') {
        // Neighbours and nearby countries: the trickiest.
        const near = byDistance(candidates).slice(0, Math.max(n + 3, 6));
        take(shuffle(near, this.rng), n);
      } else if (level === 'medium') {
        const sameContinent = candidates.filter((e) => e.continent === answer.continent);
        take(shuffle(sameContinent, this.rng), n);
      } else {
        // Easy: places far away (different continents when possible).
        const far = candidates.filter((e) => {
          const p = this.geo.point(e);
          return e.continent !== answer.continent && (!here || !p || distance(here, p) > 0.5);
        });
        take(shuffle(far, this.rng), n);
      }
    } else {
      const alike = shuffle(lookalikes(answer.code), this.rng);
      if (level === 'hard') {
        take(alike, n);
        take(byDistance(candidates).slice(0, 8), n);
      } else if (level === 'medium') {
        take(alike, 1);
        take(
          shuffle(
            candidates.filter((e) => e.continent === answer.continent),
            this.rng,
          ),
          n,
        );
      } else {
        const alikeCodes = new Set(alike.map((e) => e.code));
        take(
          shuffle(
            candidates.filter((e) => !alikeCodes.has(e.code)),
            this.rng,
          ),
          n,
        );
      }
    }
    // Top up with anything sensible.
    take(shuffle(candidates, this.rng), n);
    return picked;
  }

  /** Remove half of the wrong answers. Returns the codes removed. */
  useFifty(): string[] {
    if (!this.current || this.fiftyLeft <= 0 || this.usedFifty) return [];
    this.fiftyLeft--;
    this.usedFifty = true;
    // Classic 50:50: leave the right answer and exactly one wrong answer.
    const wrong = this.current.choices.filter((c) => c.code !== this.current!.answer.code);
    return shuffle(wrong, this.rng)
      .slice(0, Math.max(0, wrong.length - 1))
      .map((e) => e.code);
  }

  useHint(): string | null {
    if (!this.current || this.hintLeft <= 0 || this.usedHint) return null;
    this.hintLeft--;
    this.usedHint = true;
    const a = this.current.answer;
    const first = a.name.replace(/^the /i, '').charAt(0).toUpperCase();
    if (this.current.kind === 'finder') {
      return a.historical
        ? `${a.name} was in ${a.continent} (${a.years}).`
        : `${a.name} is in ${a.continent}. Its capital is ${a.capital}.`;
    }
    return a.historical
      ? `It was in ${a.continent} (${a.years}) and starts with "${first}".`
      : `It's in ${a.continent} and starts with "${first}".`;
  }

  answer(picked: Entity | null, timeMs: number, timeLimitMs: number): AnswerResult {
    const q = this.current;
    if (!q) throw new Error('no current question');
    const correct = !!picked && picked.code === q.answer.code;
    let points = 0;
    if (correct) {
      this.streak++;
      this.correct++;
      this.bestStreak = Math.max(this.bestStreak, this.streak);
      points = pointsFor({
        level: this.cfg.level,
        streak: this.streak,
        timeMs,
        timeLimitMs,
        usedFifty: this.usedFifty,
        usedHint: this.usedHint,
      });
      this.score += points;
    } else {
      this.streak = 0;
      if (this.survival) this.lives--;
    }
    this.records.push({
      kind: q.kind,
      answer: q.answer.code,
      picked: picked?.code ?? null,
      correct,
      timeMs,
      points,
      ...(q.about ? { about: q.about.code } : {}),
    });
    this.current = null;
    return {
      correct,
      timedOut: !picked,
      points,
      streak: this.streak,
      lives: this.lives,
      gameOver: this.isOver,
    };
  }

  /** Number of questions actually asked (for the results screen). */
  get answeredCount(): number {
    return this.records.length;
  }

  get stars(): number {
    return starsFor(this.correct, this.records.length, this.survival, this.clock ? this.cfg.minutes ?? 1 : 0);
  }
}
