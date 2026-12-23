// Visual celebration effects: confetti bursts, fireworks, floating score text.
import { store } from '../core/store';
import { grownUp } from '../core/edition';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vr: number;
  size: number;
  color: string;
  shape: 'rect' | 'circle' | 'star';
  life: number;
  maxLife: number;
  gravity: number;
  drag: number;
}

const COLORS = ['#ff3b6b', '#ffd23f', '#3bceac', '#4cc9f0', '#a06cd5', '#ff8a3d', '#ffffff'];

class Confetti {
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private parts: Particle[] = [];
  private running = false;
  private dpr = 1;

  private ensure(): void {
    if (this.canvas) return;
    const c = document.createElement('canvas');
    c.className = 'fx-canvas';
    c.setAttribute('aria-hidden', 'true');
    document.body.appendChild(c);
    this.canvas = c;
    this.ctx = c.getContext('2d');
    const resize = () => {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      c.width = innerWidth * this.dpr;
      c.height = innerHeight * this.dpr;
    };
    resize();
    addEventListener('resize', resize);
  }

  private get reduced(): boolean {
    // The grown-up edition has no confetti, balloons or shaking.
    return store.settings.reduceMotion || grownUp();
  }

  burst(x: number, y: number, opts: { count?: number; power?: number; spread?: number; angle?: number; colors?: string[] } = {}): void {
    if (this.reduced) return;
    this.ensure();
    const count = opts.count ?? 40;
    const power = opts.power ?? 9;
    const spread = opts.spread ?? Math.PI * 2;
    const angle = opts.angle ?? -Math.PI / 2;
    const colors = opts.colors ?? COLORS;
    for (let i = 0; i < count; i++) {
      const a = angle + (Math.random() - 0.5) * spread;
      const v = power * (0.45 + Math.random() * 0.75);
      const shapes: Particle['shape'][] = ['rect', 'rect', 'circle', 'star'];
      this.parts.push({
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.4,
        size: 5 + Math.random() * 7,
        color: colors[Math.floor(Math.random() * colors.length)],
        shape: shapes[Math.floor(Math.random() * shapes.length)],
        life: 0,
        maxLife: 70 + Math.random() * 50,
        gravity: 0.28,
        drag: 0.985,
      });
    }
    this.run();
  }

  /** Confetti falling from the top of the screen. */
  rain(count = 120): void {
    if (this.reduced) return;
    this.ensure();
    for (let i = 0; i < count; i++) {
      this.parts.push({
        x: Math.random() * innerWidth,
        y: -20 - Math.random() * innerHeight * 0.6,
        vx: (Math.random() - 0.5) * 2,
        vy: 2 + Math.random() * 3,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.3,
        size: 6 + Math.random() * 7,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        shape: Math.random() < 0.7 ? 'rect' : 'circle',
        life: 0,
        maxLife: 260,
        gravity: 0.05,
        drag: 0.995,
      });
    }
    this.run();
  }

  firework(x: number, y: number): void {
    const hue = COLORS[Math.floor(Math.random() * (COLORS.length - 1))];
    this.burst(x, y, { count: 55, power: 7, colors: [hue, '#ffffff', '#ffd23f'] });
  }

  private run(): void {
    if (this.running) return;
    this.running = true;
    const step = () => {
      const ctx = this.ctx;
      const c = this.canvas;
      if (!ctx || !c) return;
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.clearRect(0, 0, c.width, c.height);
      this.parts = this.parts.filter((p) => p.life < p.maxLife && p.y < innerHeight + 40);
      for (const p of this.parts) {
        p.life++;
        p.vx *= p.drag;
        p.vy = p.vy * p.drag + p.gravity;
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vr;
        const fade = Math.min(1, (p.maxLife - p.life) / 25);
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.shape === 'rect') ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        else if (p.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(0, 0, p.size / 2.6, 0, Math.PI * 2);
          ctx.fill();
        } else {
          star(ctx, p.size / 1.6);
          ctx.fill();
        }
        ctx.restore();
      }
      if (this.parts.length) requestAnimationFrame(step);
      else {
        ctx.clearRect(0, 0, c.width, c.height);
        this.running = false;
      }
    };
    requestAnimationFrame(step);
  }
}

function star(ctx: CanvasRenderingContext2D, r: number): void {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rr = i % 2 === 0 ? r : r * 0.45;
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
}

export const confetti = new Confetti();

/** Floating "+150" style text that drifts up from an element. */
export function floatText(from: Element, text: string, cls = ''): void {
  const r = from.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = `float-text ${cls}`;
  el.textContent = text;
  el.style.left = `${r.left + r.width / 2}px`;
  el.style.top = `${r.top + r.height / 2}px`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1400);
}

export function centerOf(el: Element): [number, number] {
  const r = el.getBoundingClientRect();
  return [r.left + r.width / 2, r.top + r.height / 2];
}

export function shake(el: Element): void {
  if (store.settings.reduceMotion || grownUp()) return;
  el.classList.remove('shake');
  void (el as HTMLElement).offsetWidth;
  el.classList.add('shake');
}

/** A bunch of balloons floating up the screen (Poppy's "Balloon-tastic!"). */
export function balloons(count = 9): void {
  if (store.settings.reduceMotion || grownUp()) return;
  const colors = ['#ff4f81', '#ffbf2e', '#12b886', '#4d7cfe', '#a06cd5', '#ff8a3d'];
  const layer = document.createElement('div');
  layer.className = 'balloons';
  layer.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < count; i++) {
    const b = document.createElement('span');
    b.className = 'balloon';
    b.style.setProperty('--x', `${6 + ((i + Math.random() * 0.7) / count) * 88}%`);
    b.style.setProperty('--sway', `${(Math.random() - 0.5) * 60}px`);
    b.style.setProperty('--size', `${44 + Math.random() * 30}px`);
    b.style.setProperty('--color', colors[i % colors.length]);
    b.style.animationDelay = `${Math.random() * 0.35}s`;
    b.style.animationDuration = `${1.9 + Math.random() * 0.9}s`;
    layer.appendChild(b);
  }
  document.body.appendChild(layer);
  setTimeout(() => layer.remove(), 3400);
}
