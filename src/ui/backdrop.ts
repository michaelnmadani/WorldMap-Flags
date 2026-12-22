// The grown-up edition's backdrop: deep-blue space with stars, and a large Earth that turns
// slowly behind every screen. It is mounted once, under the screens, so it keeps turning while
// they slide over it. While a game or Explore shows its own globe, the Earth steps aside and
// stops drawing; the stars stay.
//
// The Earth is NASA's satellite picture (public/earth, made by scripts/make-earth.py) wrapped round
// a ball by the graphics chip (WebGL), which also lights it: a day side with the sun glinting on the
// sea, a night side with the lights of the cities, and a thin blue atmosphere. Turning it costs
// almost nothing, so it can fill the screen on a phone. If the pictures cannot be fetched, a map
// painted here takes their place; where WebGL is missing, a still picture of the Earth is drawn.
import { geoEquirectangular, geoGraticule10, geoOrthographic, geoPath, type GeoProjection } from 'd3-geo';
import { store } from '../core/store';
import { app, type ScreenName } from './app';
import { h } from './dom';
import { loadWorld, type Shape, type WorldData } from './world';

/** Screens that bring their own globe (or need a plain sky behind what they show). */
const OWN_GLOBE: ReadonlySet<ScreenName> = new Set<ScreenName>(['game', 'explore']);

/** One turn in three minutes. */
const SPIN_DEG_PER_SEC = 2;
const FRAME_MS = 1000 / 30;
/** Where the turning starts (the Atlantic, with Europe, Africa and the Americas in view) and how far north we look from. */
const START_LON = -25;
const TILT_DEG = 16;
/** The planet's radius as a share of half its box: the rest holds the glow of the atmosphere. */
const PLANET = 0.86;

const OCEAN = ['#1d5fb8', '#2a78d2', '#1d5fb8'];
/** Close shades of one green-brown: from far away the land reads as terrain, not as a patchwork of countries. */
const LAND = ['#5f9a58', '#74a05a', '#8a9f5c', '#69a060', '#97a062', '#7b9b5b'];
const ICE = '#e3ecf5';
const ANTARCTICA = '010';

/** The same sky every time: a tiny seeded random-number generator. */
function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const STAR_TINTS = ['255, 255, 255', '255, 255, 255', '206, 224, 255', '255, 236, 208'];

function paintStars(canvas: HTMLCanvasElement): void {
  const w = canvas.clientWidth;
  const ht = canvas.clientHeight;
  if (w < 2 || ht < 2) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(ht * dpr);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, ht);
  const rnd = seeded(20260417);
  const count = Math.round(Math.min(1200, (w * ht) / 1000));
  for (let i = 0; i < count; i++) {
    const x = rnd() * w;
    const y = rnd() * ht;
    const big = rnd() < 0.07;
    const r = big ? 1.1 + rnd() * 0.7 : 0.35 + rnd() * 0.65;
    const a = big ? 0.9 + rnd() * 0.1 : 0.35 + rnd() * 0.6;
    const tint = STAR_TINTS[Math.floor(rnd() * STAR_TINTS.length)];
    if (big) {
      const halo = ctx.createRadialGradient(x, y, 0, x, y, r * 4.5);
      halo.addColorStop(0, `rgba(${tint}, 0.35)`);
      halo.addColorStop(1, `rgba(${tint}, 0)`);
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(x, y, r * 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = `rgba(${tint}, ${a.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Paint the land and sea through any projection (the flat map for the ball, or a still globe). */
function paintWorld(ctx: CanvasRenderingContext2D, projection: GeoProjection, world: WorldData, coastWidth: number): void {
  const path = geoPath(projection, ctx);
  // Shallow water: a paler band along every coast.
  ctx.lineJoin = 'round';
  ctx.beginPath();
  path(world.coasts);
  ctx.strokeStyle = 'rgba(120, 190, 255, 0.22)';
  ctx.lineWidth = coastWidth * 6;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(150, 210, 255, 0.26)';
  ctx.lineWidth = coastWidth * 3;
  ctx.stroke();
  // A faint grid, as on an atlas plate.
  ctx.beginPath();
  path(geoGraticule10());
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.07)';
  ctx.lineWidth = coastWidth * 0.7;
  ctx.stroke();
  const groups: Shape[][] = LAND.map(() => []);
  const ice: Shape[] = [];
  for (const f of world.countries) {
    const id = String(f.id);
    if (id === ANTARCTICA) ice.push(f);
    else groups[(world.meta[id]?.c ?? 0) % LAND.length].push(f);
  }
  groups.forEach((list, i) => {
    ctx.beginPath();
    for (const f of list) path(f);
    ctx.fillStyle = LAND[i];
    ctx.fill();
  });
  ctx.beginPath();
  for (const f of ice) path(f);
  ctx.fillStyle = ICE;
  ctx.fill();
  ctx.beginPath();
  path(world.coasts);
  ctx.strokeStyle = 'rgba(8, 30, 60, 0.4)';
  ctx.lineWidth = coastWidth;
  ctx.stroke();
}

/** The whole world as one flat picture, twice as wide as it is tall, for wrapping round the ball. */
function paintMap(world: WorldData, width: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = width / 2;
  const ctx = canvas.getContext('2d')!;
  // The sea is a little paler in the tropics.
  const sea = ctx.createLinearGradient(0, 0, 0, canvas.height);
  OCEAN.forEach((c, i) => sea.addColorStop(i / (OCEAN.length - 1), c));
  ctx.fillStyle = sea;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const flat = geoEquirectangular()
    .scale(width / (2 * Math.PI))
    .translate([width / 2, width / 4])
    .precision(0.2);
  paintWorld(ctx, flat, world, width / 2048);
  return canvas;
}

const VERTEX = `
attribute vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

// One pixel at a time: is it on the ball? Then which place on Earth is there, and how much sun does it get?
const FRAGMENT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uRes;
uniform float uRadius;
uniform float uLon;
uniform float uTilt;
uniform sampler2D uMap;
uniform sampler2D uLights;
const vec3 SUN = vec3(-0.52, 0.46, 0.72);
const vec3 AIR = vec3(0.42, 0.67, 1.0);
void main() {
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uRadius;
  float d = length(p);
  float edge = 1.5 / uRadius;
  float onBall = 1.0 - smoothstep(1.0 - edge, 1.0 + edge, d);
  // The atmosphere: a glow that fades into space, brighter on the sunlit side.
  vec2 dir = d > 0.0 ? p / d : vec2(0.0);
  float sunSide = 0.5 + 0.5 * dot(dir, normalize(SUN.xy));
  float halo = pow(clamp(1.0 - (d - 1.0) / 0.15, 0.0, 1.0), 2.4) * (0.22 + 0.6 * sunSide);
  vec3 color = vec3(0.0);
  if (onBall > 0.0) {
    float z = sqrt(max(0.0, 1.0 - min(d * d, 1.0)));
    vec3 n = vec3(p, z);
    float ct = cos(uTilt);
    float st = sin(uTilt);
    vec3 q = vec3(n.x, n.y * ct + n.z * st, n.z * ct - n.y * st);
    float lat = asin(clamp(q.y, -1.0, 1.0));
    float lon = atan(q.x, q.z) + uLon;
    vec2 uv = vec2(fract(lon / 6.28318530718 + 0.5), 0.5 - lat / 3.14159265359);
    vec3 ground = texture2D(uMap, uv).rgb;
    // Day fades into night across a soft line; the night side keeps a little light so the land still shows.
    float sun = dot(n, normalize(SUN));
    float day = smoothstep(-0.22, 0.7, sun);
    color = ground * (0.12 + 1.06 * day);
    // The sun glints on the sea (which is bluer than it is red), never on the land or the ice.
    float sea = smoothstep(0.06, 0.2, ground.b - ground.r);
    vec3 half_ = normalize(normalize(SUN) + vec3(0.0, 0.0, 1.0));
    color += vec3(0.75, 0.88, 1.0) * sea * 0.34 * pow(max(dot(n, half_), 0.0), 26.0);
    // City lights come up as the daylight goes.
    color += texture2D(uLights, uv).rgb * (1.0 - smoothstep(-0.12, 0.3, sun)) * 0.95;
    // Looking through more air near the edge: the limb turns blue.
    float rim = pow(1.0 - z, 3.2);
    color = mix(color, AIR, rim * (0.25 + 0.5 * smoothstep(-0.4, 0.6, sun)));
  }
  float alpha = onBall + halo * (1.0 - onBall);
  vec3 lit = color * onBall + AIR * halo * (1.0 - onBall);
  gl_FragColor = vec4(lit, alpha);
}`;

/** The satellite pictures: the day side, and the city lights of the night side. */
interface Photos {
  day: HTMLImageElement;
  lights: HTMLImageElement;
}

async function loadPhotos(): Promise<Photos | null> {
  const get = async (name: string) => {
    const img = new Image();
    img.src = `${import.meta.env.BASE_URL}earth/${name}`;
    await img.decode();
    return img;
  };
  try {
    const [day, lights] = await Promise.all([get('earth.webp'), get('lights.webp')]);
    return { day, lights };
  } catch {
    return null;
  }
}

/** The picture at a smaller size, for chips and phones with less room. */
function shrink(img: HTMLImageElement, width: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = width / 2;
  canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas;
}

interface Earth {
  /** Draw the Earth with this longitude at the middle. */
  draw(lonDeg: number): void;
  /** False for the still picture: there is nothing to turn. */
  turns: boolean;
  resize(): void;
}

/** The Earth as a lit ball on the graphics chip; null where WebGL is not available. */
function webglEarth(canvas: HTMLCanvasElement, world: WorldData, photos: Photos | null): Earth | null {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' });
  if (!gl) return null;
  let ready = false;
  let uRes: WebGLUniformLocation | null = null;
  let uRadius: WebGLUniformLocation | null = null;
  let uLon: WebGLUniformLocation | null = null;
  let uTilt: WebGLUniformLocation | null = null;
  const build = (): boolean => {
    const shader = (type: number, source: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, source);
      gl.compileShader(s);
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
    };
    const vs = shader(gl.VERTEX_SHADER, VERTEX);
    const fs = shader(gl.FRAGMENT_SHADER, FRAGMENT);
    if (!vs || !fs) return false;
    const program = gl.createProgram()!;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
    gl.useProgram(program);
    // One big triangle covers the whole canvas.
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(program, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
    // A sharper map where the screen is sharp and the chip can hold it.
    const max = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number;
    const roomy = ((navigator as { deviceMemory?: number }).deviceMemory ?? 4) >= 3;
    const width = (window.devicePixelRatio || 1) > 1.4 && max >= 4096 && roomy ? 4096 : 2048;
    const texture = (unit: number, picture: TexImageSource) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, picture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    };
    if (photos && photos.day.naturalWidth <= width) texture(0, photos.day);
    else {
      const map = photos ? shrink(photos.day, width) : paintMap(world, width);
      texture(0, map);
      map.width = map.height = 0;
    }
    if (photos) texture(1, photos.lights);
    else {
      // Nothing lit up: one black dot.
      const dark = document.createElement('canvas');
      dark.width = dark.height = 1;
      dark.getContext('2d')!.fillRect(0, 0, 1, 1);
      texture(1, dark);
    }
    uRes = gl.getUniformLocation(program, 'uRes');
    uRadius = gl.getUniformLocation(program, 'uRadius');
    uLon = gl.getUniformLocation(program, 'uLon');
    uTilt = gl.getUniformLocation(program, 'uTilt');
    gl.uniform1i(gl.getUniformLocation(program, 'uMap'), 0);
    gl.uniform1i(gl.getUniformLocation(program, 'uLights'), 1);
    gl.uniform1f(uTilt, (TILT_DEG * Math.PI) / 180);
    gl.disable(gl.DEPTH_TEST);
    gl.clearColor(0, 0, 0, 0);
    return true;
  };
  try {
    ready = build();
  } catch {
    ready = false;
  }
  if (!ready) return null;
  // The chip can drop its pictures (a phone under memory pressure does): build them again when it is back.
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    ready = false;
  });
  canvas.addEventListener('webglcontextrestored', () => {
    try {
      ready = build();
    } catch {
      ready = false;
    }
    earth.resize();
  });
  const earth: Earth = {
    turns: true,
    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const size = Math.round(canvas.clientWidth * dpr);
      if (size < 2) return;
      if (canvas.width !== size || canvas.height !== size) canvas.width = canvas.height = size;
      if (!ready) return;
      gl.viewport(0, 0, size, size);
      gl.uniform2f(uRes, size, size);
      gl.uniform1f(uRadius, (size / 2) * PLANET);
    },
    draw(lonDeg) {
      if (!ready || canvas.width < 2) return;
      gl.uniform1f(uLon, (lonDeg * Math.PI) / 180);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
  return earth;
}

/** Without WebGL: one still picture of the Earth, drawn the ordinary way. */
function stillEarth(canvas: HTMLCanvasElement, world: WorldData): Earth {
  let size = 0;
  return {
    turns: false,
    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      size = Math.round(canvas.clientWidth * dpr);
      if (size >= 2) canvas.width = canvas.height = size;
    },
    draw(lonDeg) {
      const ctx = canvas.getContext('2d');
      if (!ctx || size < 2) return;
      const c = size / 2;
      const r = c * PLANET;
      ctx.clearRect(0, 0, size, size);
      const halo = ctx.createRadialGradient(c, c, r * 0.97, c, c, r * 1.15);
      halo.addColorStop(0, 'rgba(107, 171, 255, 0.55)');
      halo.addColorStop(1, 'rgba(107, 171, 255, 0)');
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, size, size);
      ctx.save();
      ctx.beginPath();
      ctx.arc(c, c, r, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = OCEAN[1];
      ctx.fillRect(0, 0, size, size);
      const ball = geoOrthographic().scale(r).translate([c, c]).rotate([-lonDeg, -TILT_DEG]).clipAngle(90).precision(0.5);
      paintWorld(ctx, ball, world, Math.max(1, size / 900));
      const shade = ctx.createRadialGradient(c - r * 0.42, c - r * 0.4, r * 0.1, c, c, r);
      shade.addColorStop(0, 'rgba(255, 255, 255, 0.1)');
      shade.addColorStop(0.5, 'rgba(0, 0, 0, 0)');
      shade.addColorStop(1, 'rgba(1, 5, 22, 0.8)');
      ctx.fillStyle = shade;
      ctx.fillRect(0, 0, size, size);
      ctx.restore();
    },
  };
}

/** Put the backdrop under the screens (call once, before the first screen opens). */
export function mountBackdrop(root: HTMLElement): void {
  const stars = h('canvas', { class: 'space-stars', 'aria-hidden': 'true' }) as HTMLCanvasElement;
  // A few stars that twinkle, on top of the painted ones (still when motion is reduced).
  const rnd = seeded(7);
  const twinkles = h('div', { class: 'space-twinkles', 'aria-hidden': 'true' });
  for (let i = 0; i < 22; i++) {
    const s = h('i', { class: 'twinkle' });
    s.style.left = `${(rnd() * 100).toFixed(2)}%`;
    s.style.top = `${(rnd() * 100).toFixed(2)}%`;
    s.style.animationDelay = `${(-rnd() * 6).toFixed(2)}s`;
    s.style.animationDuration = `${(3.5 + rnd() * 4).toFixed(2)}s`;
    twinkles.appendChild(s);
  }
  const canvas = h('canvas', { class: 'space-earth-canvas' }) as HTMLCanvasElement;
  const box = h('div', { class: 'space-earth', 'aria-hidden': 'true' }, canvas);
  const el = h('div', { class: 'space' }, stars, twinkles, box, h('div', { class: 'space-scrim' }));
  root.prepend(el);

  const repaint = () => paintStars(stars);
  new ResizeObserver(repaint).observe(stars);
  repaint();

  let earth: Earth | null = null;
  let lon = START_LON;
  let raf = 0;
  let last = 0;
  let drawn = Number.NaN;
  let noted = 0;
  const away = () => {
    const name = app.screenName;
    return !!name && OWN_GLOBE.has(name);
  };
  const frame = (t: number) => {
    raf = requestAnimationFrame(frame);
    if (!earth) return;
    const dt = last ? t - last : FRAME_MS;
    // Thirty pictures a second is plenty for something this slow, and half the work of sixty.
    if (dt < FRAME_MS - 2) return;
    last = t;
    // The Earth turns towards the east, so the places in the middle drift to the right.
    if (earth.turns && !store.settings.reduceMotion) lon -= (SPIN_DEG_PER_SEC * Math.min(dt, 250)) / 1000;
    if (lon === drawn) return;
    earth.draw(lon);
    drawn = lon;
    // For tests and bug reports: how far it has turned (written twice a second, not every frame).
    if (t - noted > 500) {
      noted = t;
      box.dataset.lon = lon.toFixed(2);
    }
  };
  const sync = () => {
    const hide = away();
    el.classList.toggle('earth-away', hide);
    // Out of sight, the Earth stops drawing: the game's own globe gets the whole frame budget.
    cancelAnimationFrame(raf);
    raf = 0;
    last = 0;
    // Coming back (from a game, or from another app) always draws afresh: a phone may have emptied the canvas.
    drawn = Number.NaN;
    if (!hide && !document.hidden) raf = requestAnimationFrame(frame);
  };
  app.onScreen(sync);
  document.addEventListener('visibilitychange', sync);
  new ResizeObserver(() => {
    earth?.resize();
    drawn = Number.NaN;
  }).observe(box);

  Promise.all([loadWorld(), loadPhotos()])
    .then(([world, photos]) => {
      earth = webglEarth(canvas, world, photos);
      if (!earth) {
        // A canvas that was asked for WebGL cannot draw the ordinary way: use a fresh one.
        const plain = h('canvas', { class: 'space-earth-canvas' }) as HTMLCanvasElement;
        canvas.replaceWith(plain);
        earth = stillEarth(plain, world);
      }
      box.dataset.earth = earth.turns ? 'webgl' : 'still';
      earth.resize();
      earth.draw(lon);
      drawn = lon;
      box.dataset.lon = lon.toFixed(2);
      requestAnimationFrame(() => el.classList.add('earth-ready'));
      sync();
    })
    .catch(() => {});
}
