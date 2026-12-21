/**
 * Builds scripts/data/admin1-shapes.json: the outlines of historical states whose borders
 * follow today's provinces (Kingdom of Bavaria = Bayern, Two Sicilies = southern Italy, ...).
 *
 * Source: Natural Earth 1:10m admin-1 states and provinces (public domain). It is large (40 MB),
 * so it is not kept in the repo. Download it, then run:
 *   curl -o /tmp/admin1.geojson https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_1_states_provinces.geojson
 *   npx tsx scripts/extract-admin1.ts /tmp/admin1.geojson
 *
 * Which provinces make up each state is listed in scripts/data/admin1-recipes.json:
 *   { "H-BAV": [["DE", ["Bayern"]]], "H-GEMP": [["DE", "*"], ["PL", ["Pomeranian", ...]]] }
 * A name matches a province's name, its English name, or its region (Italy's regions, Northern Ireland).
 * build-historical.ts then simplifies these shapes like every other historical shape.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import polygonClipping from 'polygon-clipping';
import type { FeatureCollection, MultiPolygon, Polygon } from 'geojson';

type MP = [number, number][][][];
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const src = process.argv[2];
if (!src) throw new Error('Usage: npx tsx scripts/extract-admin1.ts <ne_10m_admin_1_states_provinces.geojson>');

const ne = JSON.parse(readFileSync(src, 'utf8')) as FeatureCollection<Polygon | MultiPolygon, Record<string, string | null>>;
const recipes = JSON.parse(readFileSync(resolve(root, 'scripts/data/admin1-recipes.json'), 'utf8')) as Record<string, [string, string[] | '*'][]>;

const asMP = (g: Polygon | MultiPolygon): MP => (g.type === 'Polygon' ? [g.coordinates] : g.coordinates) as MP;
// Round to ~100 m: neighbouring provinces share vertices, so they still meet exactly after rounding.
const round = (mp: MP): MP => mp.map((p) => p.map((r) => r.map(([x, y]) => [Math.round(x * 1000) / 1000, Math.round(y * 1000) / 1000])));

/** Light Douglas-Peucker (~500 m) on closed rings, after the union so neighbours stay joined. */
function simplify(mp: MP, tol = 0.005): MP {
  const dp = (pts: [number, number][]): [number, number][] => {
    if (pts.length < 3) return pts;
    const keep = new Uint8Array(pts.length);
    keep[0] = keep[pts.length - 1] = 1;
    const stack: [number, number][] = [[0, pts.length - 1]];
    while (stack.length) {
      const [s, e] = stack.pop()!;
      const [ax, ay] = pts[s];
      const [bx, by] = pts[e];
      const dx = bx - ax, dy = by - ay, len2 = dx * dx + dy * dy;
      let maxD = 0, idx = -1;
      for (let i = s + 1; i < e; i++) {
        const [px, py] = pts[i];
        const t = len2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2)) : 0;
        const d = Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
        if (d > maxD) { maxD = d; idx = i; }
      }
      if (idx >= 0 && maxD > tol) { keep[idx] = 1; stack.push([s, idx], [idx, e]); }
    }
    return pts.filter((_, i) => keep[i]);
  };
  return mp
    .map((poly) =>
      poly
        .map((ring) => {
          const half = Math.floor(ring.length / 2);
          const a = dp(ring.slice(0, half + 1));
          const b = dp(ring.slice(half));
          return [...a, ...b.slice(1)];
        })
        .filter((ring) => ring.length >= 4),
    )
    .filter((poly) => poly.length > 0);
}

const out: Record<string, MP> = {};
for (const [code, parts] of Object.entries(recipes)) {
  const pieces: MP[] = [];
  for (const [cc, names] of parts) {
    const inCountry = ne.features.filter((f) => f.properties.iso_a2 === cc);
    if (!inCountry.length) throw new Error(`${code}: no provinces for ${cc}`);
    if (names === '*') {
      pieces.push(...inCountry.map((f) => round(asMP(f.geometry))));
      continue;
    }
    for (const name of names) {
      const hits = inCountry.filter((f) => [f.properties.name, f.properties.name_en, f.properties.region].includes(name));
      if (!hits.length) throw new Error(`${code}: no province called ${name} in ${cc}`);
      pieces.push(...hits.map((f) => round(asMP(f.geometry))));
    }
  }
  out[code] = simplify(polygonClipping.union(pieces[0], ...pieces.slice(1)) as MP);
  console.log(`${code}: ${pieces.length} provinces -> ${out[code].length} polygons`);
}
writeFileSync(resolve(root, 'scripts/data/admin1-shapes.json'), JSON.stringify(out));
console.log(`Wrote scripts/data/admin1-shapes.json (${Object.keys(out).length} shapes)`);
