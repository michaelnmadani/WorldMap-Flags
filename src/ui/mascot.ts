// Poppy, the hot-air balloon guide who narrates the game.
// One drawing with every pose inside it: the mood class on the wrapper shows the right arms,
// eyes, brows and mouth (see "Poppy" in main.css), so changing pose never rebuilds the SVG.
import { svgEl } from './dom';

export type Mood = 'happy' | 'wave' | 'cheer' | 'oops' | 'think' | 'point' | 'sleep';

export const MOODS: Mood[] = ['happy', 'wave', 'cheer', 'oops', 'think', 'point', 'sleep'];

let uid = 0;

const ENVELOPE = 'M60 4C27 4 9 29 9 56c0 23 16 37 30 47 8 6 11 12 11 12h20s3-6 11-12c14-10 30-24 30-47C111 29 93 4 60 4Z';
const ARM = '#6a3bd1';
const HAND = '#8f63ff';

/** An arm from a shoulder through a bend to a hand. */
const arm = (cls: string, d: string, hx: number, hy: number) => `
  <g class="pp-arm ${cls}">
    <path d="${d}" fill="none" stroke="${ARM}" stroke-width="8.2" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="${hx}" cy="${hy}" r="6.6" fill="${HAND}"/>
    <circle cx="${hx - 2}" cy="${hy - 2.2}" r="2.1" fill="#fff" opacity=".55"/>
  </g>`;

export function poppySvg(): SVGSVGElement {
  const id = `pp${++uid}`;
  return svgEl(`
<svg class="poppy-svg" viewBox="0 0 120 152" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <clipPath id="${id}-env"><path d="${ENVELOPE}"/></clipPath>
    <radialGradient id="${id}-shine" cx="32%" cy="24%" r="78%">
      <stop offset="0" stop-color="#fff" stop-opacity=".6"/>
      <stop offset=".42" stop-color="#fff" stop-opacity="0"/>
      <stop offset=".8" stop-color="#3a0b52" stop-opacity=".12"/>
      <stop offset="1" stop-color="#3a0b52" stop-opacity=".3"/>
    </radialGradient>
    <linearGradient id="${id}-basket" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#e7a35c"/>
      <stop offset="1" stop-color="#b8692c"/>
    </linearGradient>
    <radialGradient id="${id}-iris" cx="45%" cy="35%" r="65%">
      <stop offset="0" stop-color="#5a3fa0"/>
      <stop offset="1" stop-color="#1f1640"/>
    </radialGradient>
  </defs>

  <!-- arms that sit behind the balloon -->
  <g class="pp-arms-back">
    ${arm('arm-l-down', 'M20 74q-9 9-7 21', 13.5, 96)}
    ${arm('arm-r-down', 'M100 74q9 9 7 21', 106.5, 96)}
    ${arm('arm-l-up', 'M17 74q-17-3-18-34', -1, 39)}
    ${arm('arm-r-up', 'M103 74q17-3 18-34', 121, 39)}
    ${arm('arm-r-wave', 'M103 74q17-2 19-30', 122, 43)}
    ${arm('arm-l-point', 'M18 72q-8-1-16-6', 0, 64)}
  </g>

  <!-- ropes and basket -->
  <g stroke="#7d4f2b" stroke-width="2" stroke-linecap="round">
    <path d="M50 114l4 13M70 114l-4 13M60 115v12"/>
  </g>
  <g class="pp-basket">
    <path d="M45 127h30l-3 18a4 4 0 01-4 3.5H52a4 4 0 01-4-3.5z" fill="url(#${id}-basket)"/>
    <path d="M47.5 133.5h25M48.5 140h23" stroke="#9a5422" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M54 128v19M60 128v20M66 128v19" stroke="#c97a3a" stroke-width="1.3" opacity=".8"/>
    <rect x="42.5" y="123.5" width="35" height="6" rx="3" fill="#8f4d1d"/>
    <rect x="44" y="124.2" width="18" height="1.6" rx=".8" fill="#fff" opacity=".25"/>
  </g>

  <!-- the balloon -->
  <g clip-path="url(#${id}-env)">
    <rect x="0" y="0" width="120" height="120" fill="#ff5d8f"/>
    <path d="M60 4C38 4 22 29 22 56c0 26 13 45 24 59h7C44 99 35 80 35 56 35 29 46 4 60 4Z" fill="#2ec4b6"/>
    <path d="M60 4c22 0 38 25 38 52 0 26-13 45-24 59h-7c9-16 18-35 18-59 0-27-11-52-25-52Z" fill="#2ec4b6"/>
    <path d="M60 4C47 4 35 29 35 56c0 24 11 44 18 59h14c7-15 18-35 18-59C85 29 73 4 60 4Z" fill="#ffd23f"/>
    <g fill="none" stroke="#7a1f5a" stroke-opacity=".16" stroke-width="1.4">
      <path d="M60 4C38 4 22 29 22 56c0 26 13 45 24 59"/>
      <path d="M60 4c22 0 38 25 38 52 0 26-13 45-24 59"/>
      <path d="M60 4C47 4 35 29 35 56c0 24 11 44 18 59"/>
      <path d="M60 4c13 0 25 25 25 52 0 24-11 44-18 59"/>
    </g>
    <path d="M0 98q30 6 60 0t60 0v22H0z" fill="#7b3fe4"/>
    <path d="M0 98q30 6 60 0t60 0" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="2"/>
    <g fill="#ffd23f">
      <circle cx="22" cy="104" r="2"/><circle cx="41" cy="106.5" r="2"/><circle cx="60" cy="105" r="2"/>
      <circle cx="79" cy="106.5" r="2"/><circle cx="98" cy="104" r="2"/>
    </g>
    <rect x="0" y="0" width="120" height="120" fill="url(#${id}-shine)"/>
    <path d="M30 26q8-12 22-16" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="4" stroke-linecap="round"/>
  </g>
  <ellipse cx="60" cy="5.5" rx="8" ry="3.2" fill="#7b3fe4"/>

  <!-- face -->
  <g class="pp-cheeks" fill="#ff7fa5" opacity=".75">
    <ellipse cx="36" cy="73" rx="7.5" ry="4.6"/>
    <ellipse cx="84" cy="73" rx="7.5" ry="4.6"/>
  </g>
  <g class="pp-eyes">
    <g class="pp-eye-open">
      <ellipse cx="46" cy="58" rx="8.2" ry="9.6" fill="#fff"/>
      <ellipse cx="74" cy="58" rx="8.2" ry="9.6" fill="#fff"/>
      <g class="pp-pupils">
        <circle cx="47" cy="60" r="5.6" fill="url(#${id}-iris)"/>
        <circle cx="75" cy="60" r="5.6" fill="url(#${id}-iris)"/>
        <circle cx="49.2" cy="57.4" r="2" fill="#fff"/>
        <circle cx="77.2" cy="57.4" r="2" fill="#fff"/>
        <circle cx="45.4" cy="62.6" r=".9" fill="#fff" opacity=".8"/>
        <circle cx="73.4" cy="62.6" r=".9" fill="#fff" opacity=".8"/>
      </g>
      <path d="M38.6 51.5l-3.4-2.2M81.4 51.5l3.4-2.2" stroke="#2b2140" stroke-width="1.6" stroke-linecap="round"/>
    </g>
    <g class="pp-eye-happy" fill="none" stroke="#2b2140" stroke-width="3.4" stroke-linecap="round">
      <path d="M38.5 60q7.5-10 15 0M66.5 60q7.5-10 15 0"/>
    </g>
    <g class="pp-eye-shut" fill="none" stroke="#2b2140" stroke-width="3" stroke-linecap="round">
      <path d="M39 57q7 6 14 0M67 57q7 6 14 0"/>
    </g>
  </g>
  <g class="pp-brows" fill="none" stroke="#2b2140" stroke-width="2.8" stroke-linecap="round">
    <path class="brow-worry" d="M38 45q6-1 12-5M70 40q6 4 12 5"/>
    <path class="brow-up" d="M39 44q6-5 12-3M69 40q6-4 12 0"/>
  </g>
  <g class="pp-mouth">
    <path class="pp-smile" d="M49 72q11 13 22 0q-11 5-22 0Z" fill="#7a1f3d"/>
    <g class="pp-open">
      <path d="M47 70.5q13 20 26 0q-13 3-26 0Z" fill="#7a1f3d"/>
      <path d="M53 79q7 5 14 0q-7-3.5-14 0Z" fill="#ff7aa2"/>
    </g>
    <ellipse class="pp-o" cx="60" cy="76" rx="4.6" ry="5.6" fill="#7a1f3d"/>
    <path class="pp-hmm" d="M53 76q4-2 7 0t7-1" fill="none" stroke="#7a1f3d" stroke-width="2.6" stroke-linecap="round"/>
    <ellipse class="pp-snore" cx="60" cy="76" rx="3" ry="2.2" fill="#7a1f3d"/>
  </g>

  <!-- arms in front of the balloon -->
  <g class="pp-arms-front">
    ${arm('arm-l-cheek', 'M16 80q8 6 18-4', 34, 75)}
    ${arm('arm-r-cheek', 'M104 80q-8 6-18-4', 86, 75)}
    ${arm('arm-r-chin', 'M104 82q-3 15-30 9', 68, 89)}
  </g>

  <!-- little extras for some poses -->
  <g class="pp-extra pp-sparkles" fill="#ffd23f">
    <path d="M14 18l2.2 5.8 5.8 2.2-5.8 2.2L14 34l-2.2-5.8L6 26l5.8-2.2z"/>
    <path d="M106 10l1.7 4.3 4.3 1.7-4.3 1.7L106 22l-1.7-4.3-4.3-1.7 4.3-1.7z"/>
    <circle cx="100" cy="30" r="2.2"/><circle cx="22" cy="8" r="1.8"/>
  </g>
  <g class="pp-extra pp-sweat">
    <path d="M93 38q6 8 0 13q-6-5 0-13z" fill="#bfe9ff" stroke="#fff" stroke-width="1.4"/>
    <path d="M91 45q.5 2 1.6 3" stroke="#fff" stroke-width="1.2" stroke-linecap="round" fill="none"/>
  </g>
  <g class="pp-extra pp-thought" fill="#fff" stroke="#c9d6ff" stroke-width="1.2">
    <circle cx="98" cy="24" r="3"/><circle cx="106" cy="14" r="4.5"/><circle cx="116" cy="2" r="6.5"/>
  </g>
  <g class="pp-extra pp-zzz" fill="none" stroke="#6a3bd1" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M90 30h11l-11 12h11"/><path d="M106 10h9l-9 10h9"/>
  </g>
</svg>`);
}

export class Mascot {
  readonly el: HTMLDivElement;
  private mood: Mood = 'happy';
  private moodTimer = 0;

  constructor(size: 'sm' | 'md' | 'lg' = 'md', mood: Mood = 'happy') {
    this.el = document.createElement('div');
    this.el.className = `poppy poppy-${size} mood-${mood}`;
    this.mood = mood;
    this.el.appendChild(poppySvg());
  }

  /** Change pose; with `ms`, go back to the resting pose afterwards. */
  setMood(mood: Mood, ms = 0, rest: Mood = 'happy'): void {
    window.clearTimeout(this.moodTimer);
    this.el.classList.remove(`mood-${this.mood}`);
    this.mood = mood;
    this.el.classList.add(`mood-${mood}`);
    if (mood === 'cheer') this.bump('bounce');
    if (mood === 'oops') this.bump('wobble');
    if (ms > 0) this.moodTimer = window.setTimeout(() => this.setMood(rest), ms);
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
