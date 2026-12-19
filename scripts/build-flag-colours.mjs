/**
 * Measures how much of each colour every current flag has, for the Flag Colours challenge.
 * Writes src/data/flagColours.ts.
 *
 * Each flag (public/flags/xx.svg) is drawn in a real browser and every pixel is put in one
 * of a dozen colour families that a child would name (red, blue, light blue, yellow ...).
 * The shade shown in the game is the flag's own most common shade of that family.
 *
 * Run with:  node scripts/build-flag-colours.mjs      (needs Playwright's Chromium)
 */
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { chromium } from '@playwright/test';

const root = new URL('..', import.meta.url).pathname;
const codes = readdirSync(root + 'public/flags')
  .filter((f) => /^[a-z]{2}\.svg$/.test(f))
  .map((f) => f.slice(0, 2));

/** Runs in the page: classifies the pixels of one flag. */
function measure(svgText) {
  const W = 640;
  const H = 480;
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = W;
      c.height = H;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0, W, H);
      const d = ctx.getImageData(0, 0, W, H).data;
      const family = (r, g, b) => {
        const mx = Math.max(r, g, b);
        const mn = Math.min(r, g, b);
        const l = (mx + mn) / 510;
        const delta = mx - mn;
        const s = delta === 0 ? 0 : delta / 255 / (1 - Math.abs(2 * l - 1));
        if (l > 0.93 || (s < 0.14 && l > 0.8)) return 'white';
        if (l < 0.1 || (s < 0.2 && l < 0.22)) return 'black';
        if (s < 0.14) return 'grey';
        let hue;
        if (mx === r) hue = ((g - b) / delta) % 6;
        else if (mx === g) hue = (b - r) / delta + 2;
        else hue = (r - g) / delta + 4;
        hue = (hue * 60 + 360) % 360;
        if (hue < 14 || hue >= 338) return 'red';
        if (hue < 42) return l < 0.36 || (s < 0.6 && l < 0.5) ? 'brown' : 'orange';
        if (hue < 68) return l < 0.3 ? 'brown' : 'yellow';
        if (hue < 168) return 'green';
        if (hue < 200) return 'lightblue';
        if (hue < 258) return l > 0.6 ? 'lightblue' : 'blue';
        if (hue < 292) return 'purple';
        return l > 0.6 ? 'pink' : 'purple';
      };
      const count = {};
      const shades = {};
      let total = 0;
      for (let i = 0; i < d.length; i += 4) {
        // Flags that are not rectangles (Nepal) leave see-through corners: they are not counted.
        if (d[i + 3] < 128) continue;
        total++;
        const f = family(d[i], d[i + 1], d[i + 2]);
        count[f] = (count[f] ?? 0) + 1;
        // Shades are grouped a little, so anti-aliased edges don't win over the real colour.
        const key = `${d[i] >> 2},${d[i + 1] >> 2},${d[i + 2] >> 2}`;
        const m = (shades[f] ??= new Map());
        const e = m.get(key) ?? { n: 0, r: 0, g: 0, b: 0 };
        e.n++;
        e.r += d[i];
        e.g += d[i + 1];
        e.b += d[i + 2];
        m.set(key, e);
      }
      const out = Object.entries(count).map(([f, n]) => {
        let best = null;
        for (const e of shades[f].values()) if (!best || e.n > best.n) best = e;
        const hex = '#' + [best.r, best.g, best.b].map((v) => Math.round(v / best.n).toString(16).padStart(2, '0')).join('');
        return [f, (n / total) * 100, hex];
      });
      resolve(out.sort((a, b) => b[1] - a[1]));
    };
    img.onerror = () => reject(new Error('could not draw flag'));
    img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgText)));
  });
}

/**
 * Corrections after looking at every flag: golds that sit right on the line between yellow
 * and orange, and sky blues that are a little too deep for the "light blue" rule.
 */
const RENAME = {
  KI: { orange: 'yellow' },
  NR: { orange: 'yellow' },
  ME: { orange: 'yellow' },
  XK: { orange: 'yellow' },
  GT: { blue: 'lightblue' },
  TZ: { blue: 'lightblue' },
};

const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent('<!doctype html><html><body></body></html>');
const result = {};
for (const code of codes) {
  const svg = readFileSync(`${root}public/flags/${code}.svg`, 'utf8');
  const measured = await page.evaluate(measure, svg);
  // Apply the corrections, adding together families that become the same one.
  const merged = new Map();
  for (const [f0, pct, hex] of measured) {
    const f = RENAME[code.toUpperCase()]?.[f0] ?? f0;
    const e = merged.get(f);
    if (e) e[1] += pct;
    else merged.set(f, [f, pct, hex]);
  }
  const raw = [...merged.values()].sort((a, b) => b[1] - a[1]);
  // Whole numbers that add up to 100; families under 1.5% (thin outlines, tiny details) are left out.
  const kept = raw.filter(([, pct]) => pct >= 1.5);
  const sum = kept.reduce((n, [, pct]) => n + pct, 0);
  const scaled = kept.map(([f, pct, hex]) => ({ f, exact: (pct / sum) * 100, hex }));
  const rounded = scaled.map((x) => ({ ...x, pct: Math.floor(x.exact) }));
  let left = 100 - rounded.reduce((n, x) => n + x.pct, 0);
  for (const x of [...rounded].sort((a, b) => (b.exact % 1) - (a.exact % 1))) {
    if (left-- <= 0) break;
    x.pct++;
  }
  result[code.toUpperCase()] = rounded.filter((x) => x.pct > 0).sort((a, b) => b.pct - a.pct).map((x) => [x.f, x.pct, x.hex]);
}
await browser.close();

const lines = Object.entries(result)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([code, list]) => `  ${code}: [${list.map(([f, pct, hex]) => `['${f}', ${pct}, '${hex}']`).join(', ')}],`);
writeFileSync(
  root + 'src/data/flagColours.ts',
  `// Generated by scripts/build-flag-colours.mjs: do not edit by hand.
// How much of each colour every current flag has: [colour family, percent, the flag's own shade].
// The percents of a flag add up to 100; colours under about 1.5% (thin lines, tiny details) are left out.

export type ColourFamily = 'white' | 'black' | 'grey' | 'red' | 'orange' | 'yellow' | 'green' | 'lightblue' | 'blue' | 'purple' | 'pink' | 'brown';
export type FlagColour = [family: ColourFamily, percent: number, shade: string];

export const FLAG_COLOURS: Record<string, FlagColour[]> = {
${lines.join('\n')}
};
`,
);
console.log(`${codes.length} flags -> src/data/flagColours.ts`);
