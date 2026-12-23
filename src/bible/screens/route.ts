// Turning a journey's stops into what the map draws.
import type { JourneyStop } from '../journeys';
import type { RouteStop } from '../map';

export function routeStops(stops: JourneyStop[], labels = false): RouteStop[] {
  return stops.map((s) => ({ ll: s.ll, sea: s.sea, via: s.via, turnAt: s.turnAt, label: labels ? s.name : undefined }));
}

/** What has to be in view for the whole journey to be seen: its stops, and the bends between them. */
export function routeFrame(stops: JourneyStop[]): [number, number][] {
  return stops.flatMap((s) => [...s.via, s.ll]);
}
