/**
 * Builds the map + flag assets used by the app:
 *   public/data/world.json  simplified TopoJSON of today's countries (ids = ISO numeric, Kosovo = 'XK')
 *   public/data/meta.json   per-country label point, size, neighbours and colour index
 *   public/flags/*.svg      optimised copies of the flag-icons 4x3 flags we use
 *
 * Run with:  npm run data
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { geoArea, geoCentroid, geoDistance } from 'd3-geo';
import { feature, neighbors, quantize } from 'topojson-client';
import { presimplify, simplify, sphericalTriangleArea } from 'topojson-simplify';
import { optimize } from 'svgo';
import type { Topology, GeometryCollection, GeometryObject } from 'topojson-specification';
import type { Feature, MultiPolygon, Polygon, Position } from 'geojson';
import { COUNTRIES } from '../src/data/countries';

const require = createRequire(import.meta.url);
const root = new URL('..', import.meta.url).pathname;
const out = (p: string) => root + p;

// ---------------------------------------------------------------- geometry
const topo = JSON.parse(
  readFileSync(require.resolve('world-atlas/countries-50m.json'), 'utf8'),
) as Topology<{ countries: GeometryCollection<{ name: string }> }>;

const geoms = topo.objects.countries.geometries as Array<GeometryObject<{ name: string }> & { arcs?: unknown }>;

/** Arcs of a geometry as a MultiPolygon arcs array. */
function multiArcs(g: any): number[][][] {
  if (g.type === 'Polygon') return [g.arcs];
  if (g.type === 'MultiPolygon') return g.arcs;
  return [];
}

function mergeInto(targetId: string, name: string) {
  const target = geoms.find((g) => g.id === targetId) as any;
  const idx = geoms.findIndex((g) => g.properties?.name === name);
  if (!target || idx < 0) throw new Error(`cannot merge ${name} into ${targetId}`);
  const src = geoms[idx] as any;
  const arcs = [...multiArcs(target), ...multiArcs(src)];
  target.type = 'MultiPolygon';
  target.arcs = arcs;
  geoms.splice(idx, 1);
}

// Internationally recognised borders: fold breakaway regions into their country.
mergeInto('706', 'Somaliland'); // Somalia
mergeInto('196', 'N. Cyprus'); // Cyprus
mergeInto('036', 'Ashmore and Cartier Is.'); // shares Australia's id
// Kosovo has no ISO numeric code in Natural Earth.
for (const g of geoms) {
  if (g.properties?.name === 'Kosovo') g.id = 'XK';
}
// Remaining features without an id (Siachen Glacier, Indian Ocean Ter.) get a stable placeholder.
let anon = 0;
for (const g of geoms) {
  if (g.id === undefined) g.id = `X${++anon}`;
}

const before = JSON.stringify(topo).length;
// presimplify de-quantizes to absolute lon/lat; simplify drops low-weight points;
// quantize re-encodes compactly (1e5 steps ≈ 400 m precision).
const MIN_WEIGHT = Number(process.env.MIN_WEIGHT ?? 1e-6);
const simple = quantize(simplify(presimplify(topo as any, sphericalTriangleArea), MIN_WEIGHT) as any, 1e5) as unknown as typeof topo;
for (const g of simple.objects.countries.geometries as any[]) {
  // Keep only what the app needs.
  g.properties = { name: g.properties?.name };
}
const world = JSON.stringify(simple);
mkdirSync(out('public/data'), { recursive: true });
writeFileSync(out('public/data/world.json'), world);
console.log(`world.json: ${(before / 1024).toFixed(0)} KB -> ${(world.length / 1024).toFixed(0)} KB`);

// ---------------------------------------------------------------- metadata
// Measured on the full-detail map so tiny countries keep accurate centres.
const fc = feature(topo as any, topo.objects.countries as any) as unknown as {
  features: Feature<Polygon | MultiPolygon, { name: string }>[];
};

const overrides = new Map<string, [number, number]>();
for (const c of COUNTRIES) if (c.ll) overrides.set(c.num, c.ll);

function polygons(f: Feature<Polygon | MultiPolygon>): Position[][][] {
  const g = f.geometry;
  if (!g) return [];
  return g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
}

const neigh = neighbors(topo.objects.countries.geometries as any);
const ids = (topo.objects.countries.geometries as any[]).map((g) => String(g.id));

interface Meta {
  /** label / centre point [lon, lat] */
  p: [number, number];
  /** angular radius (radians) of the main landmass around p */
  r: number;
  /** total spherical area (steradians) */
  a: number;
  /** neighbouring feature ids */
  n: string[];
  /** colour index for the playful globe palette */
  c: number;
}

const meta: Record<string, Meta> = {};
fc.features.forEach((f, i) => {
  const id = ids[i];
  const polys = polygons(f);
  let best: Position[][] | null = null;
  let bestArea = -1;
  for (const poly of polys) {
    const a = geoArea({ type: 'Polygon', coordinates: poly });
    if (a > bestArea) {
      bestArea = a;
      best = poly;
    }
  }
  const p = overrides.get(id) ?? (best ? (geoCentroid({ type: 'Polygon', coordinates: best }) as [number, number]) : [0, 0]);
  // Angular radius: farthest vertex of polygons that are close to p (ignores far-flung islands).
  let r = 0;
  for (const poly of polys) {
    const ring = poly[0];
    const near = ring.some((pt) => geoDistance(pt as [number, number], p) < 0.35);
    const isMain = poly === best;
    if (!near && !isMain) continue;
    for (const pt of ring) r = Math.max(r, geoDistance(pt as [number, number], p));
  }
  meta[id] = {
    p: [Math.round(p[0] * 100) / 100, Math.round(p[1] * 100) / 100],
    r: Math.round(Math.min(r, 1.2) * 1000) / 1000,
    a: Number(geoArea(f).toExponential(3)),
    n: [...new Set(neigh[i].map((j) => ids[j]).filter((n) => n !== id))],
    c: 0,
  };
});

// Greedy graph colouring so neighbours never share a colour.
const PALETTE_SIZE = 6;
const order = [...ids].sort((x, y) => meta[y].n.length - meta[x].n.length);
for (const id of order) {
  const used = new Set(meta[id].n.map((n) => meta[n]?.c ?? -1));
  let c = (Number.parseInt(id.replace(/\D/g, '') || '0', 10) * 7) % PALETTE_SIZE;
  for (let k = 0; k < PALETTE_SIZE && used.has(c); k++) c = (c + 1) % PALETTE_SIZE;
  meta[id].c = c;
}

// Countries not drawn by the atlas (e.g. Tuvalu) still need a point.
for (const c of COUNTRIES) {
  if (!meta[c.num]) {
    if (!c.ll) throw new Error(`${c.name} (${c.num}) is not in the atlas and has no ll`);
    meta[c.num] = { p: c.ll, r: 0.004, a: 0, n: [], c: 0 };
  }
}

writeFileSync(out('public/data/meta.json'), JSON.stringify(meta));
console.log(`meta.json: ${Object.keys(meta).length} entries`);

// ---------------------------------------------------------------- flags
const flagDir = require.resolve('flag-icons/package.json').replace(/package\.json$/, 'flags/4x3/');
// Flags that changed after the flag-icons release we use (Syria's green, white and black flag of 2025)
// live in scripts/data/flag-overrides and win over the package's copy.
const overrideDir = out('scripts/data/flag-overrides/');
mkdirSync(out('public/flags'), { recursive: true });
let flagBytes = 0;
for (const c of COUNTRIES) {
  const code = c.code.toLowerCase();
  const src = existsSync(overrideDir + code + '.svg') ? overrideDir + code + '.svg' : flagDir + code + '.svg';
  if (!existsSync(src)) throw new Error(`missing flag for ${c.code}`);
  const svg = readFileSync(src, 'utf8');
  const res = optimize(svg, {
    multipass: true,
    floatPrecision: 2,
    plugins: [
      {
        name: 'preset-default',
        params: { overrides: { cleanupIds: { minify: true } } },
      },
    ],
  });
  writeFileSync(out(`public/flags/${code}.svg`), res.data);
  flagBytes += res.data.length;
}
console.log(`flags: ${COUNTRIES.length} files, ${(flagBytes / 1024).toFixed(0)} KB`);
