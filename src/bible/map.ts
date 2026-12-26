// The Bible edition's map: a flat, old-style sheet of the lands of the Bible, drawn on a canvas.
//
// The land, lakes and rivers are turned into shapes once (public/data/bible-map.json, built by
// scripts/build-bible-map.mjs). After that, moving and zooming only changes how the canvas is
// stretched, so the map stays smooth on a phone however far in it goes. On top of the sheet come
// the names of lands and seas, place markers, the glowing place a question is about, lettered
// pins to choose between, and a journey that draws itself from stop to stop.
import type { Feature, FeatureCollection, LineString, MultiLineString, MultiPolygon, Polygon, Position } from 'geojson';
import { feature } from 'topojson-client';
import { store } from '../core/store';
import { FEATURES } from './data/features';
import { RELIEF, STREAMS } from './data/relief';
import { MAP_LABELS } from './labels';
import type { PlaceKind, TestamentChoice } from './types';

const RAD = Math.PI / 180;
/** Mercator: longitude stays as it is, latitude is stretched. North is up, so y grows southwards. */
const projY = (lat: number) => -Math.log(Math.tan(Math.PI / 4 + (lat * RAD) / 2)) / RAD;
const unprojY = (y: number) => (2 * Math.atan(Math.exp(-y * RAD)) - Math.PI / 2) / RAD;
const KM_PER_DEG = 111.32;

export type LonLat = [number, number];

export interface BibleMapData {
  land: Path2D;
  lakes: Path2D;
  rivers: Path2D;
  /** Rivers and lakes that can be lit up by name: 'river:Jordan', 'lake:Dead Sea'. */
  named: Map<string, Path2D>;
  /** west, south, east, north */
  sheet: [number, number, number, number];
}

let loading: Promise<BibleMapData> | null = null;
let loaded: BibleMapData | null = null;

function ringsOf(f: Feature<Polygon | MultiPolygon>): Position[][] {
  const g = f.geometry;
  if (!g) return [];
  return g.type === 'Polygon' ? g.coordinates : g.coordinates.flat();
}

function linesOf(f: Feature<LineString | MultiLineString>): Position[][] {
  const g = f.geometry;
  if (!g) return [];
  return g.type === 'LineString' ? [g.coordinates] : g.coordinates;
}

function trace(path: Path2D, pts: Position[], close: boolean): void {
  if (pts.length < 2) return;
  path.moveTo(pts[0][0], projY(pts[0][1]));
  for (let i = 1; i < pts.length; i++) path.lineTo(pts[i][0], projY(pts[i][1]));
  if (close) path.closePath();
}

export function loadBibleMap(): Promise<BibleMapData> {
  if (!loading) {
    loading = (async () => {
      const res = await fetch('data/bible-map.json');
      if (!res.ok) throw new Error('could not load the map');
      const topo = await res.json();
      const fc = (name: string) => feature(topo, topo.objects[name]) as unknown as FeatureCollection;
      const land = new Path2D();
      for (const f of fc('land').features) for (const ring of ringsOf(f as Feature<Polygon | MultiPolygon>)) trace(land, ring, true);
      const named = new Map<string, Path2D>();
      const byName = (key: string): Path2D => {
        let path = named.get(key);
        if (!path) named.set(key, (path = new Path2D()));
        return path;
      };
      const lakes = new Path2D();
      for (const f of fc('lakes').features) {
        const own = f.properties?.name ? byName(`lake:${f.properties.name}`) : null;
        for (const ring of ringsOf(f as Feature<Polygon | MultiPolygon>)) {
          trace(lakes, ring, true);
          if (own) trace(own, ring, true);
        }
      }
      const rivers = new Path2D();
      for (const f of fc('rivers').features) {
        const own = f.properties?.name ? byName(`river:${f.properties.name}`) : null;
        for (const line of linesOf(f as Feature<LineString | MultiLineString>)) {
          trace(rivers, line, false);
          if (own) trace(own, line, false);
        }
      }
      loaded = { land, lakes, rivers, named, sheet: topo.sheet };
      return loaded;
    })();
    // A failed download (bad connection) must not stick for the whole session.
    loading.catch(() => {
      loading = null;
    });
  }
  return loading;
}

export function bibleMapIfLoaded(): BibleMapData | null {
  return loaded;
}

/** Pictures of the ground's height, each with the corners it is stretched between (in map units). */
interface Ground {
  pictures: { img: ImageBitmap | HTMLImageElement; x: number; y: number; w: number; h: number }[];
  streams: Path2D;
}
let ground: Promise<Ground> | null = null;

export function loadGround(): Promise<Ground> {
  if (!ground) {
    ground = (async () => {
      const pictures = await Promise.all(
        RELIEF.map(async ({ src, box: [W, N, E, S] }) => {
          const img = new Image();
          img.src = src;
          await img.decode();
          // Opened out once, so that moving the map does not have to do it again and again.
          const open = typeof createImageBitmap === 'function' ? await createImageBitmap(img).catch(() => img) : img;
          return { img: open, x: W, y: projY(N), w: E - W, h: projY(S) - projY(N) };
        }),
      );
      const streams = new Path2D();
      for (const line of Object.values(STREAMS)) trace(streams, line, false);
      return { pictures, streams };
    })();
    ground.catch(() => {
      ground = null;
    });
  }
  return ground;
}

// ---------------------------------------------------------------- what can be put on the map

export interface MapMarker {
  id: string;
  ll: LonLat;
  kind: PlaceKind;
  /** The name, drawn beside the marker when given. */
  label?: string;
  /** 0 = a stop of the journey on show: named before anything else, over its line. 1 = always worth a name; higher numbers give way first when names would overlap. */
  rank?: number;
  /** Drawn in a colour of its own (an answer shown in green). */
  color?: string;
  /** Left off the map while it shows more ground than this (km across the shorter side). */
  maxSpan?: number;
}

export interface MapPin {
  id: string;
  ll: LonLat;
  color: string;
  letter: string;
  state?: 'right' | 'wrong' | 'dim';
  label?: string;
}

export interface RouteStop {
  ll: LonLat;
  /** The way here from the stop before set out by sea (drawn dashed). */
  sea?: boolean;
  /** Points the way here passes through. */
  via?: LonLat[];
  /**
   * The way here changes between land and sea part of the way along: after this many of the
   * `via` points (a road down to a harbour and then a voyage, or the other way about).
   */
  turnAt?: number;
  label?: string;
}

interface Leg {
  /** The line of this leg, in map units. */
  pts: [number, number][];
  /** Running length along `pts`, in map units. */
  len: number[];
  /** Stretches of the line by land or by sea: each runs from one index of `pts` to another. */
  runs: Array<{ from: number; to: number; sea: boolean }>;
}

export interface Highlight {
  ll: LonLat;
  /** A river or lake of the sheet that lights up in place of a ring: 'river:Nile'. */
  shape?: string;
  /** Seas, rivers and regions glow over an area this far across (km radius). */
  radiusKm?: number;
  color?: string;
  pulse?: boolean;
  label?: string;
}

export interface BibleMapOptions {
  interactive?: boolean;
  /** A small overview map: no names, no paper grain, one dot. */
  mini?: boolean;
  /** False leaves out the scale bar (pictures made from the map). */
  scale?: boolean;
  onTap?: (lonLat: LonLat, screen: [number, number]) => void;
  /** The map can be moved, zoomed and tapped from the keyboard (Explore). */
  keys?: boolean;
}

// ---------------------------------------------------------------- the look

const INK = '74, 56, 36';
const LOOK = {
  sea: ['#c3dedb', '#a8cfcd'],
  seaLine: 'rgba(70, 110, 120, 0.16)',
  land: '#faefcf',
  landEdge: 'rgba(214, 154, 44, 0.24)',
  coast: `rgba(${INK}, 0.75)`,
  lake: '#a8cfcd',
  river: 'rgba(86, 132, 150, 0.85)',
  regionText: 'rgba(110, 78, 44, 0.62)',
  seaText: 'rgba(52, 96, 112, 0.72)',
  regionTextOnGround: 'rgba(92, 62, 30, 0.9)',
  /** On the relief the names of water sit on brown and green, not on paper. */
  seaTextOnGround: 'rgba(30, 78, 98, 0.95)',
  range: 'rgba(98, 54, 20, 0.95)',
  plain: 'rgba(58, 88, 34, 0.98)',
  desert: 'rgba(140, 82, 16, 0.98)',
  placeText: '#3d2c1a',
  halo: 'rgba(253, 245, 222, 0.94)',
  marker: '#4a3824',
  target: '#c8452f',
  right: '#1f8a55',
  route: '#a3342a',
};
export const MAP_COLORS = { target: LOOK.target, right: LOOK.right, route: LOOK.route };

const SERIF = "'Source Serif 4', 'Iowan Old Style', Georgia, serif";
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Aged paper: a small tile of faint speckles, laid over the sheet. The same on every visit. */
let grain: HTMLCanvasElement | null = null;
function paperGrain(): HTMLCanvasElement {
  if (grain) return grain;
  const size = 160;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  let seed = 20260417;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 900; i++) {
    const dark = rnd() < 0.6;
    g.fillStyle = dark ? `rgba(96, 70, 38, ${0.015 + rnd() * 0.035})` : `rgba(255, 250, 235, ${0.04 + rnd() * 0.07})`;
    const r = 0.4 + rnd() * 1.3;
    g.beginPath();
    g.arc(rnd() * size, rnd() * size, r, 0, Math.PI * 2);
    g.fill();
  }
  grain = c;
  return c;
}

/** Smooths a line through its points (a Catmull-Rom curve), so a route looks drawn by hand. */
const SMOOTH_STEPS = 10;
function smooth(points: [number, number][], steps = SMOOTH_STEPS): [number, number][] {
  if (points.length < 3) return points;
  const out: [number, number][] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const t2 = t * t;
      const t3 = t2 * t;
      out.push([
        0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      ]);
    }
  }
  out.push(points[points.length - 1]);
  return out;
}

/** A leg bows a little to one side, so going out and coming back between two stops can both be seen. */
function bowed(a: [number, number], b: [number, number], side: number): [number, number][] {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const d = Math.hypot(dx, dy);
  if (d < 1e-6) return [a, b];
  const lift = d * 0.09 * side;
  return [a, [(a[0] + b[0]) / 2 - (dy / d) * lift, (a[1] + b[1]) / 2 + (dx / d) * lift], b];
}

/**
 * What a name is matched by against the names on the sheet: its telling words ('River Jordan'
 * gives 'jordan'), or the whole name when it has none ('The Great Sea', 'Red Sea').
 */
const PLAIN_WORDS = new Set(['the', 'of', 'sea', 'river', 'mount', 'land', 'great', 'and', 'valley', 'plain', 'city', 'lake', 'brook', 'mountains', 'hill', 'hills', 'country', 'desert', 'wilderness']);
function nameKeys(name: string): string[] {
  const plain = name.toLowerCase().replace(/[^a-z\s-]/g, ' ').replace(/\s+/g, ' ').trim();
  const words = plain.split(/[\s-]+/).filter((w) => w.length >= 4 && !PLAIN_WORDS.has(w));
  return words.length ? words : plain ? [plain] : [];
}

/** Whether a name written on the sheet gives away the name of a place: they share a telling word, or one holds the other. */
export function sharesName(written: string, name: string): boolean {
  const flat = (n: string) => ` ${n.toLowerCase().replace(/[^a-z]+/g, ' ').trim()} `;
  const [a, b] = [flat(written), flat(name)];
  if (a.includes(b) || b.includes(a)) return true;
  const keys = nameKeys(name);
  return nameKeys(written).some((w) => keys.some((x) => w.startsWith(x) || x.startsWith(w)));
}

/** How far a name may move to find clear ground, in letter heights: where it belongs first, then nearby. */
const NUDGES: [number, number][] = [[0, 0]];
for (const far of [1, 1.8]) for (const [dx, dy] of [[0, -1], [0, 1], [-1.4, 0], [1.4, 0], [-1.2, -1], [1.2, -1], [-1.2, 1], [1.2, 1]]) NUDGES.push([dx * far, dy * far]);

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
const overlaps = (a: Box, b: Box) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

export class BibleMap {
  readonly el: HTMLDivElement;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private data: BibleMapData;
  private opts: Required<Omit<BibleMapOptions, 'onTap' | 'keys'>> & Pick<BibleMapOptions, 'onTap'>;
  private w = 300;
  private h = 300;
  private dpr = 1;
  /** The middle of the view, in map units, and how many pixels one degree of longitude takes. */
  private cx = 35;
  private cy = projY(32);
  private k = 20;
  private sized = false;
  /** A view asked for before the map knew its size: applied as soon as it does. */
  private pendingView: (() => void) | null = null;

  private labels: TestamentChoice | null = 'both';
  /** Names kept off the sheet (a question must not have its answer written on the map). */
  private hidden: string[] = [];
  private markers: MapMarker[] = [];
  /** the names of the stops of the journey on show, written over its line */
  /** Where the names of the land that go before those of lesser places are written. */
  private reserved: Box[] = [];
  private overLine: { text: string; box: Box }[] = [];
  private pins: MapPin[] = [];
  /** The lie of the land, when it is on show, and whether its names are written too. */
  private ground: Ground | null = null;
  private groundNames = true;
  private highlight: (Highlight & { born: number }) | null = null;
  private legs: Leg[] = [];
  private routeStops: RouteStop[] = [];
  private routeColor = LOOK.route;
  private routeLabels = false;
  /** How far the route is drawn, in legs (2.5 = two legs and half of the third). */
  private progress = 0;
  private routeAnim: { from: number; to: number; start: number; dur: number; resolve: () => void } | null = null;
  private flash: { color: string; until: number } | null = null;

  private raf = 0;
  private running = false;
  private dirty = true;
  private destroyed = false;
  private flight: { start: number; dur: number; x0: number; y0: number; k0: number; x1: number; y1: number; k1: number; dip: number; resolve: () => void } | null = null;
  private pointers = new Map<number, { x: number; y: number }>();
  private drag: { t: number; moved: number; dist: number; k: number } | null = null;
  private velocity: [number, number] = [0, 0];
  private lastMove = 0;
  private ro: ResizeObserver;
  private probe: CanvasRenderingContext2D | null = null;
  private base: HTMLCanvasElement | null = null;
  private baseKey = '';
  private version = 0;

  constructor(data: BibleMapData, opts: BibleMapOptions = {}) {
    this.data = data;
    this.opts = { interactive: opts.interactive ?? true, mini: opts.mini ?? false, scale: opts.scale ?? true, onTap: opts.onTap };
    this.el = document.createElement('div');
    this.el.className = `bmap ${this.opts.mini ? 'bmap-mini' : ''}`;
    this.canvas = document.createElement('canvas');
    this.canvas.setAttribute('role', 'img');
    this.canvas.setAttribute('aria-label', 'Map of the lands of the Bible');
    this.el.appendChild(this.canvas);
    this.ctx = this.canvas.getContext('2d')!;
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(this.el);
    if (this.opts.interactive) this.bindPointers();
    if (opts.keys) this.bindKeys();
    this.start();
    // Names written before their typeface arrived are written again in it.
    const fonts = (document as Document & { fonts?: FontFaceSet }).fonts;
    void fonts?.ready.then(() => {
      if (!this.destroyed) this.changed();
    });
  }

  // -------------------------------------------------------------- size and view

  private resize(): void {
    const width = this.el.clientWidth;
    const height = this.el.clientHeight;
    if (width < 2 || height < 2) return;
    const first = !this.sized;
    this.w = width;
    this.h = height;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
    this.canvas.style.width = `${this.w}px`;
    this.canvas.style.height = `${this.h}px`;
    this.sized = true;
    if (first && this.pendingView) {
      this.pendingView();
      this.pendingView = null;
    }
    this.limit();
    this.dirty = true;
  }

  /** The closest the map goes in (about 100 m to a pixel) and the furthest out (the whole sheet). */
  private get kMax(): number {
    return 1100;
  }
  private get kMin(): number {
    const [W, S, E, N] = this.data.sheet;
    return Math.max(this.w / (E - W), this.h / (projY(S) - projY(N)));
  }

  /** Keeps the view on the sheet. */
  private limit(): void {
    const [W, S, E, N] = this.data.sheet;
    this.k = clamp(this.k, this.kMin, this.kMax);
    const hw = this.w / 2 / this.k;
    const hh = this.h / 2 / this.k;
    this.cx = clamp(this.cx, W + hw, Math.max(W + hw, E - hw));
    this.cy = clamp(this.cy, projY(N) + hh, Math.max(projY(N) + hh, projY(S) - hh));
  }

  /** How many km one pixel covers in the middle of the view. */
  get kmPerPixel(): number {
    return (KM_PER_DEG * Math.cos(unprojY(this.cy) * RAD)) / this.k;
  }

  /** How much ground the map shows across its shorter side, in km. */
  get spanKm(): number {
    return this.kmPerPixel * Math.min(this.w, this.h);
  }

  /** The middle of the view. */
  get center(): LonLat {
    return [this.cx, unprojY(this.cy)];
  }

  /** The scale that shows `spanKm` of ground across the shorter side of the map, around `lat`. */
  scaleFor(spanKm: number, lat: number): number {
    return (Math.min(this.w, this.h) * KM_PER_DEG * Math.cos(lat * RAD)) / spanKm;
  }

  /** The view that holds every point, with `pad` pixels to spare and no closer than `minSpanKm`. */
  frame(points: LonLat[], pad = 48, minSpanKm = 60): { center: LonLat; k: number } {
    let x0 = Infinity;
    let x1 = -Infinity;
    let y0 = Infinity;
    let y1 = -Infinity;
    for (const p of points) {
      const y = projY(p[1]);
      x0 = Math.min(x0, p[0]);
      x1 = Math.max(x1, p[0]);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    }
    const lat = unprojY((y0 + y1) / 2);
    const k = Math.min((this.w - pad * 2) / Math.max(x1 - x0, 1e-6), (this.h - pad * 2) / Math.max(y1 - y0, 1e-6), this.scaleFor(minSpanKm, lat));
    return { center: [(x0 + x1) / 2, lat], k: clamp(k, this.kMin, this.kMax) };
  }

  private whenSized(fn: () => void): void {
    if (this.sized) fn();
    else this.pendingView = fn;
  }

  jumpTo(center: LonLat, spanKm: number): void {
    this.whenSized(() => {
      this.flight?.resolve();
      this.flight = null;
      this.cx = center[0];
      this.cy = projY(center[1]);
      this.k = this.scaleFor(spanKm, center[1]);
      this.limit();
      this.dirty = true;
    });
  }

  jumpToFrame(points: LonLat[], pad?: number, minSpanKm?: number): void {
    this.whenSized(() => {
      const f = this.frame(points, pad, minSpanKm);
      this.cx = f.center[0];
      this.cy = projY(f.center[1]);
      this.k = f.k;
      this.limit();
      this.dirty = true;
    });
  }

  /** Glide to look at a point. A long way to go pulls the view back first, so the ground passing is seen. */
  flyTo(center: LonLat, spanKm: number, ms = 1300): Promise<void> {
    if (!this.sized) {
      this.jumpTo(center, spanKm);
      return Promise.resolve();
    }
    return this.fly(center[0], projY(center[1]), this.scaleFor(spanKm, center[1]), ms);
  }

  flyToFrame(points: LonLat[], ms = 1300, pad?: number, minSpanKm?: number): Promise<void> {
    if (!this.sized) {
      this.jumpToFrame(points, pad, minSpanKm);
      return Promise.resolve();
    }
    const f = this.frame(points, pad, minSpanKm);
    return this.fly(f.center[0], projY(f.center[1]), f.k, ms);
  }

  private fly(x1: number, y1: number, k1: number, ms: number): Promise<void> {
    k1 = clamp(k1, this.kMin, this.kMax);
    if (store.settings.reduceMotion) ms = Math.min(ms, 250);
    this.flight?.resolve();
    const far = Math.hypot(x1 - this.cx, y1 - this.cy) * Math.min(this.k, k1) / Math.max(1, Math.min(this.w, this.h));
    const dip = clamp(Math.log(Math.max(1, far)) * 0.55, 0, 1.6);
    return new Promise((resolve) => {
      this.flight = { start: performance.now(), dur: ms, x0: this.cx, y0: this.cy, k0: this.k, x1, y1, k1, dip, resolve };
      this.velocity = [0, 0];
      this.dirty = true;
    });
  }

  zoomBy(f: number): void {
    void this.fly(this.cx, this.cy, this.k * f, 350);
  }

  /** Screen position of a place. */
  project(ll: LonLat): [number, number] {
    return [(ll[0] - this.cx) * this.k + this.w / 2, (projY(ll[1]) - this.cy) * this.k + this.h / 2];
  }

  /** The place under a screen point. */
  invert(x: number, y: number): LonLat {
    return [(x - this.w / 2) / this.k + this.cx, unprojY((y - this.h / 2) / this.k + this.cy)];
  }

  /** The marker or pin nearest a screen point, if one is within reach of a fingertip. */
  hit(screen: [number, number], reach = 26): string | null {
    let best: string | null = null;
    let bestD = reach;
    const span = this.spanKm;
    for (const m of [...this.markers.filter((x) => !x.maxSpan || span <= x.maxSpan), ...this.pins]) {
      const s = this.project(m.ll);
      const d = Math.hypot(s[0] - screen[0], s[1] - screen[1]);
      if (d < bestD) {
        bestD = d;
        best = m.id;
      }
    }
    return best;
  }

  // -------------------------------------------------------------- what is shown

  /**
   * Which names of lands and seas are written on the sheet (null: none). Names in `hide` are
   * left off, along with any that share a word with them ("Jordan" hides "River Jordan").
   */
  setLabels(t: TestamentChoice | null, hide: string[] = []): void {
    this.labels = t;
    this.hidden = hide;
    this.changed();
  }

  /**
   * Mountains, valleys, deserts and the smaller rivers, unless the player has turned them off. The map is there to
   * use while the pictures are on their way; if they cannot be had it stays a plain sheet.
   */
  showGround(names = true): void {
    this.groundNames = names;
    const set = (g: Ground | null) => {
      if (this.destroyed || g === this.ground) return;
      this.ground = g;
      this.changed();
    };
    if (!store.settings.showGround) return set(null);
    void loadGround().then((g) => set(store.settings.showGround ? g : null), () => {});
  }

  setMarkers(markers: MapMarker[]): void {
    this.markers = markers;
    this.overLine = [];
    this.changed();
  }

  setPins(pins: MapPin[]): void {
    // The names on the sheet keep clear of the pins, so the sheet is drawn again.
    this.pins = pins;
    this.changed();
  }

  setHighlight(hl: Highlight | null): void {
    this.highlight = hl ? { ...hl, born: performance.now() } : null;
    this.changed();
  }

  setHighlightColor(color: string): void {
    if (this.highlight) this.highlight.color = color;
    this.dirty = true;
  }

  flashColor(color: string, ms = 600): void {
    this.flash = { color, until: performance.now() + ms };
  }

  /**
   * Lay out a journey. Nothing is drawn until `routeTo` says how far it has got.
   * With `labels`, each stop reached is named.
   */
  setRoute(stops: RouteStop[] | null, opts: { color?: string; labels?: boolean } = {}): void {
    this.routeAnim?.resolve();
    this.routeAnim = null;
    this.routeStops = stops ?? [];
    this.routeColor = opts.color ?? LOOK.route;
    this.routeLabels = !!opts.labels;
    this.progress = 0;
    this.legs = [];
    const seen = new Map<string, number>();
    for (let i = 1; i < this.routeStops.length; i++) {
      const a = this.routeStops[i - 1];
      const b = this.routeStops[i];
      const from: [number, number] = [a.ll[0], projY(a.ll[1])];
      const to: [number, number] = [b.ll[0], projY(b.ll[1])];
      let line: [number, number][];
      if (b.via?.length) line = [from, ...b.via.map((v) => [v[0], projY(v[1])] as [number, number]), to];
      else {
        // The same two stops joined a second time (there and back) bow the other way.
        const key = [a.ll.join(','), b.ll.join(',')].sort().join('|');
        const n = seen.get(key) ?? 0;
        seen.set(key, n + 1);
        line = bowed(from, to, n % 2 === 0 ? 1 : -1);
      }
      const pts = smooth(line);
      const len = [0];
      for (let j = 1; j < pts.length; j++) len.push(len[j - 1] + Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]));
      const last = pts.length - 1;
      // Each stretch between two points of the line became SMOOTH_STEPS points when it was smoothed.
      const turn = b.via?.length && b.turnAt ? Math.min(last, b.turnAt * SMOOTH_STEPS) : 0;
      const runs = turn > 0 && turn < last
        ? [{ from: 0, to: turn, sea: !!b.sea }, { from: turn, to: last, sea: !b.sea }]
        : [{ from: 0, to: last, sea: !!b.sea }];
      this.legs.push({ pts, len, runs });
    }
    this.dirty = true;
  }

  /** Draw the journey on as far as stop `index` (0 = only the start), taking `ms` to get there. */
  routeTo(index: number, ms = 900): Promise<void> {
    const to = clamp(index, 0, this.legs.length);
    this.routeAnim?.resolve();
    this.routeAnim = null;
    if (store.settings.reduceMotion || ms <= 0 || to <= this.progress) {
      this.progress = to;
      this.dirty = true;
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      this.routeAnim = { from: this.progress, to, start: performance.now(), dur: ms, resolve };
    });
  }

  get routeProgress(): number {
    return this.progress;
  }

  private changed(): void {
    this.version++;
    this.dirty = true;
  }

  // -------------------------------------------------------------- touch

  /** For people without a mouse or a finger on the screen: arrows move, + and - zoom, Enter taps the middle. */
  private bindKeys(): void {
    const c = this.canvas;
    c.tabIndex = 0;
    c.setAttribute('role', 'application');
    c.setAttribute('aria-label', 'Map of the lands of the Bible. Arrow keys move it, plus and minus zoom, and Enter picks the place in the middle.');
    c.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const step = 70 / this.k;
      const move: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
      if (move[e.key]) {
        this.velocity = [0, 0];
        this.cx += move[e.key][0];
        this.cy += move[e.key][1];
        this.limit();
        this.dirty = true;
      } else if (e.key === '+' || e.key === '=') this.zoomBy(1.6);
      else if (e.key === '-' || e.key === '_') this.zoomBy(1 / 1.6);
      else if (e.key === 'Enter' || e.key === ' ') {
        const r = c.getBoundingClientRect();
        this.opts.onTap?.(this.invert(r.width / 2, r.height / 2), [r.width / 2, r.height / 2]);
      } else return;
      e.preventDefault();
    });
  }

  private bindPointers(): void {
    const c = this.canvas;
    c.style.touchAction = 'none';
    c.addEventListener('pointerdown', (e) => {
      c.setPointerCapture(e.pointerId);
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      this.flight?.resolve();
      this.flight = null;
      this.velocity = [0, 0];
      this.drag = { t: performance.now(), moved: this.drag?.moved ?? 0, dist: this.pinchDistance(), k: this.k };
      if (this.pointers.size === 1) this.drag.moved = 0;
    });
    c.addEventListener('pointermove', (e) => {
      const prev = this.pointers.get(e.pointerId);
      if (!prev || !this.drag) return;
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.pointers.size >= 2) {
        const d = this.pinchDistance();
        if (this.drag.dist === 0) {
          this.drag.dist = d;
          this.drag.k = this.k;
        }
        const rect = this.canvas.getBoundingClientRect();
        const pts = [...this.pointers.values()];
        this.zoomAbout((pts[0].x + pts[1].x) / 2 - rect.left, (pts[0].y + pts[1].y) / 2 - rect.top, this.drag.k * (d / Math.max(1, this.drag.dist)));
        this.drag.moved += 100;
        return;
      }
      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      this.drag.moved += Math.abs(dx) + Math.abs(dy);
      this.cx -= dx / this.k;
      this.cy -= dy / this.k;
      this.limit();
      const now = performance.now();
      const dt = Math.max(1, now - this.lastMove);
      this.velocity = [-dx / this.k / dt, -dy / this.k / dt];
      this.lastMove = now;
      this.dirty = true;
    });
    const end = (e: PointerEvent) => {
      if (!this.pointers.has(e.pointerId)) return;
      this.pointers.delete(e.pointerId);
      if (this.pointers.size > 0) {
        if (this.drag) this.drag.dist = 0;
        return;
      }
      const d = this.drag;
      this.drag = null;
      if (d && d.moved < 10 && performance.now() - d.t < 500 && this.opts.onTap && e.type === 'pointerup') {
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        this.velocity = [0, 0];
        this.opts.onTap(this.invert(x, y), [x, y]);
      } else if (performance.now() - this.lastMove > 80) {
        this.velocity = [0, 0];
      }
    };
    c.addEventListener('pointerup', end);
    c.addEventListener('pointercancel', end);
    c.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const rect = this.canvas.getBoundingClientRect();
        this.flight?.resolve();
        this.flight = null;
        this.zoomAbout(e.clientX - rect.left, e.clientY - rect.top, this.k * Math.exp(-e.deltaY * 0.0015));
      },
      { passive: false },
    );
  }

  /** Zoom while the place under a screen point stays under it. */
  private zoomAbout(x: number, y: number, k: number): void {
    const before = [(x - this.w / 2) / this.k + this.cx, (y - this.h / 2) / this.k + this.cy];
    this.k = clamp(k, this.kMin, this.kMax);
    this.cx = before[0] - (x - this.w / 2) / this.k;
    this.cy = before[1] - (y - this.h / 2) / this.k;
    this.limit();
    this.dirty = true;
  }

  private pinchDistance(): number {
    const pts = [...this.pointers.values()];
    if (pts.length < 2) return 0;
    return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
  }

  // -------------------------------------------------------------- drawing

  private start(): void {
    this.running = true;
    const loop = (t: number) => {
      if (!this.running) return;
      this.tick(t);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  private tick(t: number): void {
    if (!this.sized) return;
    if (this.flight) {
      const f = this.flight;
      const u = Math.min(1, (t - f.start) / f.dur);
      const e = easeInOut(u);
      this.cx = f.x0 + (f.x1 - f.x0) * e;
      this.cy = f.y0 + (f.y1 - f.y0) * e;
      this.k = Math.exp(Math.log(f.k0) + (Math.log(f.k1) - Math.log(f.k0)) * e - f.dip * Math.sin(Math.PI * u));
      this.limit();
      this.dirty = true;
      if (u >= 1) {
        this.flight = null;
        f.resolve();
      }
    } else if (!this.drag && (Math.abs(this.velocity[0]) > 1e-6 || Math.abs(this.velocity[1]) > 1e-6)) {
      // A flick keeps the sheet sliding for a moment.
      this.cx += this.velocity[0] * 16;
      this.cy += this.velocity[1] * 16;
      this.velocity = [this.velocity[0] * 0.92, this.velocity[1] * 0.92];
      if (Math.hypot(this.velocity[0], this.velocity[1]) * this.k < 0.01) this.velocity = [0, 0];
      this.limit();
      this.dirty = true;
    }
    if (this.routeAnim) {
      const a = this.routeAnim;
      // A frame's time can be a little before the moment the animation was asked for.
      const u = clamp((t - a.start) / a.dur, 0, 1);
      this.progress = a.from + (a.to - a.from) * easeInOut(u);
      this.dirty = true;
      if (u >= 1) {
        this.routeAnim = null;
        a.resolve();
      }
    }
    const calm = store.settings.reduceMotion;
    const pulsing = (!!this.highlight && this.highlight.pulse !== false && !calm) || (!!this.flash && this.flash.until > t) || (this.legs.length > 0 && !calm);
    if (this.dirty || pulsing) {
      this.render(t);
      this.dirty = false;
    }
  }

  /** Puts the pen in map units: after this, shapes made in degrees land in the right place. */
  private mapSpace(ctx: CanvasRenderingContext2D): void {
    const s = this.dpr * this.k;
    ctx.setTransform(s, 0, 0, s, this.dpr * (this.w / 2 - this.cx * this.k), this.dpr * (this.h / 2 - this.cy * this.k));
  }

  private screenSpace(ctx: CanvasRenderingContext2D): void {
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  /** The sheet itself: sea, land, lakes, rivers and their names. Redrawn only when the view changes. */
  private renderBase(ctx: CanvasRenderingContext2D, moving: boolean): void {
    const { w, h, k } = this;
    const mini = this.opts.mini;
    this.screenSpace(ctx);
    const sea = ctx.createLinearGradient(0, 0, 0, h);
    sea.addColorStop(0, LOOK.sea[0]);
    sea.addColorStop(1, LOOK.sea[1]);
    ctx.fillStyle = sea;
    ctx.fillRect(0, 0, w, h);

    this.mapSpace(ctx);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    // The water darkens towards the shore, the way old charts shade their coasts.
    if (!mini && !moving) {
      for (const [px, alpha] of [[16, 0.07], [9, 0.09], [4, 0.12]] as const) {
        ctx.strokeStyle = `rgba(62, 104, 116, ${alpha})`;
        ctx.lineWidth = px / k;
        ctx.stroke(this.data.land);
      }
    }
    ctx.fillStyle = LOOK.land;
    ctx.fill(this.data.land, 'evenodd');
    if (this.ground) {
      ctx.imageSmoothingQuality = moving ? 'low' : 'high';
      const [halfW, halfH] = [this.w / 2 / k, this.h / 2 / k];
      for (const p of this.ground.pictures) {
        if (p.x > this.cx + halfW || p.x + p.w < this.cx - halfW || p.y > this.cy + halfH || p.y + p.h < this.cy - halfH) continue;
        // Drawn out far beyond its own size a picture is only a blur, so it steps back.
        ctx.globalAlpha = clamp(1.3 - (k * p.w) / p.img.width / 12, 0.45, 1);
        ctx.drawImage(p.img, p.x, p.y, p.w, p.h);
      }
      ctx.globalAlpha = 1;
    }
    // A warm tint just inside the coast, like hand-coloured paper.
    if (!mini && !moving) {
      ctx.save();
      ctx.clip(this.data.land, 'evenodd');
      ctx.strokeStyle = LOOK.landEdge;
      ctx.lineWidth = 14 / k;
      ctx.stroke(this.data.land);
      ctx.restore();
    }
    // Rivers first, so a lake covers the line of the river that runs through it.
    ctx.strokeStyle = LOOK.river;
    ctx.lineWidth = (mini ? 0.6 : clamp(0.9 + Math.log10(k) * 0.5, 1, 2.2)) / k;
    ctx.stroke(this.data.rivers);
    if (this.ground && this.spanKm < 700) {
      ctx.lineWidth = 1.1 / k;
      ctx.stroke(this.ground.streams);
    }
    ctx.fillStyle = LOOK.lake;
    ctx.fill(this.data.lakes, 'evenodd');
    ctx.strokeStyle = LOOK.coast;
    ctx.lineWidth = (mini ? 0.5 : 0.9) / k;
    ctx.stroke(this.data.land);
    ctx.stroke(this.data.lakes);

    this.screenSpace(ctx);
    if (!mini) {
      const pattern = ctx.createPattern(paperGrain(), 'repeat');
      if (pattern) {
        ctx.fillStyle = pattern;
        ctx.fillRect(0, 0, w, h);
      }
      const edge = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.hypot(w, h) * 0.62);
      edge.addColorStop(0, 'rgba(70, 48, 20, 0)');
      edge.addColorStop(1, 'rgba(150, 96, 20, 0.13)');
      ctx.fillStyle = edge;
      ctx.fillRect(0, 0, w, h);
      this.renderNames(ctx);
      this.renderMarkers(ctx);
      if (this.opts.scale) this.renderScale(ctx);
    }
  }

  /** Text with its letters set apart, centred on a point. */
  private spaced(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, gap: number): void {
    const widths = [...text].map((ch) => ctx.measureText(ch).width);
    let at = x - (widths.reduce((a, b) => a + b, 0) + gap * (widths.length - 1)) / 2;
    [...text].forEach((ch, i) => {
      ctx.strokeText(ch, at, y);
      ctx.fillText(ch, at, y);
      at += widths[i] + gap;
    });
  }

  /**
   * What a name of a land or sea must not be written across: the places and their names, the pins,
   * the ring round the answer and the scale bar (`solid`), and, less strictly, the line of a journey.
   */
  private obstacles(ctx: CanvasRenderingContext2D, upTo = Infinity): { solid: Box[]; line: [number, number][] } {
    const solid = this.renderMarkers(ctx, true, upTo);
    solid.push({ x: 0, y: this.h - 32, w: this.scaleWidth() + 24, h: 32 });
    for (const p of this.pins) {
      const [x, y] = this.project(p.ll);
      solid.push({ x: x - 15, y: y - 40, w: 30, h: 42 });
      if (p.label) {
        ctx.font = `600 ${12.5 * (store.settings.bigText ? 1.12 : 1)}px ${SERIF}`;
        const wide = ctx.measureText(p.label).width + 12;
        solid.push({ x: x - wide / 2, y: y + 4, w: wide, h: 24 });
      }
    }
    const hl = this.highlight;
    if (hl && !hl.shape && !hl.radiusKm) {
      const [x, y] = this.project(hl.ll);
      solid.push({ x: x - 25, y: y - 25, w: 50, h: 50 });
      if (hl.label) {
        ctx.font = `600 ${14 * (store.settings.bigText ? 1.12 : 1)}px ${SERIF}`;
        const wide = ctx.measureText(hl.label).width + 12;
        solid.push({ x: x - wide / 2, y: y + 14, w: wide, h: 34 });
      }
    }
    const line = this.routeLine();
    for (const stop of this.routeStops) {
      const [x, y] = this.project(stop.ll);
      solid.push({ x: x - 7, y: y - 7, w: 14, h: 14 });
    }
    return { solid, line };
  }

  /** The journey's line on screen, as a point every few pixels. */
  private routeLine(): [number, number][] {
    const line: [number, number][] = [];
    for (const leg of this.legs) {
      // A point every few pixels, so a long straight stretch counts all the way along.
      const total = leg.len[leg.len.length - 1];
      const n = clamp(Math.ceil((total * this.k) / 8), 1, 400);
      for (let i = 0; i <= n; i++) {
        const { p } = this.along(leg, i / n);
        line.push([(p[0] - this.cx) * this.k + this.w / 2, (p[1] - this.cy) * this.k + this.h / 2]);
      }
    }
    return line;
  }

  /**
   * The names of lands and seas for the chosen testament, each only at the scales where it helps.
   * Bigger names are written first. A name moves a little to keep clear of what is on the map, and
   * is left out where it would still run into something, or where a marker already carries it.
   */
  private renderNames(ctx: CanvasRenderingContext2D): void {
    this.reserved = [];
    if (!this.labels) return;
    const span = this.spanKm;
    const taken = new Set<string>();
    for (const m of this.markers) if (m.label) taken.add(m.label.toLowerCase());
    for (const p of this.pins) if (p.label) taken.add(p.label.toLowerCase());
    if (this.highlight?.label) taken.add(this.highlight.label.toLowerCase());
    const big = store.settings.bigText ? 1.12 : 1;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.lineJoin = 'round';
    const wanted = (this.ground && this.groundNames ? [...MAP_LABELS, ...FEATURES] : MAP_LABELS)
      .filter((l) => {
        if (span < l.show[0] || span > l.show[1]) return false;
        if (l.t !== 'both' && this.labels !== 'both' && l.t !== this.labels) return false;
        if (l.only && this.labels === 'both') return false;
        if (this.hidden.some((name) => sharesName(l.text, name))) return false;
        return !taken.has(l.text.replace('\n', ' ').toLowerCase());
      })
      .map((l, i) => ({ l, i }))
      .sort((a, b) => Number(!!b.l.first) - Number(!!a.l.first) || (b.l.size ?? 13) - (a.l.size ?? 13) || a.i - b.i);
    type Bounds = [number, number, number, number];
    const placed: Bounds[] = [];
    let { solid, line } = this.obstacles(ctx, wanted[0]?.l.first ? 1 : Infinity);
    let ahead = !!wanted[0]?.l.first;
    for (const { l } of wanted) {
      if (ahead && !l.first) {
        // The names of the lesser places come next: the rest of the land's names keep clear of those as well.
        ahead = false;
        ({ solid, line } = this.obstacles(ctx));
      }
      const [x0, y0] = this.project(l.ll);
      if (x0 < -200 || x0 > this.w + 200 || y0 < -200 || y0 > this.h + 200) continue;
      const land = l.kind === 'land';
      const size = (l.size ?? 13) * big;
      const gap = size * 0.22;
      ctx.font = land ? `600 ${size}px ${SERIF}` : `italic 400 ${size}px ${SERIF}`;
      const lines = (land ? l.text.toUpperCase() : l.text).split('\n');
      const widths = lines.map((line) => ctx.measureText(line).width + (land ? gap * (line.length - 1) : 0));
      const bw = Math.max(...widths);
      const bh = lines.length * size * 1.15;
      // Where it belongs if that is clear, or a little to one side.
      let best: { x: number; y: number; boxes: Bounds[]; cost: number } | null = null;
      // A turned name is kept clear of others piece by piece: one box round it all would be mostly empty.
      const turn = (l.angle ?? 0) * RAD;
      const pieces = turn ? Math.ceil(bw / bh) : 1;
      const pw = turn ? (bw / pieces) * Math.abs(Math.cos(turn)) + bh * Math.abs(Math.sin(turn)) : bw;
      const ph = turn ? (bw / pieces) * Math.abs(Math.sin(turn)) + bh * Math.abs(Math.cos(turn)) : bh;
      const peak = l.kind === 'peak';
      // The name of a peak belongs to one spot: above it, or a little further off.
      for (const [ox, oy] of peak ? [[0, -1], [0, 1.1]] : l.on ? NUDGES.slice(0, 9) : NUDGES) {
        const x = x0 + ox * size;
        const y = y0 + oy * size;
        const boxes = Array.from({ length: pieces }, (_, i): Bounds => {
          const along = ((i + 0.5) / pieces - 0.5) * bw;
          const bx = x + along * Math.cos(turn);
          const by = y + along * Math.sin(turn);
          return [bx - pw / 2 - (turn ? 1 : 5), by - ph / 2 - 2, bx + pw / 2 + (turn ? 1 : 5), by + ph / 2 + 2];
        });
        if (peak) boxes.push([x0 - 6, y0 - 6, x0 + 6, y0 + 4]);
        // A name running off the sheet reads as a mistake, so it waits until it fits.
        if (boxes.some((b) => b[0] < 0 || b[2] > this.w || b[1] < 0 || b[3] > this.h)) continue;
        if (placed.some((o) => boxes.some((b) => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]))) continue;
        if (solid.some((o) => boxes.some((b) => b[0] < o.x + o.w && b[2] > o.x && b[1] < o.y + o.h && b[3] > o.y))) continue;
        if (l.on && !this.staysOn(l.on, boxes)) continue;
        const crossed = line.filter(([px, py]) => boxes.some((b) => px > b[0] && px < b[2] && py > b[1] && py < b[3])).length;
        const cost = crossed * 3 + Math.hypot(ox, oy);
        if (!best || cost < best.cost) best = { x, y, boxes, cost };
      }
      if (!best) continue;
      const { x, y } = best;
      placed.push(...best.boxes);
      if (l.first) this.reserved.push(...best.boxes.map(([a, b, c, d]) => ({ x: a, y: b, w: c - a, h: d - b })));
      const inks = { land: this.ground ? LOOK.regionTextOnGround : LOOK.regionText, sea: this.ground ? LOOK.seaTextOnGround : LOOK.seaText, range: LOOK.range, peak: LOOK.range, plain: LOOK.plain, desert: LOOK.desert };
      ctx.fillStyle = inks[l.kind];
      ctx.strokeStyle = l.kind === 'sea' && !this.ground ? 'rgba(200, 220, 216, 0.55)' : this.ground ? 'rgba(250, 240, 212, 0.7)' : 'rgba(240, 228, 198, 0.55)';
      ctx.lineWidth = 2.5;
      if (peak) {
        ctx.beginPath();
        ctx.moveTo(x0 - 5, y0 + 3.5);
        ctx.lineTo(x0, y0 - 5);
        ctx.lineTo(x0 + 5, y0 + 3.5);
        ctx.closePath();
        ctx.stroke();
        ctx.fill();
      }
      if (turn) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(turn);
        ctx.strokeText(l.text, -bw / 2, 0);
        ctx.fillText(l.text, -bw / 2, 0);
        ctx.restore();
        continue;
      }
      lines.forEach((line, i) => {
        const yy = y + (i - (lines.length - 1) / 2) * size * 1.15;
        if (land) this.spaced(ctx, line, x, yy, gap);
        else {
          ctx.strokeText(line, x - widths[i] / 2, yy);
          ctx.fillText(line, x - widths[i] / 2, yy);
        }
      });
    }
  }

  /** Whether a name lies on land from end to end, or has its middle in the water. */
  private staysOn(on: 'land' | 'water', boxes: [number, number, number, number][]): boolean {
    const ctx = (this.probe ??= document.createElement('canvas').getContext('2d')!);
    const land = ([a, b, c, d]: [number, number, number, number]) => {
      const [x, y] = [((a + c) / 2 - this.w / 2) / this.k + this.cx, ((b + d) / 2 - this.h / 2) / this.k + this.cy];
      return ctx.isPointInPath(this.data.land, x, y, 'evenodd');
    };
    const [a, b, c, d] = boxes[0];
    if (on === 'water') return !land(boxes[0]);
    return boxes.length > 1 ? boxes.every(land) : land([a, b, a + 12, d]) && land([c - 12, b, c, d]);
  }

  private drawMarker(ctx: CanvasRenderingContext2D, kind: PlaceKind, x: number, y: number, color: string, big = false): void {
    const s = big ? 1.35 : 1;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    if (kind === 'mountain') {
      // A little peak, as old maps draw their hills.
      ctx.beginPath();
      ctx.moveTo(x - 7 * s, y + 4 * s);
      ctx.lineTo(x - 1 * s, y - 6 * s);
      ctx.lineTo(x + 2 * s, y - 2 * s);
      ctx.lineTo(x + 4 * s, y - 4 * s);
      ctx.lineTo(x + 8 * s, y + 4 * s);
      ctx.strokeStyle = LOOK.halo;
      ctx.lineWidth = 4 * s;
      ctx.stroke();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.8 * s;
      ctx.stroke();
      return;
    }
    if (kind === 'water') {
      for (const dy of [-2.5, 2.5]) {
        ctx.beginPath();
        ctx.moveTo(x - 7 * s, y + dy * s);
        ctx.quadraticCurveTo(x - 3.5 * s, y + (dy - 3) * s, x, y + dy * s);
        ctx.quadraticCurveTo(x + 3.5 * s, y + (dy + 3) * s, x + 7 * s, y + dy * s);
        ctx.strokeStyle = LOOK.halo;
        ctx.lineWidth = 3.6 * s;
        ctx.stroke();
        ctx.strokeStyle = color === LOOK.marker ? '#3f7184' : color;
        ctx.lineWidth = 1.6 * s;
        ctx.stroke();
      }
      return;
    }
    if (kind === 'region') {
      ctx.beginPath();
      ctx.rect(x - 3.5 * s, y - 3.5 * s, 7 * s, 7 * s);
      ctx.fillStyle = LOOK.halo;
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.6 * s;
      ctx.stroke();
      return;
    }
    ctx.beginPath();
    ctx.arc(x, y, (kind === 'island' ? 4 : 3.6) * s, 0, Math.PI * 2);
    ctx.fillStyle = kind === 'island' ? LOOK.halo : color;
    ctx.fill();
    ctx.strokeStyle = kind === 'island' ? color : LOOK.halo;
    ctx.lineWidth = (kind === 'island' ? 1.8 : 1.4) * s;
    ctx.stroke();
  }

  /** A name beside a point, moved to whichever side is free; given up when no side is (unless `force`). */
  private placeLabel(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, taken: Box[], force: boolean, color = LOOK.placeText, size = 12.5, measure = false): boolean {
    const px = size * (store.settings.bigText ? 1.12 : 1);
    ctx.font = `600 ${px}px ${SERIF}`;
    const wd = ctx.measureText(text).width;
    const hgt = px * 1.2;
    const gap = 9;
    const spots: [number, number][] = [
      [x + gap, y - hgt / 2],
      [x - gap - wd, y - hgt / 2],
      [x - wd / 2, y - gap - hgt],
      [x - wd / 2, y + gap],
      [x + gap, y - gap - hgt],
      [x + gap, y + gap * 0.6],
    ];
    let spot: Box | null = null;
    for (const [bx, by] of spots) {
      const box = { x: bx - 2, y: by - 1, w: wd + 4, h: hgt + 2 };
      if (box.x < 2 || box.x + box.w > this.w - 2 || box.y < 2 || box.y + box.h > this.h - 2) continue;
      if (taken.some((t) => overlaps(t, box))) continue;
      spot = box;
      break;
    }
    if (!spot) {
      if (!force) return false;
      spot = { x: clamp(x + gap - 2, 2, Math.max(2, this.w - wd - 6)), y: clamp(y - hgt / 2 - 1, 2, Math.max(2, this.h - hgt - 4)), w: wd + 4, h: hgt + 2 };
    }
    taken.push(spot);
    if (!measure) this.writeLabel(ctx, text, spot, color, px);
    return true;
  }

  private writeLabel(ctx: CanvasRenderingContext2D, text: string, spot: Box, color: string, px: number): void {
    ctx.font = `600 ${px}px ${SERIF}`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = LOOK.halo;
    ctx.lineWidth = 3.5;
    ctx.strokeText(text, spot.x + 2, spot.y + spot.h / 2);
    ctx.fillStyle = color;
    ctx.fillText(text, spot.x + 2, spot.y + spot.h / 2);
  }

  /** The places and their names; with `measure`, only where they will go, with nothing drawn (and no names above rank `upTo`). */
  private renderMarkers(ctx: CanvasRenderingContext2D, measure = false, upTo = Infinity): Box[] {
    const taken: Box[] = [];
    if (!this.markers.length) return taken;
    const span = this.spanKm;
    const shown = this.markers
      .filter((m) => !m.maxSpan || span <= m.maxSpan)
      .map((m) => ({ m, s: this.project(m.ll) }))
      .filter(({ s }) => s[0] > -20 && s[0] < this.w + 20 && s[1] > -20 && s[1] < this.h + 20);
    const dot = (p: [number, number]): Box => ({ x: p[0] - 6, y: p[1] - 6, w: 12, h: 12 });
    // No name is written across the scale bar.
    taken.push({ x: 0, y: this.h - 32, w: this.scaleWidth() + 24, h: 32 });
    // Nor across the name of the place that is lit up, which is written under its ring.
    const lit = this.highlight;
    if (lit?.label) {
      const [x, y] = this.project(lit.ll);
      const half = lit.label.length * 4.5 + 6;
      taken.push({ x: x - 24, y: y - 24, w: 48, h: 48 }, { x: x - half, y: y + 14, w: half * 2, h: 34 });
    }
    // The stops of a journey come first. Their names keep off its line where they can; where they cannot
    // they are written over it. Every other place gives way to them, and to the line.
    const stops = shown.filter(({ m }) => m.rank === 0);
    const rest = shown.filter(({ m }) => m.rank !== 0);
    const line: Box[] = stops.length ? this.routeLine().map(([x, y]) => ({ x: x - 3, y: y - 3, w: 6, h: 6 })) : [];
    for (const { s } of stops) taken.push(dot(s));
    const over: { text: string; box: Box }[] = [];
    for (const { m, s } of stops) {
      if (!m.label) continue;
      for (const keepOff of [[...taken, ...line], [...taken]]) {
        if (!this.placeLabel(ctx, m.label, s[0], s[1], keepOff, false, LOOK.placeText, 12.5, true)) continue;
        const box = keepOff[keepOff.length - 1];
        taken.push(box);
        over.push({ text: m.label, box });
        break;
      }
    }
    if (!measure) this.overLine = over;
    const clear = stops.length ? rest.filter(({ s }) => !taken.some((t) => overlaps(t, dot(s)))) : rest;
    for (const { s } of clear) taken.push(dot(s));
    if (!measure) for (const { m, s } of clear) this.drawMarker(ctx, m.kind, s[0], s[1], m.color ?? LOOK.marker, !!m.color);
    // The best-known places get their names first; the rest fit in where there is room.
    const blocked = [...taken, ...line];
    let best = true;
    for (const { m, s } of [...clear].sort((a, b) => (a.m.rank ?? 2) - (b.m.rank ?? 2))) {
      if ((m.rank ?? 2) > upTo) break;
      if (best && (m.rank ?? 2) > 1) {
        best = false;
        blocked.push(...this.reserved);
      }
      if (m.label && this.placeLabel(ctx, m.label, s[0], s[1], blocked, !!m.color, m.color ? '#14603a' : LOOK.placeText, 12.5, measure)) taken.push(blocked[blocked.length - 1]);
    }
    return taken;
  }

  /** The scale bar's length on screen, and the round number of km it stands for. */
  private scaleKm(): number {
    const want = this.kmPerPixel * 90;
    const steps = [5, 10, 20, 50, 100, 200, 500, 1000, 2000];
    return steps.reduce((best, s) => (Math.abs(s - want) < Math.abs(best - want) ? s : best), steps[0]);
  }
  private scaleWidth(): number {
    return this.scaleKm() / this.kmPerPixel;
  }

  /** A scale bar in the corner: a round number of km, and the same in miles. */
  private renderScale(ctx: CanvasRenderingContext2D): void {
    const kmpp = this.kmPerPixel;
    const km = this.scaleKm();
    const px = km / kmpp;
    const x = 12;
    const y = this.h - 14;
    ctx.strokeStyle = `rgba(${INK}, 0.7)`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x, y - 4);
    ctx.lineTo(x, y);
    ctx.lineTo(x + px, y);
    ctx.lineTo(x + px, y - 4);
    ctx.stroke();
    ctx.font = `500 10.5px 'Inter', system-ui, sans-serif`;
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    ctx.strokeStyle = 'rgba(240, 228, 198, 0.7)';
    ctx.lineWidth = 2.5;
    const text = `${km} km · ${Math.round(km * 0.621371)} mi`;
    ctx.strokeText(text, x + 4, y - 5);
    ctx.fillStyle = `rgba(${INK}, 0.85)`;
    ctx.fillText(text, x + 4, y - 5);
  }

  /** The point `at` of the way along a leg (0-1), in map units, and the direction of travel there. */
  private along(leg: Leg, at: number): { p: [number, number]; a: number; i: number } {
    const total = leg.len[leg.len.length - 1];
    const want = total * clamp(at, 0, 1);
    let i = 1;
    while (i < leg.len.length - 1 && leg.len[i] < want) i++;
    const seg = leg.len[i] - leg.len[i - 1] || 1;
    const f = (want - leg.len[i - 1]) / seg;
    const a = leg.pts[i - 1];
    const b = leg.pts[i];
    return { p: [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], a: Math.atan2(b[1] - a[1], b[0] - a[0]), i };
  }

  private renderRoute(ctx: CanvasRenderingContext2D, t: number): void {
    if (!this.routeStops.length) return;
    const k = this.k;
    const progress = Math.max(0, this.progress);
    const done = Math.floor(progress + 1e-6);
    const part = progress - done;
    const color = this.routeColor;
    // The line so far: land in a solid stroke, sea in dashes, on a pale edge so it stands off the map.
    this.mapSpace(ctx);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < this.legs.length && i <= done; i++) {
        const leg = this.legs[i];
        const frac = i < done ? 1 : part;
        if (frac <= 0) continue;
        const end = frac >= 1 ? null : this.along(leg, frac);
        // `end.i` is the first point of the line not yet reached.
        const stop = end ? end.i - 1 : leg.pts.length - 1;
        for (const run of leg.runs) {
          if (run.from > stop) break;
          const to = Math.min(run.to, stop);
          ctx.beginPath();
          ctx.moveTo(leg.pts[run.from][0], leg.pts[run.from][1]);
          for (let j = run.from + 1; j <= to; j++) ctx.lineTo(leg.pts[j][0], leg.pts[j][1]);
          if (end && run.to > stop) ctx.lineTo(end.p[0], end.p[1]);
          if (pass === 0) {
            ctx.setLineDash([]);
            ctx.strokeStyle = 'rgba(248, 240, 220, 0.85)';
            ctx.lineWidth = 6 / k;
          } else {
            ctx.setLineDash(run.sea ? [7 / k, 6 / k] : []);
            ctx.strokeStyle = color;
            ctx.lineWidth = 2.8 / k;
          }
          ctx.stroke();
        }
      }
    }
    ctx.setLineDash([]);
    this.screenSpace(ctx);
    const toScreen = (p: [number, number]): [number, number] => [(p[0] - this.cx) * k + this.w / 2, (p[1] - this.cy) * k + this.h / 2];
    // An arrowhead half-way along every finished leg shows which way the journey went.
    for (let i = 0; i < done && i < this.legs.length; i++) {
      const leg = this.legs[i];
      const total = leg.len[leg.len.length - 1] * k;
      if (total < 46) continue;
      const mid = this.along(leg, 0.5);
      const [x, y] = toScreen(mid.p);
      this.arrow(ctx, x, y, mid.a, color, 6.5);
    }
    // Stops reached so far, numbered in the order they were reached.
    const taken: Box[] = [];
    const reached = Math.min(this.routeStops.length - 1, done);
    const firstAt = new Map<string, number>();
    this.routeStops.forEach((s, i) => {
      const key = s.ll.join(',');
      if (!firstAt.has(key)) firstAt.set(key, i);
    });
    for (let i = 0; i <= reached; i++) {
      const s = this.routeStops[i];
      const [x, y] = this.project(s.ll);
      taken.push({ x: x - 6, y: y - 6, w: 12, h: 12 });
    }
    for (let i = 0; i <= reached; i++) {
      const s = this.routeStops[i];
      // A place visited twice is marked once.
      if (firstAt.get(s.ll.join(',')) !== i) continue;
      const [x, y] = this.project(s.ll);
      const here = i === reached && part < 0.02;
      ctx.beginPath();
      ctx.arc(x, y, here ? 6.5 : 5, 0, Math.PI * 2);
      ctx.fillStyle = i === 0 ? '#fff8e6' : color;
      ctx.fill();
      ctx.strokeStyle = i === 0 ? color : '#fff8e6';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    if (this.routeLabels) {
      for (let i = reached; i >= 0; i--) {
        const s = this.routeStops[i];
        if (!s.label || firstAt.get(s.ll.join(',')) !== i) continue;
        const [x, y] = this.project(s.ll);
        this.placeLabel(ctx, s.label, x, y, taken, i === reached, LOOK.placeText, 12.5);
      }
    }
    // The traveller: a dot at the head of the line, with a ring that breathes.
    if (this.legs.length) {
      const leg = this.legs[Math.min(done, this.legs.length - 1)];
      const head = done >= this.legs.length ? this.along(leg, 1) : this.along(leg, part);
      const [x, y] = toScreen(head.p);
      const pulse = store.settings.reduceMotion ? 0.5 : 0.5 + 0.5 * Math.sin(t / 280);
      ctx.beginPath();
      ctx.arc(x, y, 9 + 4 * pulse, 0, Math.PI * 2);
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.5 - 0.3 * pulse;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.globalAlpha = 1;
      if (part > 0.02 && done < this.legs.length) this.arrow(ctx, x, y, head.a, color, 8);
    }
  }

  private arrow(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, color: string, size: number): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(size, 0);
    ctx.lineTo(-size * 0.7, -size * 0.72);
    ctx.lineTo(-size * 0.25, 0);
    ctx.lineTo(-size * 0.7, size * 0.72);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = '#fff8e6';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();
  }

  private renderHighlight(ctx: CanvasRenderingContext2D, t: number): void {
    const hl = this.highlight;
    if (!hl) return;
    const [x, y] = this.project(hl.ll);
    const color = hl.color ?? LOOK.target;
    const mini = this.opts.mini;
    const pulse = hl.pulse !== false && !store.settings.reduceMotion ? 0.5 + 0.5 * Math.sin((t - hl.born) / 260) : 1;
    const shape = hl.shape && !mini ? this.data.named.get(hl.shape) : undefined;
    if (shape) {
      // A river or a lake drawn on the sheet: the water itself lights up.
      const lake = hl.shape!.startsWith('lake:');
      ctx.save();
      this.mapSpace(ctx);
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.22 + 0.14 * pulse;
      ctx.lineWidth = (lake ? 12 : 15) / this.k;
      ctx.stroke(shape);
      if (lake) {
        ctx.globalAlpha = 0.5 + 0.2 * pulse;
        ctx.fillStyle = color;
        ctx.fill(shape, 'evenodd');
      }
      ctx.globalAlpha = 0.95;
      ctx.lineWidth = (lake ? 2.2 : 3.4) / this.k;
      ctx.stroke(shape);
      if (!lake) {
        // A river's line runs on through the lakes it feeds: the lakes go back over it.
        ctx.globalAlpha = 1;
        ctx.fillStyle = LOOK.lake;
        ctx.fill(this.data.lakes, 'evenodd');
        ctx.strokeStyle = LOOK.coast;
        ctx.lineWidth = 0.9 / this.k;
        ctx.stroke(this.data.lakes);
      }
      this.screenSpace(ctx);
      ctx.restore();
      if (hl.label) this.placeLabel(ctx, hl.label, x, y + 12, [{ x: x - 10, y: y - 10, w: 20, h: 20 }], true, '#14603a', 14);
      return;
    }
    if (hl.radiusKm && !mini) {
      // A sea, a river or a whole land: the glow covers it.
      const r = Math.max(22, hl.radiusKm / this.kmPerPixel);
      const glow = ctx.createRadialGradient(x, y, r * 0.2, x, y, r);
      glow.addColorStop(0, color);
      glow.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.save();
      ctx.globalAlpha = 0.3 + 0.16 * pulse;
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.8;
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, r * 0.82, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      // A land or a sea is not a point: no ring in the middle, only its name if it has earned one.
      if (hl.label) this.placeLabel(ctx, hl.label, x, y, [], true, '#14603a', 14);
      return;
    }
    const rr = mini ? 4.5 + 1.5 * pulse : 13 + 6 * pulse;
    ctx.beginPath();
    ctx.arc(x, y, rr + (mini ? 2 : 4.5), 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 250, 235, 0.9)';
    ctx.lineWidth = mini ? 1.2 : 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, rr, 0, Math.PI * 2);
    ctx.strokeStyle = color;
    ctx.lineWidth = mini ? 2.2 : 3.6;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, mini ? 2.6 : 4.2, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = '#fff8e6';
    ctx.lineWidth = mini ? 0.8 : 1.4;
    ctx.stroke();
    if (hl.label && !mini) this.placeLabel(ctx, hl.label, x, y + rr + 2, [{ x: x - rr - 5, y: y - rr - 5, w: rr * 2 + 10, h: rr * 2 + 10 }], true, '#14603a', 14);
  }

  /** Lettered pins to choose between: each a teardrop in its own colour, its tip on the spot. */
  private renderPins(ctx: CanvasRenderingContext2D): void {
    if (!this.pins.length) return;
    const taken: Box[] = [];
    const tips = this.pins.map((p) => this.project(p.ll));
    tips.forEach(([x, y]) => taken.push({ x: x - 15, y: y - 40, w: 30, h: 42 }));
    this.pins.forEach((p, i) => {
      const [x, y] = tips[i];
      const dim = p.state === 'dim';
      const hy = y - 25;
      const hr = 13;
      ctx.save();
      ctx.globalAlpha = dim ? 0.45 : 1;
      ctx.beginPath();
      ctx.ellipse(x, y, 6, 2.6, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(40, 26, 8, 0.3)';
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.bezierCurveTo(x - 4, y - 9, x - hr, hy + 8, x - hr, hy);
      ctx.arc(x, hy, hr, Math.PI, 0);
      ctx.bezierCurveTo(x + hr, hy + 8, x + 4, y - 9, x, y);
      ctx.closePath();
      ctx.fillStyle = p.state === 'right' ? LOOK.right : p.state === 'wrong' ? '#a33a30' : p.color;
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = '#fff8e6';
      ctx.stroke();
      ctx.font = `700 14px 'Inter', system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = p.state === 'right' || p.state === 'wrong' ? '#fff' : '#22180c';
      ctx.fillText(p.state === 'right' ? '✓' : p.state === 'wrong' ? '✗' : p.letter, x, hy + 0.5);
      ctx.restore();
    });
    this.pins.forEach((p, i) => {
      if (p.label) this.placeLabel(ctx, p.label, tips[i][0], tips[i][1], taken, true, p.state === 'right' ? '#14603a' : LOOK.placeText, 12.5);
    });
  }

  private render(t: number): void {
    const ctx = this.ctx;
    const moving = !!this.flight || !!this.drag || this.velocity[0] !== 0 || this.velocity[1] !== 0;
    const key = `${this.cx.toFixed(5)},${this.cy.toFixed(5)},${this.k.toFixed(4)}|${this.w}x${this.h}@${this.dpr}|${this.version}|${moving ? 1 : 0}|${store.settings.bigText ? 1 : 0}`;
    if (!this.base) this.base = document.createElement('canvas');
    const base = this.base;
    if (key !== this.baseKey || base.width !== this.canvas.width || base.height !== this.canvas.height) {
      base.width = this.canvas.width;
      base.height = this.canvas.height;
      this.renderBase(base.getContext('2d')!, moving);
      this.baseKey = key;
      // The finer shading left out while moving is drawn as soon as the map rests.
      if (moving) this.dirty = true;
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.drawImage(base, 0, 0);
    this.renderRoute(ctx, t);
    this.screenSpace(ctx);
    for (const n of this.overLine) this.writeLabel(ctx, n.text, n.box, LOOK.placeText, 12.5 * (store.settings.bigText ? 1.12 : 1));
    this.renderHighlight(ctx, t);
    this.renderPins(ctx);
    if (this.flash && this.flash.until > t) {
      ctx.save();
      ctx.globalAlpha = 0.28 * Math.max(0, (this.flash.until - t) / 600);
      ctx.fillStyle = this.flash.color;
      ctx.fillRect(0, 0, this.w, this.h);
      ctx.restore();
    }
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.running = false;
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    this.flight?.resolve();
    this.routeAnim?.resolve();
    if (this.base) this.base.width = this.base.height = 0;
    this.base = null;
    // iOS keeps canvas memory until garbage collection unless the canvas is emptied.
    this.canvas.width = this.canvas.height = 0;
    this.el.remove();
  }
}

export { kmBetween } from './geo';
