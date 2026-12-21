// Shared data types for Globe Hopper.

export type Continent =
  | 'Africa'
  | 'Asia'
  | 'Europe'
  | 'North America'
  | 'South America'
  | 'Oceania';

export type Tier = 1 | 2 | 3;

/** A country that exists today. */
export interface Country {
  /** ISO 3166-1 alpha-2, uppercase. Flag file is /flags/{code lowercased}.svg */
  code: string;
  /** ISO 3166-1 numeric as a 3-digit string matching world-atlas feature ids ('' if not drawn in the atlas). */
  num: string;
  /** Short display name used on answer buttons. */
  name: string;
  capital: string;
  continent: Continent;
  /** 1 = Easy (famous), 2 = Medium, 3 = Hard. */
  tier: Tier;
  /** One kid-friendly, accurate fun fact (max ~140 chars). */
  fact: string;
  /** Text-to-speech pronunciation override for `name`. */
  say?: string;
  /** Text-to-speech pronunciation override for `capital`. */
  capitalSay?: string;
  /** Another well-known name, shown as a subtitle (e.g. 'Ivory Coast'). */
  aka?: string;
  /** [lon, lat] point used to centre the globe / draw a marker when the atlas centroid is unsuitable or missing. */
  ll?: [number, number];
}

/** A country or flag from the past. */
export interface HistoricalEntity {
  /** Unique id, always prefixed 'H-' (e.g. 'H-SU'). */
  code: string;
  name: string;
  aka?: string;
  /** e.g. '1922–1991' */
  years: string;
  /** When the flag shown was in use, if that was only part of `years` (e.g. Yugoslavia's red-star flag, 1946–1992). */
  flagYears?: string;
  capital: string;
  continent: Continent;
  tier: Tier;
  /** Kid-friendly fact, past tense where appropriate. */
  fact: string;
  /** What it is today, e.g. 'Russia, Ukraine and 13 other countries'. */
  today: string;
  /** True when public/data/historical.json contains a geometry for this code. */
  hasMap: boolean;
  /** Flag file name inside public/flags/ (e.g. 'h-su.svg'). Omit when there is no flag question. */
  flag?: string;
  /** Modern country codes with the same (or nearly the same) shape: never shown as wrong choices in map questions. */
  sameMapAs?: string[];
  /** Modern country codes with the same (or nearly the same) flag: never shown as wrong choices in flag questions. */
  sameFlagAs?: string[];
  say?: string;
  capitalSay?: string;
  ll?: [number, number];
}
