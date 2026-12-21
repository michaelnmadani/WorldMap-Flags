// Unifies today's countries and historical entities into one quiz-friendly shape.
import { COUNTRIES } from '../data/countries';
import { HISTORICAL } from '../data/historical';
import type { Continent, Tier } from '../data/types';
import type { Era, Level, Region } from './store';

export interface Entity {
  code: string;
  name: string;
  /** spoken name (pronunciation override) */
  say: string;
  capital: string;
  capitalSay: string;
  continent: Continent;
  tier: Tier;
  fact: string;
  aka?: string;
  historical: boolean;
  years?: string;
  /** Historical: when the flag shown was used, if only part of `years`. */
  flagYears?: string;
  today?: string;
  /** flag image URL, if this entity can appear in flag questions */
  flag?: string;
  /** geometry key: world.json feature id for today's countries, historical code otherwise */
  geoId?: string;
  hasMap: boolean;
  sameMapAs: string[];
  sameFlagAs: string[];
  ll?: [number, number];
}

const modern: Entity[] = COUNTRIES.map((c) => ({
  code: c.code,
  name: c.name,
  say: c.say ?? c.name,
  capital: c.capital,
  capitalSay: c.capitalSay ?? c.capital,
  continent: c.continent,
  tier: c.tier,
  fact: c.fact,
  aka: c.aka,
  historical: false,
  flag: `flags/${c.code.toLowerCase()}.svg`,
  geoId: c.num,
  hasMap: true,
  sameMapAs: [],
  sameFlagAs: [],
  ll: c.ll,
}));

const historical: Entity[] = HISTORICAL.map((e) => ({
  code: e.code,
  name: e.name,
  say: e.say ?? e.name,
  capital: e.capital,
  capitalSay: e.capitalSay ?? e.capital,
  continent: e.continent,
  tier: e.tier,
  fact: e.fact,
  aka: e.aka,
  historical: true,
  years: e.years,
  flagYears: e.flagYears,
  today: e.today,
  flag: e.flag ? `flags/${e.flag}` : undefined,
  geoId: e.hasMap ? e.code : undefined,
  hasMap: e.hasMap,
  sameMapAs: e.sameMapAs ?? [],
  sameFlagAs: e.sameFlagAs ?? [],
  ll: e.ll,
}));

/** Flags that are (almost) identical between two of today's countries. */
const FLAG_TWINS: [string, string][] = [
  ['TD', 'RO'],
  ['ID', 'MC'],
  ['NL', 'LU'],
];
for (const [a, b] of FLAG_TWINS) {
  modern.find((e) => e.code === a)?.sameFlagAs.push(b);
  modern.find((e) => e.code === b)?.sameFlagAs.push(a);
}

export const ALL: Entity[] = [...modern, ...historical];
export const BY_CODE = new Map(ALL.map((e) => [e.code, e]));
export const MODERN = modern;
export const HISTORY = historical;

export function entity(code: string): Entity | undefined {
  return BY_CODE.get(code);
}

/** True when two entities must never be offered together for the given question kind. */
export function conflicts(a: Entity, b: Entity, kind: 'map' | 'flag'): boolean {
  if (a.code === b.code) return true;
  const list = kind === 'map' ? 'sameMapAs' : 'sameFlagAs';
  return a[list].includes(b.code) || b[list].includes(a.code);
}

export function inRegion(e: Entity, region: Region): boolean {
  if (region === 'world') return true;
  if (region === 'Americas') return e.continent === 'North America' || e.continent === 'South America';
  return e.continent === region;
}

export function inEra(e: Entity, era: Era): boolean {
  if (era === 'both') return true;
  return era === 'history' ? e.historical : !e.historical;
}

export function supports(e: Entity, kind: 'map' | 'flag'): boolean {
  return kind === 'map' ? e.hasMap && !!e.geoId : !!e.flag;
}

const LEVEL_TIERS: Record<Level, number> = { easy: 1, medium: 2, hard: 3 };

/**
 * Entities that can be asked about. Grows the tier range (and finally the region)
 * when a combination would be too small to make a fun game.
 */
export function questionPool(opts: {
  era: Era;
  level: Level;
  region: Region;
  kinds: ('map' | 'flag')[];
  min?: number;
}): Entity[] {
  const min = opts.min ?? 8;
  const base = ALL.filter(
    (e) => inEra(e, opts.era) && opts.kinds.some((k) => supports(e, k)),
  );
  let maxTier = LEVEL_TIERS[opts.level];
  let pool: Entity[] = [];
  for (;;) {
    pool = base.filter((e) => e.tier <= maxTier && inRegion(e, opts.region));
    if (pool.length >= min || maxTier >= 3) break;
    maxTier++;
  }
  if (pool.length < Math.min(min, 4)) pool = base.filter((e) => e.tier <= maxTier);
  return pool;
}

/** Relative chance of an entity being picked, given level (harder levels favour harder tiers). */
export function tierWeight(e: Entity, level: Level): number {
  if (level === 'easy') return 1;
  if (level === 'medium') return e.tier === 1 ? 0.6 : e.tier === 2 ? 1.6 : 1;
  return e.tier === 1 ? 0.35 : e.tier === 2 ? 1 : 1.7;
}

/** "the" in front of names that need it when spoken/written in a sentence. */
const ARTICLE = /^(United|Republic|Kingdom|Soviet|Ottoman|Russian Empire|Netherlands|Philippines|Bahamas|Gambia|Maldives|Marshall|Solomon|Central African|Dominican Republic|Czech Republic|Comoros|Seychelles|Ivory Coast|Vatican$|Holy|Federal|Democratic|Congo|Austro|Grand Duchy|Republic of|West Indies|Mali Federation)/;

export function withThe(name: string): string {
  if (/^the /i.test(name)) return name;
  return ARTICLE.test(name) ? `the ${name}` : name;
}

export function continentLabel(e: Entity): string {
  return e.continent;
}
