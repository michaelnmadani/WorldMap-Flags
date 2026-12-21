// Loads map data (today's countries, historical shapes and per-country metadata).
import { geoArea, geoCentroid, geoDistance } from 'd3-geo';
import type { Feature, FeatureCollection, MultiLineString, MultiPolygon, Polygon, Position } from 'geojson';
import { feature, mesh } from 'topojson-client';
import type { Entity } from '../core/entities';

export interface GeoMeta {
  p: [number, number];
  r: number;
  a: number;
  n: string[];
  c: number;
}

export type Shape = Feature<Polygon | MultiPolygon, { name?: string }>;

export interface WorldData {
  countries: Shape[];
  byId: Map<string, Shape>;
  borders: MultiLineString;
  /** Coastlines (edges that touch no other country). */
  coasts: MultiLineString;
  meta: Record<string, GeoMeta>;
  historical: Map<string, Shape>;
  historicalMeta: Record<string, GeoMeta>;
}

let loading: Promise<WorldData> | null = null;
let loaded: WorldData | null = null;

function polygons(f: Shape): Position[][][] {
  const g = f.geometry;
  if (!g) return [];
  return g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
}

function metaFor(f: Shape): GeoMeta {
  let best: Position[][] | null = null;
  let bestArea = -1;
  for (const poly of polygons(f)) {
    const a = geoArea({ type: 'Polygon', coordinates: poly });
    if (a > bestArea) {
      bestArea = a;
      best = poly;
    }
  }
  const p = best ? (geoCentroid({ type: 'Polygon', coordinates: best }) as [number, number]) : ([0, 0] as [number, number]);
  let r = 0;
  for (const poly of polygons(f)) {
    const near = poly === best || poly[0].some((pt) => geoDistance(pt as [number, number], p) < 0.35);
    if (!near) continue;
    for (const pt of poly[0]) r = Math.max(r, geoDistance(pt as [number, number], p));
  }
  return { p, r: Math.min(r, 1.2), a: geoArea(f), n: [], c: 0 };
}

function okJson(r: Response): Promise<any> {
  if (!r.ok) throw new Error(`could not load ${r.url}`);
  return r.json();
}

export function loadWorld(): Promise<WorldData> {
  if (!loading) {
    loading = (async () => {
      const [topo, meta, hist] = await Promise.all([
        fetch('data/world.json').then(okJson),
        fetch('data/meta.json').then(okJson),
        fetch('data/historical.json')
          .then((r) => (r.ok ? r.json() : { type: 'FeatureCollection', features: [] }))
          .catch(() => ({ type: 'FeatureCollection', features: [] })),
      ]);
      const fc = feature(topo, topo.objects.countries) as unknown as FeatureCollection<Polygon | MultiPolygon>;
      const countries = fc.features.map((f) => ({ ...f, id: String(f.id) })) as Shape[];
      const byId = new Map(countries.map((f) => [String(f.id), f]));
      const borders = mesh(topo, topo.objects.countries, (a: unknown, b: unknown) => a !== b) as MultiLineString;
      const historical = new Map<string, Shape>();
      const historicalMeta: Record<string, GeoMeta> = {};
      for (const f of (hist as FeatureCollection<Polygon | MultiPolygon>).features) {
        const id = String(f.id);
        historical.set(id, f as Shape);
        historicalMeta[id] = metaFor(f as Shape);
      }
      const coasts = mesh(topo, topo.objects.countries, (a: unknown, b: unknown) => a === b) as MultiLineString;
      loaded = { countries, byId, borders, coasts, meta, historical, historicalMeta };
      return loaded;
    })();
    // A failed download (bad connection) must not stick for the whole session.
    loading.catch(() => {
      loading = null;
    });
  }
  return loading;
}

export function worldIfLoaded(): WorldData | null {
  return loaded;
}

/** Shape + meta for any entity that can be shown on the globe. */
export function shapeOf(w: WorldData, e: Entity): { shape: Shape | null; meta: GeoMeta | null } {
  if (!e.geoId) return { shape: null, meta: null };
  if (!e.geoModern) return { shape: w.historical.get(e.geoId) ?? null, meta: w.historicalMeta[e.geoId] ?? null };
  const meta = w.meta[e.geoId] ?? null;
  const fixed = meta && e.ll && !e.historical ? { ...meta, p: e.ll } : meta;
  return { shape: w.byId.get(e.geoId) ?? null, meta: fixed };
}

/** Centre point of an entity (used for "nearby" wrong answers). */
export function pointOf(w: WorldData | null, e: Entity): [number, number] | undefined {
  if (e.ll) return e.ll;
  if (!w) return undefined;
  const { meta } = shapeOf(w, e);
  if (meta) return meta.p;
  // Flag-only historical entities: use the modern country they match, if any.
  return undefined;
}
