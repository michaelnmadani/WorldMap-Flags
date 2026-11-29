// Poppy, the hot-air balloon guide who narrates the game.
import { svgEl } from './dom';

export type Mood = 'happy' | 'cheer' | 'oops' | 'think';

let uid = 0;

export function poppySvg(): SVGSVGElement {
  const id = `pp${++uid}`;
  return svgEl(`
<svg class="poppy-svg" viewBox="0 0 120 152" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <clipPath id="${id}-env"><path d="M60 6C28 6 10 30 10 56c0 22 16 36 30 46 8 6 10 12 10 12h20s2-6 10-12c14-10 30-24 30-46C110 30 92 6 60 6Z"/></clipPath>
    <radialGradient id="${id}-shine" cx="35%" cy="28%" r="70%">
      <stop offset="0" stop-color="#fff" stop-opacity=".55"/>
      <stop offset=".5" stop-color="#fff" stop-opacity="0"/>
      <stop offset="1" stop-color="#2a0040" stop-opacity=".22"/>
    </radialGradient>
  </defs>
  <g class="pp-ropes" stroke="#8a5a36" stroke-width="2" stroke-linecap="round">
    <path d="M51 113 54 127M69 113 66 127M60 114v13"/>
  </g>
  <g class="pp-basket">
    <rect x="46" y="125" width="28" height="20" rx="5" fill="#d08a45"/>
    <path d="M46 132h28M46 138h28" stroke="#a8612a" stroke-width="2"/>
    <path d="M53 125v20M60 125v20M67 125v20" stroke="#b66f33" stroke-width="1.5"/>
    <rect x="44" y="123" width="32" height="5" rx="2.5" fill="#a8612a"/>
  </g>
  <g clip-path="url(#${id}-env)">
    <rect x="0" y="0" width="120" height="120" fill="#ff5d8f"/>
    <path d="M60 6C38 6 26 30 26 56c0 26 14 44 24 58h6C46 98 40 80 40 56 40 30 46 6 60 6Z" fill="#33c6b8"/>
    <path d="M60 6c22 0 34 24 34 50 0 26-14 44-24 58h-6c10-16 16-34 16-58 0-26-6-50-20-50Z" fill="#33c6b8"/>
    <path d="M60 6C47 6 40 30 40 56c0 24 10 44 16 58h8c6-14 16-34 16-58C80 30 73 6 60 6Z" fill="#ffd23f"/>
    <rect x="0" y="100" width="120" height="20" fill="#7b3fe4"/>
    <path d="M0 100h120" stroke="#fff" stroke-opacity=".5" stroke-width="2"/>
    <rect x="0" y="0" width="120" height="120" fill="url(#${id}-shine)"/>
  </g>
  <ellipse cx="38" cy="72" rx="7" ry="4.5" fill="#ff8fb0" opacity=".8"/>
  <ellipse cx="82" cy="72" rx="7" ry="4.5" fill="#ff8fb0" opacity=".8"/>
  <g class="pp-eyes">
    <g class="pp-eye-open">
      <ellipse cx="46" cy="58" rx="7" ry="8.5" fill="#fff"/>
      <ellipse cx="74" cy="58" rx="7" ry="8.5" fill="#fff"/>
      <circle class="pp-pupil" cx="47" cy="60" r="4.6" fill="#2b2140"/>
      <circle class="pp-pupil" cx="75" cy="60" r="4.6" fill="#2b2140"/>
      <circle cx="48.6" cy="57.8" r="1.7" fill="#fff"/>
      <circle cx="76.6" cy="57.8" r="1.7" fill="#fff"/>
    </g>
    <g class="pp-eye-happy" fill="none" stroke="#2b2140" stroke-width="3.2" stroke-linecap="round">
      <path d="M39 60q7-9 14 0M67 60q7-9 14 0"/>
    </g>
  </g>
  <g class="pp-brows" fill="none" stroke="#2b2140" stroke-width="2.6" stroke-linecap="round">
    <path d="M39 46q6-4 12-1M69 45q6-3 12 1"/>
  </g>
  <g class="pp-mouth">
    <path class="pp-smile" d="M49 71q11 13 22 0q-11 5-22 0Z" fill="#7a1f3d"/>
    <g class="pp-open"><path d="M47 70q13 20 26 0Z" fill="#7a1f3d"/><path d="M53 78q7 5 14 0q-7-3-14 0Z" fill="#ff7aa2"/></g>
    <ellipse class="pp-o" cx="60" cy="76" rx="5" ry="6" fill="#7a1f3d"/>
  </g>
</svg>`);
}

export class Mascot {
  readonly el: HTMLDivElement;
  private mood: Mood = 'happy';
  private moodTimer = 0;

  constructor(size: 'sm' | 'md' | 'lg' = 'md') {
    this.el = document.createElement('div');
    this.el.className = `poppy poppy-${size} mood-happy`;
    this.el.appendChild(poppySvg());
  }

  setMood(mood: Mood, ms = 0): void {
    window.clearTimeout(this.moodTimer);
    this.el.classList.remove(`mood-${this.mood}`);
    this.mood = mood;
    this.el.classList.add(`mood-${mood}`);
    if (mood === 'cheer') this.bump('bounce');
    if (mood === 'oops') this.bump('wobble');
    if (ms > 0) this.moodTimer = window.setTimeout(() => this.setMood('happy'), ms);
  }

  talk(on: boolean): void {
    this.el.classList.toggle('talking', on);
  }

  private bump(cls: string): void {
    this.el.classList.remove('bounce', 'wobble');
    void this.el.offsetWidth;
    this.el.classList.add(cls);
  }
}
