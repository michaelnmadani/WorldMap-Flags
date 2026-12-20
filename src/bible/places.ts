// Every place of the Bible edition, with its position, and the questions that sort them:
// which testament tells of a place, which part of the map it lies in, how well known it is.
import { COORDS } from './coords';
import { EAST } from './data/east';
import { EGYPT } from './data/egypt';
import { HOLY_LAND } from './data/holyland';
import { NORTH } from './data/north';
import { WEST } from './data/west';
import type { BRegion, BRegionChoice, Place, PlaceFact, PlaceKind, RawPlace, Testament, TestamentChoice } from './types';

const RAW: RawPlace[] = [...HOLY_LAND, ...EGYPT, ...EAST, ...NORTH, ...WEST];

export const PLACES: Place[] = RAW.map((p) => {
  const ll = p.ll ?? (p.ob ? COORDS[p.ob] : undefined);
  if (!ll) throw new Error(`No position for ${p.id}: run scripts/build-bible-coords.ts`);
  return { ...p, ll };
});

export const PLACE_BY_ID: ReadonlyMap<string, Place> = new Map(PLACES.map((p) => [p.id, p]));
export const place = (id: string): Place => {
  const p = PLACE_BY_ID.get(id);
  if (!p) throw new Error(`No such place: ${id}`);
  return p;
};

export interface RegionInfo {
  id: BRegion;
  name: string;
  /** What it holds, for the line under its name. */
  blurb: string;
  /** The part of the map that shows it: west, south, east, north. */
  frame: [number, number, number, number];
}

export const REGIONS: RegionInfo[] = [
  { id: 'holyland', name: 'The Holy Land', blurb: 'Canaan, Israel and Judah; Galilee, Samaria and Judea', frame: [34.1, 30.2, 36.4, 33.7] },
  { id: 'egypt', name: 'Egypt and Sinai', blurb: 'The Nile, the wilderness, and the lands to the south', frame: [29.0, 26.5, 37.5, 32.2] },
  { id: 'east', name: 'The East', blurb: 'Mesopotamia, Assyria, Babylon and Persia', frame: [36.5, 29.0, 54.5, 40.5] },
  { id: 'north', name: 'Syria and Asia Minor', blurb: 'Damascus and Antioch to Ephesus and the seven churches', frame: [25.5, 32.8, 38.5, 41.5] },
  { id: 'west', name: 'Greece and Rome', blurb: 'Macedonia, Achaia, Crete, Malta and Italy', frame: [9.5, 31.5, 27.0, 44.0] },
];
export const REGION_BY_ID: ReadonlyMap<BRegion, RegionInfo> = new Map(REGIONS.map((r) => [r.id, r]));

/** The whole sheet the edition's map covers: west, south, east, north. */
export const WHOLE_MAP: [number, number, number, number] = [8, 12, 56, 46];

export const TESTAMENT_NAME: Record<TestamentChoice, string> = {
  ot: 'Old Testament',
  nt: 'New Testament',
  both: 'Both Testaments',
};

/** A place belongs to a testament when that testament tells of something there. */
export function inTestament(p: Place, t: TestamentChoice): boolean {
  return t === 'both' || p.facts.some((f) => f.t === t);
}

/** What the chosen testament tells of a place. */
export function factsFor(p: Place, t: TestamentChoice): PlaceFact[] {
  return t === 'both' ? p.facts : p.facts.filter((f) => f.t === t);
}

/** Which testaments tell of it. */
export function testamentsOf(p: Place): Testament[] {
  const out: Testament[] = [];
  if (p.facts.some((f) => f.t === 'ot')) out.push('ot');
  if (p.facts.some((f) => f.t === 'nt')) out.push('nt');
  return out;
}

export function placesFor(t: TestamentChoice, region: BRegionChoice = 'all'): Place[] {
  return PLACES.filter((p) => inTestament(p, t) && (region === 'all' || p.region === region));
}

/** Places that can be picked out on the map (not the spots inside Jerusalem). */
export const onMap = (p: Place): boolean => !p.at;

/**
 * How much of the map a question about a place shows, in km across the shorter side: enough to
 * see where it lies in its land, not so much that it is lost.
 */
export function spanFor(p: Place): number {
  if (p.span) return p.span;
  if (p.radius) return Math.max(160, p.radius * 5.5);
  if (p.region === 'holyland') return p.kind === 'city' || p.kind === 'mountain' ? 170 : 220;
  if (p.region === 'egypt') return 620;
  if (p.region === 'east') return 1250;
  if (p.region === 'north') return 760;
  return 900;
}

export const KIND_NAME: Record<PlaceKind, string> = {
  city: 'Town or city',
  mountain: 'Mountain',
  water: 'Sea, lake or river',
  region: 'Land or region',
  island: 'Island',
};

/** "Judea · Israel today" kind of line: the land it lay in, and for far places where that is now. */
export function whereLine(p: Place): string {
  return p.today ? `${p.area} · today ${p.today}` : p.area;
}

/** A note for places whose position is not certain. */
export function siteNote(p: Place): string | null {
  if (p.site === 'traditional') return 'The spot is the one tradition points to.';
  if (p.site === 'uncertain') return 'Where this was is not certain. The map shows one widely held view.';
  return null;
}
