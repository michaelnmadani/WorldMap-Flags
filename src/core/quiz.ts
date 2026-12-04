// Quiz engine: picks questions, builds multiple-choice options and keeps score.
import { FLAG_LOOKALIKES } from '../data/lookalikes';
import { ALL, BY_CODE, conflicts, inEra, inRegion, questionPool, supports, tierWeight, type Entity } from './entities';
import type { EntityStat, GamePrefs, Level } from './store';

export type QKind = 'map' | 'flag' | 'finder';

export interface Question {
  kind: QKind;
  answer: Entity;
  /** All options including the answer, already shuffled. */
  choices: Entity[];
  number: number;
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
}

export interface GeoLookup {
  point(e: Entity): [number, number] | undefined;
}

export const CHOICES: Record<Level, number> = { easy: 3, medium: 4, hard: 4 };
export const LEVEL_MULT: Record<Level, number> = { easy: 1, medium: 1.5, hard: 2 };
export const SURVIVAL_LIVES = 3;
export const MAX_SURVIVAL_QUESTIONS = 150;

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

export function starsFor(correct: number, total: number, survival: boolean): number {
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

  constructor(
    cfg: GamePrefs,
    opts: { geo: GeoLookup; stats?: Record<string, EntityStat>; rng?: () => number; lifelines?: boolean },
  ) {
    this.cfg = cfg;
    this.rng = opts.rng ?? Math.random;
    this.geo = opts.geo;
    this.stats = opts.stats ?? {};
    this.survival = cfg.length === 'survival';
    this.total = cfg.length === 'survival' ? MAX_SURVIVAL_QUESTIONS : cfg.length;
    this.lives = this.survival ? SURVIVAL_LIVES : Infinity;
    this.choiceCount = CHOICES[cfg.level];
    const kinds: ('map' | 'flag')[] = cfg.mode === 'map' ? ['map'] : cfg.mode === 'mix' ? ['map', 'flag'] : ['flag'];
    this.pool = questionPool({ era: cfg.era, level: cfg.level, region: cfg.region, kinds, all: cfg.advanced === 'continent' });
    const lifelines = opts.lifelines ?? true;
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

  private kindFor(e: Entity): QKind {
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
    // Safety net: never ask a kind the entity can't support.
    if ((kind === 'map' && !supports(answer, 'map')) || (kind !== 'map' && !supports(answer, 'flag'))) {
      kind = supports(answer, 'map') ? 'map' : 'flag';
    }
    const distractors = this.distractors(answer, kind, this.choiceCount - 1);
    this.asked++;
    this.lastCode = answer.code;
    this.usedFifty = false;
    this.usedHint = false;
    this.current = {
      kind,
      answer,
      choices: shuffle([answer, ...distractors], this.rng),
      number: this.asked,
    };
    return this.current;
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
    return starsFor(this.correct, this.records.length, this.survival);
  }
}
