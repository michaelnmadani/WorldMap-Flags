// Mountains and valleys on Atlas's globe: the light and shade of the ground (public/relief, made by
// scripts/make-world-relief.py), wrapped round the ball by the graphics chip and laid over the coloured
// countries. The picture is clear over the sea and over flat ground.
//
// One small WebGL canvas serves every globe on the screen. The whole Earth is one picture; when a globe comes
// closer, the squares of the finer one that are in view are fetched. Without WebGL, or without the pictures, the
// globe simply stays flat.
import { geoRotation } from 'd3-geo';

const VERTEX = `
attribute vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const FRAGMENT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uCentre;
uniform float uRadius;
uniform mat3 uView;
uniform float uLon;
uniform vec4 uPart;
uniform sampler2D uShade;
uniform sampler2D uHeights;
void main() {
  vec2 p = (gl_FragCoord.xy - uCentre) / uRadius;
  float d2 = dot(p, p);
  if (d2 >= 1.0) discard;
  float z = sqrt(1.0 - d2);
  vec3 q = uView * vec3(p, z);
  float lat = asin(clamp(q.z, -1.0, 1.0));
  // Longitude counted from the middle of the view, so that it runs on evenly over the edge of the flat map.
  float away = mod(atan(q.y, q.x) - uLon + 3.14159265359, 6.28318530718) - 3.14159265359;
  float lon = uLon + away;
  // Which part of the picture: from the west and the north, in turns and half turns of the Earth.
  vec2 at = vec2(lon / 6.28318530718 + 0.5, 0.5 - lat / 3.14159265359);
  vec2 uv = (at - uPart.xy) * uPart.zw;
  if (uPart.z > 1.0) {
    uv.x = fract(at.x - uPart.x) * uPart.z;
    if (uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) discard;
    uv = (uv * 2040.0 + 4.0) / 2048.0;
  }
  float shade = texture2D(uShade, uv).r * 255.0 - 128.0;
  float height = texture2D(uHeights, at).r;
  // The higher the ground, the browner; the highest of all is pale again.
  float brown = 0.62 * smoothstep(0.3, 0.75, height);
  vec3 earth = mix(vec3(0.60, 0.44, 0.27), vec3(0.93, 0.91, 0.88), smoothstep(0.82, 1.0, height));
  float dark = 0.78 * clamp((-shade - 1.5) / 126.0, 0.0, 1.0);
  float bright = 0.55 * clamp((shade - 1.5) / 126.0, 0.0, 1.0);
  // Towards the edge of the ball the ground is seen from the side and only shimmers, so it is left out.
  float face = smoothstep(0.0, 0.3, z);
  vec4 c = vec4(earth * brown, brown);
  c = c * (1.0 - dark) + vec4(vec3(0.17, 0.11, 0.09) * dark, dark);
  c = c * (1.0 - bright) + vec4(vec3(1.0, 0.98, 0.92) * bright, bright);
  gl_FragColor = c * face;
}`;

/** The view of a globe, in pixels of the screen. */
export interface ReliefView {
  width: number;
  height: number;
  radius: number;
  /** As d3-geo's rotation: longitude, latitude and roll. */
  rotation: [number, number, number];
}

const BASE = `${import.meta.env.BASE_URL}relief/`;
/** Finer than the picture of the whole Earth once the ball is this many pixels round. */
const FINE_FROM = 2700;

type State = 'none' | 'loading' | 'ready' | 'failed';
let state: State = 'none';
let canvas: HTMLCanvasElement | null = null;
let gl: WebGLRenderingContext | null = null;
let program: WebGLProgram | null = null;
let world: WebGLTexture | null = null;
let heights: WebGLTexture | null = null;
const parts = new Map<string, WebGLTexture | 'loading' | 'failed'>();
const at = new Map<string, WebGLUniformLocation | null>();
const listeners = new Set<() => void>();
/** Goes up whenever there is something new to draw. */
let version = 0;

const changed = () => {
  version++;
  for (const f of listeners) f();
};

/** Calls back whenever more of the ground has arrived. Returns the way to stop. */
export function onRelief(f: () => void): () => void {
  listeners.add(f);
  return () => listeners.delete(f);
}
export const reliefVersion = (): number => version;

async function picture(name: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = `${BASE}${name}.webp`;
  await img.decode();
  return img;
}

function texture(img: HTMLImageElement, round: boolean): WebGLTexture {
  const g = gl!;
  const t = g.createTexture()!;
  g.activeTexture(g.TEXTURE0);
  g.bindTexture(g.TEXTURE_2D, t);
  // Grey pictures: one byte for each dot.
  g.texImage2D(g.TEXTURE_2D, 0, g.LUMINANCE, g.LUMINANCE, g.UNSIGNED_BYTE, img);
  g.generateMipmap(g.TEXTURE_2D);
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, round ? g.REPEAT : g.CLAMP_TO_EDGE);
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
  return t;
}

function build(): boolean {
  if (!gl) return false;
  const g = gl;
  const shader = (type: number, source: string) => {
    const s = g.createShader(type)!;
    g.shaderSource(s, source);
    g.compileShader(s);
    return s;
  };
  program = g.createProgram()!;
  g.attachShader(program, shader(g.VERTEX_SHADER, VERTEX));
  g.attachShader(program, shader(g.FRAGMENT_SHADER, FRAGMENT));
  g.linkProgram(program);
  if (!g.getProgramParameter(program, g.LINK_STATUS)) return false;
  g.useProgram(program);
  // One big triangle covers the whole canvas.
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
  g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
  const aPos = g.getAttribLocation(program, 'aPos');
  g.enableVertexAttribArray(aPos);
  g.vertexAttribPointer(aPos, 2, g.FLOAT, false, 0, 0);
  for (const name of ['uCentre', 'uRadius', 'uView', 'uLon', 'uPart', 'uShade', 'uHeights']) at.set(name, g.getUniformLocation(program, name));
  g.uniform1i(at.get('uShade')!, 0);
  g.uniform1i(at.get('uHeights')!, 1);
  g.disable(g.DEPTH_TEST);
  g.disable(g.BLEND);
  g.clearColor(0, 0, 0, 0);
  return true;
}

/** Fetches the Earth's light and shade; safe to call again and again. */
export async function loadRelief(): Promise<void> {
  if (state !== 'none') return;
  state = 'loading';
  try {
    const [shade, high] = await Promise.all([picture('world'), picture('heights')]);
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.addEventListener('webglcontextlost', (e) => {
        // A phone short of memory takes the pictures away; they are fetched again once the chip is back.
        e.preventDefault();
        state = 'failed';
        world = heights = null;
        parts.clear();
        changed();
      });
      canvas.addEventListener('webglcontextrestored', () => {
        state = 'none';
        void loadRelief();
      });
      gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: 'low-power' });
    }
    if (!gl || gl.isContextLost() || !build()) throw new Error('no WebGL');
    world = texture(shade, true);
    heights = texture(high, true);
    state = 'ready';
    changed();
  } catch {
    state = 'failed';
  }
}

/** The square of the finer picture, if it is here; otherwise it is sent for. */
function part(name: string): WebGLTexture | null {
  const have = parts.get(name);
  if (have) return typeof have === 'string' ? null : have;
  parts.set(name, 'loading');
  picture(name).then(
    (img) => {
      if (state !== 'ready') return void parts.delete(name);
      parts.set(name, texture(img, false));
      changed();
    },
    () => parts.set(name, 'failed'),
  );
  return null;
}

/** The squares in view: [column, row]. */
function inView(view: ReliefView, toEarth: (p: [number, number]) => [number, number]): [number, number][] {
  const { width, height, radius } = view;
  const seen = new Set<string>();
  const steps = 12;
  for (let i = 0; i <= steps; i++) {
    for (let j = 0; j <= steps; j++) {
      const x = ((i / steps - 0.5) * width) / radius;
      const y = ((0.5 - j / steps) * height) / radius;
      const d2 = x * x + y * y;
      if (d2 >= 0.98) continue;
      const [lon, lat] = toEarth([(Math.atan2(x, Math.sqrt(1 - d2)) * 180) / Math.PI, (Math.asin(y) * 180) / Math.PI]);
      seen.add(`${Math.min(3, Math.floor((((lon + 180) % 360) + 360) % 360 / 90))}-${lat >= 0 ? 0 : 1}`);
    }
  }
  return [...seen].map((s) => s.split('-').map(Number) as [number, number]);
}

/**
 * The light and shade for a view of the globe, on a canvas at least as big as asked for (the picture is in its
 * lower left corner), or null while there is nothing to show. It is drawn over at the next call.
 */
export function drawRelief(view: ReliefView): HTMLCanvasElement | null {
  if (state !== 'ready' || !gl || !canvas || !world) return null;
  const { width, height, radius } = view;
  if (canvas.width < width) canvas.width = width;
  if (canvas.height < height) canvas.height = height;
  const turn = geoRotation(view.rotation);
  const toEarth = (p: [number, number]) => turn.invert(p) as [number, number];
  const axis = (p: [number, number]) => {
    const [lon, lat] = toEarth(p).map((v) => (v * Math.PI) / 180);
    return [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)];
  };
  gl.viewport(0, 0, width, height);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.uniform2f(at.get('uCentre')!, width / 2, height / 2);
  gl.uniform1f(at.get('uRadius')!, radius);
  gl.uniformMatrix3fv(at.get('uView')!, false, [...axis([90, 0]), ...axis([0, 90]), ...axis([0, 0])]);
  gl.uniform1f(at.get('uLon')!, (toEarth([0, 0])[0] * Math.PI) / 180);
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, heights);
  gl.activeTexture(gl.TEXTURE0);
  const fill = (t: WebGLTexture, box: [number, number, number, number]) => {
    gl!.bindTexture(gl!.TEXTURE_2D, t);
    gl!.uniform4f(at.get('uPart')!, ...box);
    gl!.drawArrays(gl!.TRIANGLES, 0, 3);
  };
  const fine = 2 * Math.PI * radius > FINE_FROM ? inView(view, toEarth) : [];
  const ready = fine.map(([i, j]) => ({ i, j, t: part(`${i}-${j}`) }));
  if (!ready.length || ready.some((r) => !r.t)) fill(world, [0, 0, 1, 1]);
  for (const { i, j, t } of ready) if (t) fill(t, [i / 4, j / 2, 4, 2]);
  return canvas;
}
