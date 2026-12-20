// The journeys, worked out for the map: every stop with its name and position, and the way to it.
import { COORDS } from './coords';
import { JOURNEYS as RAW } from './data/journeys';
import { PLACE_BY_ID } from './places';
import type { Journey, JourneyGroup, Place, Testament, TestamentChoice } from './types';

export const JOURNEYS: Journey[] = RAW;
export const JOURNEY_BY_ID: ReadonlyMap<string, Journey> = new Map(JOURNEYS.map((j) => [j.id, j]));

export interface JourneyStop {
  name: string;
  ll: [number, number];
  text: string;
  ref?: string;
  /** The way here from the stop before sets out by sea. */
  sea: boolean;
  via: [number, number][];
  /** After this many `via` points the way changes between sea and land. */
  turnAt?: number;
  /** The place in the list, when the stop is one. */
  place?: Place;
}

const cache = new Map<string, JourneyStop[]>();

/** The stops of a journey, ready to draw. */
export function stopsOf(j: Journey): JourneyStop[] {
  const hit = cache.get(j.id);
  if (hit) return hit;
  const out = j.stops.map((s): JourneyStop => {
    const place = s.place ? PLACE_BY_ID.get(s.place) : undefined;
    if (s.place && !place) throw new Error(`Journey ${j.id}: no such place ${s.place}`);
    const ll = s.ll ?? (s.ob ? COORDS[s.ob] : undefined) ?? place?.ll;
    if (!ll) throw new Error(`Journey ${j.id}: no position for ${s.name ?? s.place}`);
    const via: [number, number][] = [];
    let turnAt: number | undefined;
    for (const v of s.via ?? []) {
      if (v === '~') turnAt = via.length;
      else if (typeof v === 'string') {
        const p = PLACE_BY_ID.get(v);
        if (!p) throw new Error(`Journey ${j.id}: no such place ${v} on the way`);
        via.push(p.ll);
      } else via.push(v);
    }
    return { name: s.name ?? place!.name, ll, text: s.text, ref: s.ref, sea: !!s.sea, via, turnAt, place };
  });
  cache.set(j.id, out);
  return out;
}

export function journeysFor(t: TestamentChoice): Journey[] {
  return t === 'both' ? JOURNEYS : JOURNEYS.filter((j) => j.t === t);
}

export const GROUP_NAME: Record<JourneyGroup, string> = {
  patriarchs: 'The patriarchs',
  israel: 'The people of Israel',
  kings: 'Kings and prophets',
  jesus: 'The life of Jesus',
  church: 'The first churches',
  paul: 'The journeys of Paul',
};
export const GROUP_ORDER: JourneyGroup[] = ['patriarchs', 'israel', 'kings', 'jesus', 'church', 'paul'];
export const GROUP_TESTAMENT: Record<JourneyGroup, Testament> = {
  patriarchs: 'ot',
  israel: 'ot',
  kings: 'ot',
  jesus: 'nt',
  church: 'nt',
  paul: 'nt',
};
