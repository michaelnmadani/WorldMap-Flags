// The Bible edition's subject: places, what happened at them, and journeys between them.
// Everything is told from the text itself ("the Bible says…"), each line with its reference.

export type Testament = 'ot' | 'nt';
/** What a game or the map shows: the Old Testament, the New Testament, or both. */
export type TestamentChoice = Testament | 'both';

/** The parts of the map a game can keep to. */
export type BRegion = 'holyland' | 'egypt' | 'east' | 'north' | 'west';
export type BRegionChoice = BRegion | 'all';

export type Tier = 1 | 2 | 3;

/**
 * What kind of place it is. It decides the marker on the map and which other places make fair
 * wrong answers (a mountain is asked among mountains, a region among regions).
 */
export type PlaceKind = 'city' | 'mountain' | 'water' | 'region' | 'island';

export interface PlaceFact {
  t: Testament;
  /** What the Bible says happened here, in the app's own words. */
  text: string;
  /** Where it says so, e.g. '1 Samuel 17:1-50'. */
  ref: string;
  /** The same thing as a question whose answer is this place: 'Where did David face Goliath?' */
  q?: string;
  /** How hard the question is, when it differs from how well known the place is. */
  tier?: Tier;
}

export interface Place {
  /** Stable id, used in saves: never change one. */
  id: string;
  name: string;
  /** Other names the Bible uses for it. */
  aka?: string;
  kind: PlaceKind;
  /** Longitude, latitude. */
  ll: [number, number];
  region: BRegion;
  /** The land it lay in, as the Bible's world knew it: 'Judea', 'Galilee', 'Macedonia'. */
  area: string;
  /** Where that is now, for places outside the Holy Land: 'Turkey'. */
  today?: string;
  tier: Tier;
  /**
   * How sure the spot is. Left out when the site is known. 'traditional': the place tradition
   * points to. 'uncertain': scholars differ, and the map shows one widely held view.
   */
  site?: 'traditional' | 'uncertain';
  /** How much ground a map question shows around it, in km across (default depends on the region). */
  span?: number;
  /** Seas, rivers and regions: how far the glow reaches, in km. */
  radius?: number;
  /** The entry in the OpenBible.info geocoding data its position comes from. */
  ob?: string;
  /**
   * A spot inside another place (Gethsemane in Jerusalem), too close to it to tell apart on the
   * map: asked about in story questions, never as a pin.
   */
  at?: string;
  /** A river or lake drawn on the sheet that glows as this place: 'river:Jordan', 'lake:Dead Sea'. */
  shape?: string;
  facts: PlaceFact[];
}

/** A place as it is written down: its position is filled in from the geocoding data unless given. */
export type RawPlace = Omit<Place, 'll'> & { ll?: [number, number] };

/** One stop on a journey: a place from the list, or a spot of its own on the map. */
export interface Stop {
  /** Place id. */
  place?: string;
  /** For a stop that is not in the list of places: its name, and its position (given, or looked up). */
  name?: string;
  ll?: [number, number];
  ob?: string;
  /** What happened here on this journey. */
  text: string;
  ref?: string;
  /** The way here from the stop before was by sea. */
  sea?: boolean;
  /**
   * Points the way here passes through, so a voyage keeps off the land and a road goes round a
   * desert: a place id, or longitude and latitude.
   */
  via?: Array<[number, number] | string>;
}

export type JourneyGroup = 'patriarchs' | 'israel' | 'kings' | 'jesus' | 'church' | 'paul';

export interface Journey {
  id: string;
  t: Testament;
  group: JourneyGroup;
  /** Who made it: 'Paul', 'The Israelites'. */
  who: string;
  /** 'Paul's first journey' */
  title: string;
  /** What a question calls it, when the title names a place on the way: that would give the answer away. */
  ask?: string;
  /** One or two sentences on what the journey was. */
  summary: string;
  /** The chapters that tell it. */
  ref: string;
  tier: Tier;
  /** Parts of the route are not known for sure; the map shows a traditional one. */
  traditional?: boolean;
  stops: Stop[];
}

// ---------------------------------------------------------------- games

/** The games. 'place': name the glowing place. 'finder': find a named place among pins. */
export type BMode = 'place' | 'finder' | 'story' | 'journey' | 'mix';
export type BLevel = 'easy' | 'medium' | 'hard';
export type BLength = 10 | 20 | 30 | 'survival';
/** Seconds to answer in; 0 is no limit. There is a map to look over and a story to read, so they are long. */
export type BTimer = 0 | 90 | 60 | 30;

export interface BiblePrefs {
  mode: BMode;
  level: BLevel;
  testament: TestamentChoice;
  region: BRegionChoice;
  length: BLength;
  timer: BTimer;
}

export interface BibleScore {
  playerId: string;
  name: string;
  avatar: string;
  color: string;
  mode: BMode;
  level: BLevel;
  testament: TestamentChoice;
  region: BRegionChoice;
  length: BLength;
  /** Seconds. (Scores from before the times were made longer have 20, 12 or 7.) */
  timer: number;
  score: number;
  correct: number;
  total: number;
  stars: number;
  date: number;
}

export function defaultBiblePrefs(): BiblePrefs {
  return { mode: 'place', level: 'easy', testament: 'both', region: 'all', length: 10, timer: 0 };
}

/** One scoreboard for each game, level, length and choice of testament. */
export function bibleBoardKey(s: Pick<BibleScore, 'mode' | 'level' | 'length' | 'testament'>): string {
  return `${s.mode}|${s.level}|${s.length}|${s.testament}`;
}
