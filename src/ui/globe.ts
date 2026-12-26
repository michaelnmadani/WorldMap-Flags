// Interactive 3D-looking globe drawn on a canvas with d3-geo (orthographic projection).
import { geoCircle, geoContains, geoDistance, geoGraticule10, geoInterpolate, geoOrthographic, geoPath, type GeoProjection } from 'd3-geo';
import type { WorldData, Shape, GeoMeta } from './world';
import { store } from '../core/store';
import { atlas, grownUp } from '../core/edition';
import { drawRelief, loadRelief, onRelief, reliefVersion } from './relief';

export type Palette = 'quiz' | 'explore';

/** How the globe is painted. The kids' edition is a toy globe; the grown-up one is the Earth seen from space. */
const LOOKS = {
  kids: {
    glow: '140, 210, 255',
    glowAlpha: 0.55,
    ocean: ['#62c8ff', '#2f8fe6', '#1f68c4', '#174a9c'],
    graticule: 'rgba(255,255,255,0.13)',
    shallows: ['rgba(160, 228, 255, 0.28)', 'rgba(190, 238, 255, 0.35)'],
    ice: '#f2f7ff',
    ink: { explore: '40, 40, 70', quiz: '27, 42, 107' },
    inkAlpha: [0.45, 0.8],
    lineScale: 1,
    highlight: '#ff3b6b',
    glowBlur: 1,
    shade: ['rgba(255,255,255,0.28)', 'rgba(0,10,50,0.32)'],
    gloss: 0.22,
    rim: 'rgba(200,235,255,0.55)',
    clouds: true,
  },
  grownup: {
    glow: '110, 170, 255',
    glowAlpha: 0.3,
    ocean: ['#4a9be6', '#2a72c6', '#1a509c', '#0f3470'],
    graticule: 'rgba(255,255,255,0.1)',
    shallows: ['rgba(130, 195, 255, 0.2)', 'rgba(160, 210, 255, 0.24)'],
    ice: '#e6eef6',
    ink: { explore: '16, 30, 58', quiz: '16, 30, 58' },
    inkAlpha: [0.5, 0.72],
    lineScale: 0.75,
    highlight: '#ff7a2f',
    glowBlur: 0.6,
    shade: ['rgba(255,255,255,0.14)', 'rgba(2,8,30,0.42)'],
    gloss: 0.08,
    rim: 'rgba(160,205,255,0.6)',
    clouds: false,
  },
} as const;
const look = () => LOOKS[grownUp() ? 'grownup' : 'kids'];
/** Screens ask for the kids' bright colours by name; the grown-up edition answers with its own. */
const GROWN_TINT: Record<string, string> = { '#ff3b6b': '#ff7a2f', '#22c55e': '#2fd673', '#ffb703': '#ffd166' };
const tint = (c: string) => (grownUp() ? GROWN_TINT[c] ?? c : c);

/** Muted greens and sands: countries stay easy to tell apart on a blue ocean without looking like a toy. */
const GROWNUP_LAND = ['#8fb57c', '#c4bd8c', '#a6c492', '#d3c8a0', '#7fab8e', '#b3b184'];

const PALETTES: Record<Palette, string[]> = {
  explore: ['#9bd394', '#f3da7a', '#f1b07c', '#c0e3a0', '#f3b5c2', '#cbbbe0'],
  quiz: ['#cfe9c4', '#f1e6b5', '#f1d4bb', '#e1efca', '#f1d2d9', '#e0d5ea'],
};
const ANTARCTICA = '010';

/** Soft clouds that drift slowly around the explore globe: [longitude, latitude, size in degrees]. */
const CLOUDS: [number, number, number][] = [
  [-150, 35, 7], [-95, -20, 6], [-40, 48, 8], [10, -35, 6], [55, 20, 7], [100, 55, 6], [140, -10, 8], [175, 30, 5], [-10, 5, 5],
];
const PUFFS: [number, number, number][] = [[0, 0, 1], [1.1, 0.25, 0.75], [-1.05, 0.3, 0.7], [0.4, -0.45, 0.65]];

export interface GlobeOptions {
  palette?: Palette;
  interactive?: boolean;
  autoRotate?: boolean;
  /** Tiny locator globe: thinner margins and a small marker. */
  mini?: boolean;
  /** Called when the player taps the globe (not after a drag). */
  onTap?: (lonLat: [number, number] | null, screen: [number, number]) => void;
  /** The globe can be turned, zoomed and tapped from the keyboard (Explore). */
  keys?: boolean;
}

interface Highlight {
  shape: Shape | null;
  meta: GeoMeta | null;
  color: string;
  pulse: boolean;
  marker: boolean;
}

/** A map pin, with an optional distance ring around it and a line to another place. */
interface Pin {
  point: [number, number];
  ringDeg: number;
  ring: ReturnType<ReturnType<typeof geoCircle>> | null;
  lineTo: [number, number] | null;
  line: { type: 'LineString'; coordinates: [number, number][] } | null;
  /** when the pin lands (it drops in and bounces, then the ring spreads out from it) */
  born: number;
  /** when the line to the answer started drawing itself */
  lineBorn: number;
}

// Pin animation timings (ms after the pin's `born` time).
const PIN_DROP_MS = 520;
const RING_FROM_MS = 380;
const RING_MS = 750;
const LINE_MS = 700;
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
/** A dropped ball: falls, then two small bounces. */
const easeOutBounce = (t: number) => {
  const n = 7.5625;
  const d = 2.75;
  if (t < 1 / d) return n * t * t;
  if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
  if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
  return n * (t -= 2.625 / d) * t + 0.984375;
};

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Keeps a turn within 0-360 degrees. */
const normalizeRoll = (deg: number) => ((deg % 360) + 360) % 360;

/** A screen drag, as it would be on the same map with north at the top. */
function unroll(dx: number, dy: number, roll: number): [number, number] {
  if (!roll) return [dx, dy];
  const a = (roll * Math.PI) / 180;
  return [dx * Math.cos(a) - dy * Math.sin(a), dx * Math.sin(a) + dy * Math.cos(a)];
}

export class Globe {
  readonly el: HTMLDivElement;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private world: WorldData;
  private projection: GeoProjection;
  private opts: Required<Omit<GlobeOptions, 'onTap' | 'keys'>> & Pick<GlobeOptions, 'onTap'>;
  private w = 300;
  private h = 300;
  private dpr = 1;
  private radius = 140;
  rotation: [number, number, number] = [-10, -25, 0];
  zoom = 1;
  private highlight: Highlight | null = null;
  private pin: Pin | null = null;
  private outlines: Shape[] = [];
  private second: { shape: Shape; color: string } | null = null;
  private raf = 0;
  private dirty = true;
  private running = false;
  private flight: { start: number; dur: number; from: [number, number]; to: [number, number]; z0: number; z1: number; r0: number; r1: number; resolve: () => void; far: number } | null = null;
  private pointers = new Map<number, { x: number; y: number }>();
  private drag: { x: number; y: number; t: number; moved: number; rot: [number, number, number]; zoom: number; dist: number } | null = null;
  private velocity: [number, number] = [0, 0];
  private lastMove = 0;
  private idleSince = 0;
  private ro: ResizeObserver;
  private destroyed = false;
  private flash: { color: string; until: number } | null = null;
  private graticule = geoGraticule10();

  constructor(world: WorldData, opts: GlobeOptions = {}) {
    this.world = world;
    this.opts = {
      palette: opts.palette ?? 'explore',
      interactive: opts.interactive ?? true,
      autoRotate: opts.autoRotate ?? false,
      mini: opts.mini ?? false,
      onTap: opts.onTap,
    };
    this.el = document.createElement('div');
    this.el.className = 'globe';
    this.canvas = document.createElement('canvas');
    this.canvas.setAttribute('role', 'img');
    this.canvas.setAttribute('aria-label', 'Globe');
    this.el.appendChild(this.canvas);
    this.ctx = this.canvas.getContext('2d')!;
    this.projection = geoOrthographic().clipAngle(90).precision(0.4);
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(this.el);
    // Atlas shows the mountains and valleys; its small locator globe is too small for them.
    if (atlas() && !this.opts.mini && store.settings.showGround) {
      this.stopRelief = onRelief(() => (this.dirty = true));
      void loadRelief();
    }
    if (this.opts.interactive) this.bindPointers();
    if (opts.keys) this.bindKeys();
    this.start();
  }

  setPalette(p: Palette): void {
    this.opts.palette = p;
    this.dirty = true;
  }

  setAutoRotate(on: boolean): void {
    this.opts.autoRotate = on;
    this.idleSince = performance.now();
  }

  private resize(): void {
    // Layout size (not affected by pop-in / slide animations that scale the element).
    const width = this.el.clientWidth;
    const height = this.el.clientHeight;
    if (width < 2 || height < 2) return;
    this.w = width;
    this.h = height;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
    this.canvas.style.width = `${this.w}px`;
    this.canvas.style.height = `${this.h}px`;
    this.radius = Math.min(this.w, this.h) / 2 - (this.opts.mini ? 3 : 10);
    this.dirty = true;
  }

  /** Highlight one shape (or clear with null). */
  setHighlight(shape: Shape | null, meta: GeoMeta | null, opts: { color?: string; pulse?: boolean; marker?: boolean } = {}): void {
    if (!shape && !meta) {
      this.highlight = null;
    } else {
      const projectedTiny = meta ? meta.r < 0.035 : false;
      this.highlight = {
        shape,
        meta,
        color: tint(opts.color ?? look().highlight),
        pulse: opts.pulse ?? true,
        marker: opts.marker || !shape || projectedTiny,
      };
    }
    this.dirty = true;
  }

  /**
   * Stick a pin in the globe (null takes it out). `ringDeg` draws a circle that many
   * degrees of arc around it; `lineTo` draws the shortest path from the pin to a place.
   * A new pin drops in `delay` ms from now and bounces, then its ring spreads out; a line added
   * to the same pin draws itself from the pin to the place.
   */
  setPin(point: [number, number] | null, opts: { ringDeg?: number; lineTo?: [number, number] | null; delay?: number } = {}): void {
    if (!point) {
      this.pin = null;
      this.dirty = true;
      return;
    }
    const now = performance.now();
    const calm = store.settings.reduceMotion;
    const same = this.pin && this.pin.point[0] === point[0] && this.pin.point[1] === point[1];
    const born = same ? this.pin!.born : calm ? now - 10_000 : now + (opts.delay ?? 0);
    const lineTo = opts.lineTo ?? null;
    const hadLine = !!(same && this.pin!.lineTo);
    this.pin = {
      point,
      ringDeg: opts.ringDeg ?? 0,
      ring: opts.ringDeg ? geoCircle().center(point).radius(opts.ringDeg).precision(1)() : null,
      lineTo,
      line: lineTo ? { type: 'LineString', coordinates: [point, lineTo] } : null,
      born,
      lineBorn: hadLine ? this.pin!.lineBorn : calm ? now - 10_000 : now,
    };
    this.dirty = true;
  }

  /** True while the pin is still dropping, its ring spreading or its line drawing. */
  private pinMoving(t: number): boolean {
    const p = this.pin;
    if (!p) return false;
    return t < p.born + RING_FROM_MS + RING_MS || (!!p.line && t < p.lineBorn + LINE_MS);
  }

  /** A second country filled in a steady colour, under the main highlight (null clears it). */
  setSecond(shape: Shape | null, color: string = look().highlight): void {
    this.second = shape ? { shape, color: tint(color) } : null;
    this.dirty = true;
  }

  setHighlightColor(color: string): void {
    if (this.highlight) this.highlight.color = tint(color);
    this.dirty = true;
  }

  /** Dashed outlines (used to show historical shapes in Explore). */
  setOutlines(shapes: Shape[]): void {
    this.outlines = shapes;
    this.outlinesVersion++;
    this.dirty = true;
  }

  flashColor(color: string, ms = 600): void {
    this.flash = { color: tint(color), until: performance.now() + ms };
  }

  /** Zoom level that frames a country of angular radius r nicely. */
  static zoomFor(r: number, level: 'close' | 'normal' | 'wide' = 'normal'): number {
    const frame = level === 'close' ? 0.5 : level === 'wide' ? 0.22 : 0.36;
    const z = frame / Math.sin(Math.max(r, 0.012));
    return Math.max(1, Math.min(level === 'wide' ? 3 : 6, z));
  }

  /**
   * Animate (like a balloon flight) to look at a point. `roll` turns the whole map
   * around the middle of the view, in degrees (0 = north at the top); left out, the
   * map keeps the turn it has.
   */
  flyTo(point: [number, number], zoom: number, ms = 1400, roll = this.rotation[2]): Promise<void> {
    const from: [number, number] = [-this.rotation[0], -this.rotation[1]];
    const far = Math.min(1, geoDistance(from, point) / Math.PI);
    if (store.settings.reduceMotion) ms = Math.min(ms, 250);
    this.flight?.resolve();
    // Turn the short way round.
    const r0 = this.rotation[2];
    const r1 = r0 + ((((roll - r0) % 360) + 540) % 360) - 180;
    return new Promise((resolve) => {
      this.flight = { start: performance.now(), dur: ms, from, to: point, z0: this.zoom, z1: zoom, r0, r1, resolve, far };
      this.velocity = [0, 0];
      this.dirty = true;
    });
  }

  /** Turn the map where it is (0 = north at the top). */
  turnTo(roll: number, ms = 700): Promise<void> {
    return this.flyTo([-this.rotation[0], -this.rotation[1]], this.zoom, ms, roll);
  }

  jumpTo(point: [number, number], zoom: number, roll = 0): void {
    this.rotation = [-point[0], -point[1], normalizeRoll(roll)];
    this.zoom = zoom;
    this.dirty = true;
  }

  /** How far the map is turned, in degrees (0 = north at the top). */
  get roll(): number {
    return this.rotation[2];
  }

  /** Lon/lat under a screen point (or null when it's off the globe). */
  invert(x: number, y: number): [number, number] | null {
    this.configure();
    const p = this.projection.invert?.([x, y]);
    if (!p || Number.isNaN(p[0])) return null;
    const center: [number, number] = [-this.rotation[0], -this.rotation[1]];
    if (geoDistance(p as [number, number], center) > Math.PI / 2) return null;
    return p as [number, number];
  }

  /** Screen position of a lon/lat, or null if on the far side. */
  project(p: [number, number]): [number, number] | null {
    this.configure();
    const center: [number, number] = [-this.rotation[0], -this.rotation[1]];
    if (geoDistance(p, center) > Math.PI / 2 - 0.02) return null;
    const s = this.projection(p);
    return s ? [s[0], s[1]] : null;
  }

  /** Find the country under a lon/lat; tiny countries can be hit via their markers. */
  hitTest(lonLat: [number, number] | null, screen: [number, number], candidates?: Shape[]): Shape | null {
    const list = candidates ?? this.world.countries;
    // Small countries first via screen distance to their centre point.
    let bestSmall: Shape | null = null;
    let bestD = 22;
    for (const f of list) {
      const id = String(f.id);
      const m = this.world.meta[id] ?? this.world.historicalMeta[id];
      if (!m || m.r > 0.03) continue;
      const s = this.project(m.p);
      if (!s) continue;
      const d = Math.hypot(s[0] - screen[0], s[1] - screen[1]);
      if (d < bestD) {
        bestD = d;
        bestSmall = f;
      }
    }
    if (bestSmall) return bestSmall;
    if (!lonLat) return null;
    let found: Shape | null = null;
    let foundArea = Infinity;
    for (const f of list) {
      if (geoContains(f, lonLat)) {
        const m = this.world.meta[String(f.id)] ?? this.world.historicalMeta[String(f.id)];
        const a = m?.a ?? 0;
        if (a < foundArea) {
          found = f;
          foundArea = a;
        }
      }
    }
    return found;
  }

  /** For people without a mouse or a finger on the screen: arrows turn, + and - zoom, Enter taps the middle. */
  private bindKeys(): void {
    const c = this.canvas;
    c.tabIndex = 0;
    c.setAttribute('role', 'application');
    c.setAttribute('aria-label', 'Globe. Arrow keys turn it, plus and minus zoom, and Enter picks the country in the middle.');
    c.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const step = 14 / this.zoom;
      const turn: Record<string, [number, number]> = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
      if (turn[e.key]) {
        this.opts.autoRotate = false;
        this.flight?.resolve();
        this.velocity = [0, 0];
        this.rotation[0] += turn[e.key][0];
        this.rotation[1] = Math.max(-85, Math.min(85, this.rotation[1] + turn[e.key][1]));
        this.dirty = true;
      } else if (e.key === '+' || e.key === '=') this.zoomBy(1.5);
      else if (e.key === '-' || e.key === '_') this.zoomBy(1 / 1.5);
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
      // Once someone grabs the globe it stays where they put it.
      this.opts.autoRotate = false;
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      this.flight?.resolve();
      this.flight = null;
      this.velocity = [0, 0];
      this.drag = {
        x: e.clientX,
        y: e.clientY,
        t: performance.now(),
        moved: 0,
        rot: [...this.rotation] as [number, number, number],
        zoom: this.zoom,
        dist: this.pinchDistance(),
      };
    });
    c.addEventListener('pointermove', (e) => {
      if (!this.pointers.has(e.pointerId) || !this.drag) return;
      const prev = this.pointers.get(e.pointerId)!;
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.pointers.size >= 2) {
        const d = this.pinchDistance();
        if (this.drag.dist === 0) {
          this.drag.dist = d;
          this.drag.zoom = this.zoom;
        }
        this.zoom = Math.max(0.8, Math.min(8, this.drag.zoom * (d / Math.max(1, this.drag.dist))));
        this.drag.moved += 100;
        this.dirty = true;
        return;
      }
      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      this.drag.moved += Math.abs(dx) + Math.abs(dy);
      const k = (180 / Math.PI) / (this.radius * this.zoom);
      // On a turned map, "sideways" on the screen is not east-west: un-turn the drag
      // first so the globe still follows the finger.
      const [mx, my] = unroll(dx, dy, this.rotation[2]);
      this.rotation[0] += mx * k;
      this.rotation[1] = Math.max(-85, Math.min(85, this.rotation[1] - my * k));
      const now = performance.now();
      const dt = Math.max(1, now - this.lastMove);
      this.velocity = [(mx * k) / dt, (-my * k) / dt];
      this.lastMove = now;
      this.idleSince = now;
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
      this.idleSince = performance.now();
      if (d && d.moved < 10 && performance.now() - d.t < 500 && this.opts.onTap) {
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
        this.zoom = Math.max(0.8, Math.min(8, this.zoom * Math.exp(-e.deltaY * 0.0015)));
        this.dirty = true;
      },
      { passive: false },
    );
  }

  private pinchDistance(): number {
    const pts = [...this.pointers.values()];
    if (pts.length < 2) return 0;
    return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
  }

  zoomBy(f: number): void {
    const z = Math.max(0.8, Math.min(8, this.zoom * f));
    void this.flyTo([-this.rotation[0], -this.rotation[1]], z, 350);
  }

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
    // Flight animation
    if (this.flight) {
      const f = this.flight;
      const k = Math.min(1, (t - f.start) / f.dur);
      const e = easeInOut(k);
      const c = geoInterpolate(f.from, f.to)(e);
      const dip = 1 - 0.45 * f.far * Math.sin(Math.PI * k);
      this.rotation = [-c[0], -c[1], k >= 1 ? normalizeRoll(f.r1) : f.r0 + (f.r1 - f.r0) * e];
      this.zoom = (f.z0 + (f.z1 - f.z0) * e) * dip;
      this.dirty = true;
      if (k >= 1) {
        this.flight = null;
        f.resolve();
      }
    } else if (!this.drag && (Math.abs(this.velocity[0]) > 0.0005 || Math.abs(this.velocity[1]) > 0.0005)) {
      // Inertia after a flick
      this.rotation[0] += this.velocity[0] * 16;
      this.rotation[1] = Math.max(-85, Math.min(85, this.rotation[1] + this.velocity[1] * 16));
      this.velocity = [this.velocity[0] * 0.93, this.velocity[1] * 0.93];
      this.dirty = true;
    } else if (this.opts.autoRotate && !this.drag && t - this.idleSince > 1500 && !store.settings.reduceMotion) {
      this.rotation[0] += 0.12;
      this.dirty = true;
    }
    const drifting = this.hasClouds() && !store.settings.reduceMotion && t - this.cloudFrame > 50;
    if (drifting) this.cloudFrame = t;
    const pulsing = !!this.highlight?.pulse || (this.flash && this.flash.until > t) || this.pinMoving(t) || drifting;
    if (this.dirty || pulsing) {
      this.render(t);
      this.dirty = false;
    }
  }

  private cloudFrame = 0;
  private hasClouds(): boolean {
    return look().clouds && this.opts.palette === 'explore' && !this.opts.mini;
  }

  /** Clouds float above the land; they drift east slowly (still when motion is reduced). */
  private renderClouds(ctx: CanvasRenderingContext2D, path: ReturnType<typeof geoPath>, t: number): void {
    const drift = store.settings.reduceMotion ? 0 : (t / 1000) * 1.2;
    const circle = geoCircle().precision(12);
    ctx.save();
    for (const [lon, lat, size] of CLOUDS) {
      ctx.beginPath();
      for (const [dx, dy, k] of PUFFS) {
        path(circle.center([lon + drift + dx * size, lat + dy * size]).radius(size * k)());
      }
      ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.fill();
      ctx.beginPath();
      for (const [dx, dy, k] of PUFFS) {
        path(circle.center([lon + drift + dx * size, lat + dy * size - size * 0.08]).radius(size * k * 0.72)());
      }
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.fill();
    }
    ctx.restore();
  }

  private configure(): void {
    this.projection
      .scale(this.radius * this.zoom)
      .translate([this.w / 2, this.h / 2])
      .rotate(this.rotation);
  }

  /** The light and shade of the ground for the view on show, kept to lay over a highlighted country as well. */
  private stopRelief: (() => void) | null = null;
  private relief: HTMLCanvasElement | null = null;

  private renderRelief(ctx: CanvasRenderingContext2D): void {
    const { width, height } = this.canvas;
    const drawn = this.stopRelief && drawRelief({ width, height, radius: this.radius * this.zoom * this.dpr, rotation: this.rotation });
    if (!drawn) {
      this.relief = null;
      return;
    }
    const own = (this.relief ??= document.createElement('canvas'));
    if (own.width !== width || own.height !== height) {
      own.width = width;
      own.height = height;
    }
    const to = own.getContext('2d')!;
    to.globalCompositeOperation = 'copy';
    to.drawImage(drawn, 0, drawn.height - height, width, height, 0, 0, width, height);
    ctx.drawImage(own, 0, 0, this.w, this.h);
    this.el.dataset.relief = 'on';
  }

  /** The mountains of a country that has just been painted over in one colour. */
  private reliefOver(ctx: CanvasRenderingContext2D, path: ReturnType<typeof geoPath>, shape: Shape): void {
    if (!this.relief) return;
    ctx.save();
    ctx.beginPath();
    path(shape);
    ctx.clip();
    ctx.globalAlpha = 0.6;
    ctx.drawImage(this.relief, 0, 0, this.w, this.h);
    ctx.restore();
  }

  /** Static layer (ocean, land, borders): only redrawn when the view changes. */
  private base: HTMLCanvasElement | null = null;
  private baseKey = '';
  private outlinesVersion = 0;

  private renderBase(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
    const path = geoPath(this.projection, ctx);
    // Atmosphere glow
    const glow = ctx.createRadialGradient(cx, cy, r * 0.95, cx, cy, r * 1.12);
    const L = look();
    glow.addColorStop(0, `rgba(${L.glow}, ${L.glowAlpha})`);
    glow.addColorStop(1, `rgba(${L.glow}, 0)`);
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.12, 0, Math.PI * 2);
    ctx.fill();

    // Ocean
    const ocean = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.35, r * 0.1, cx, cy, r);
    [0, 0.55, 0.85, 1].forEach((at, i) => ocean.addColorStop(at, L.ocean[i]));
    ctx.fillStyle = ocean;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    // Graticule
    ctx.beginPath();
    path(this.graticule);
    ctx.strokeStyle = L.graticule;
    ctx.lineWidth = 0.7;
    ctx.stroke();

    // Shallow water: a pale band around every coast, under the land.
    if (!this.opts.mini) {
      ctx.save();
      ctx.lineJoin = 'round';
      ctx.beginPath();
      path(this.world.coasts);
      ctx.strokeStyle = L.shallows[0];
      ctx.lineWidth = Math.min(14, 5 + this.zoom * 2);
      ctx.stroke();
      ctx.strokeStyle = L.shallows[1];
      ctx.lineWidth = Math.min(7, 2.5 + this.zoom);
      ctx.stroke();
      ctx.restore();
    }

    // Land, grouped by colour
    const palette = grownUp() ? GROWNUP_LAND : PALETTES[this.opts.palette];
    const groups: Shape[][] = palette.map(() => []);
    const ant: Shape[] = [];
    for (const f of this.world.countries) {
      const id = String(f.id);
      if (id === ANTARCTICA) {
        ant.push(f);
        continue;
      }
      const m = this.world.meta[id];
      groups[(m?.c ?? 0) % palette.length].push(f);
    }
    groups.forEach((list, i) => {
      ctx.beginPath();
      for (const f of list) path(f);
      ctx.fillStyle = palette[i];
      ctx.fill();
    });
    if (ant.length) {
      ctx.beginPath();
      for (const f of ant) path(f);
      ctx.fillStyle = L.ice;
      ctx.fill();
    }

    this.renderRelief(ctx);

    // Coastlines and borders: dark ink so every country edge is easy to see.
    const mini = this.opts.mini;
    const ink = L.ink[this.opts.palette];
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    path(this.world.coasts);
    ctx.strokeStyle = `rgba(${ink}, ${L.inkAlpha[0]})`;
    ctx.lineWidth = (mini ? 0.5 : Math.min(1.8, 0.8 + this.zoom * 0.15)) * L.lineScale;
    ctx.stroke();
    ctx.beginPath();
    path(this.world.borders);
    ctx.strokeStyle = `rgba(${ink}, ${L.inkAlpha[1]})`;
    ctx.lineWidth = (mini ? 0.6 : Math.min(2.6, 1.2 + this.zoom * 0.22)) * L.lineScale;
    ctx.stroke();

    // Historical outlines (Explore → long ago)
    if (this.outlines.length) {
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      for (const f of this.outlines) path(f);
      ctx.strokeStyle = 'rgba(120, 60, 0, 0.75)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    }
  }

  private render(t: number): void {
    const ctx = this.ctx;
    const { w, h, dpr } = this;
    this.configure();
    const r = this.radius * this.zoom;
    const cx = w / 2;
    const cy = h / 2;

    // Reuse the static layer while the globe is not moving (e.g. during a question).
    const key = `${this.rotation.map((v) => v.toFixed(3)).join(',')}|${this.zoom.toFixed(4)}|${w}x${h}@${dpr}|${this.opts.palette}|${this.outlinesVersion}|${this.stopRelief ? reliefVersion() : 0}`;
    if (!this.base) this.base = document.createElement('canvas');
    const base = this.base;
    if (key !== this.baseKey || base.width !== this.canvas.width || base.height !== this.canvas.height) {
      base.width = this.canvas.width;
      base.height = this.canvas.height;
      const bctx = base.getContext('2d')!;
      bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      bctx.clearRect(0, 0, w, h);
      this.renderBase(bctx, cx, cy, r);
      this.baseKey = key;
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.drawImage(base, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const path = geoPath(this.projection, ctx);

    // The second highlight (Neighbours: the country the question is about, once it is answered).
    if (this.second) {
      ctx.save();
      ctx.beginPath();
      path(this.second.shape);
      ctx.fillStyle = this.second.color;
      ctx.globalAlpha = 0.9;
      ctx.fill();
      ctx.restore();
      this.reliefOver(ctx, path, this.second.shape);
      ctx.beginPath();
      path(this.second.shape);
      ctx.strokeStyle = 'rgba(255,255,255,0.95)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    // Highlight
    const hl = this.highlight;
    if (hl) {
      const pulse = hl.pulse && !store.settings.reduceMotion ? 0.5 + 0.5 * Math.sin(t / 260) : 1;
      if (hl.shape) {
        ctx.save();
        ctx.beginPath();
        path(hl.shape);
        ctx.fillStyle = hl.color;
        ctx.globalAlpha = 0.82 + 0.18 * pulse;
        ctx.shadowColor = hl.color;
        ctx.shadowBlur = (8 + 10 * pulse) * look().glowBlur;
        ctx.fill();
        ctx.restore();
        this.reliefOver(ctx, path, hl.shape);
        ctx.beginPath();
        path(hl.shape);
        ctx.strokeStyle = 'rgba(255,255,255,0.95)';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
      if (hl.marker && hl.meta) {
        const s = this.project(hl.meta.p);
        if (s) {
          const mini = this.opts.mini;
          const m = Math.max(5, this.radius * 0.08);
          const rr = mini ? m + 2 * pulse : 14 + 6 * pulse;
          ctx.beginPath();
          ctx.arc(s[0], s[1], rr, 0, Math.PI * 2);
          ctx.strokeStyle = hl.color;
          ctx.lineWidth = mini ? 3 : 4;
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(s[0], s[1], rr + (mini ? 2.5 : 5), 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(255,255,255,0.8)';
          ctx.lineWidth = mini ? 1.2 : 2;
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(s[0], s[1], mini ? 3.5 : 4, 0, Math.PI * 2);
          ctx.fillStyle = hl.color;
          ctx.fill();
        }
      }
    }

    // Pin Drop: the distance ring and the line to the answer go under the pin itself.
    const pin = this.pin && t >= this.pin.born ? this.pin : null;
    // While it spreads, the ring is drawn smaller; while it draws itself, the line is shorter.
    let ring = pin?.ring ?? null;
    let line = pin?.line ?? null;
    if (pin && ring) {
      const k = (t - pin.born - RING_FROM_MS) / RING_MS;
      if (k <= 0) ring = null;
      else if (k < 1) ring = geoCircle().center(pin.point).radius(pin.ringDeg * easeOutCubic(k)).precision(2)();
    }
    if (pin && line && pin.lineTo) {
      const k = (t - pin.lineBorn) / LINE_MS;
      if (k < 1) line = { type: 'LineString', coordinates: [pin.point, geoInterpolate(pin.point, pin.lineTo)(easeOutCubic(Math.max(0.001, k)))] };
    }
    if (pin && (ring || line)) {
      ctx.save();
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      const mini = this.opts.mini;
      for (const [color, width, dash] of [
        ['rgba(27, 42, 107, 0.85)', mini ? 3 : 6, null],
        ['#ffd43b', mini ? 1.5 : 3, mini ? null : [10, 8]],
      ] as const) {
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.setLineDash(dash ? [...dash] : []);
        if (ring) {
          ctx.beginPath();
          path(ring);
          ctx.stroke();
        }
        if (line) {
          ctx.beginPath();
          path(line);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // Flash (right/wrong feedback)
    if (this.flash && this.flash.until > t) {
      const a = Math.max(0, (this.flash.until - t) / 600);
      ctx.save();
      ctx.globalAlpha = 0.35 * a;
      ctx.fillStyle = this.flash.color;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (this.hasClouds()) this.renderClouds(ctx, path, t);

    // 3D shading
    const shade = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.05, cx, cy, r);
    const L = look();
    shade.addColorStop(0, L.shade[0]);
    shade.addColorStop(0.45, 'rgba(255,255,255,0)');
    shade.addColorStop(1, L.shade[1]);
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    // Soft glossy highlight and a crisp rim of light, like a real desk globe.
    const gloss = ctx.createRadialGradient(cx - r * 0.42, cy - r * 0.5, 0, cx - r * 0.42, cy - r * 0.5, r * 0.42);
    gloss.addColorStop(0, `rgba(255,255,255,${L.gloss})`);
    gloss.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gloss;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy, r - 0.75, 0, Math.PI * 2);
    ctx.strokeStyle = L.rim;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // The pin stands on top of everything, its tip on the exact spot.
    const tip = pin ? this.project(pin.point) : null;
    if (pin && tip) {
      const s = this.opts.mini ? 0.55 : 1;
      // Dropping in: the pin falls from above and bounces; its shadow grows as it lands.
      const drop = Math.min(1, (t - pin.born) / PIN_DROP_MS);
      const fall = (1 - easeOutBounce(drop)) * 70 * s;
      const [x, ground] = tip;
      const y = ground - fall;
      ctx.save();
      ctx.beginPath();
      const shadow = 0.4 + 0.6 * drop;
      ctx.ellipse(x, ground, 7 * s * shadow, 3 * s * shadow, 0, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(0, 10, 50, ${0.35 * shadow})`;
      ctx.fill();
      // Teardrop: a round head 26px above the tip.
      const hy = y - 26 * s;
      const hr = 12 * s;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.bezierCurveTo(x - 4 * s, y - 10 * s, x - hr, hy + 8 * s, x - hr, hy);
      ctx.arc(x, hy, hr, Math.PI, 0);
      ctx.bezierCurveTo(x + hr, hy + 8 * s, x + 4 * s, y - 10 * s, x, y);
      ctx.closePath();
      ctx.fillStyle = '#e03131';
      ctx.fill();
      ctx.lineWidth = 2.5 * s;
      ctx.strokeStyle = '#fff';
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, hy, 4.5 * s, 0, Math.PI * 2);
      ctx.fillStyle = '#fff';
      ctx.fill();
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
    if (this.base) this.base.width = this.base.height = 0;
    this.base = null;
    this.stopRelief?.();
    if (this.relief) this.relief.width = this.relief.height = 0;
    this.relief = null;
    // iOS keeps canvas memory until garbage collection unless the canvas is emptied.
    this.canvas.width = this.canvas.height = 0;
    this.el.remove();
  }
}
