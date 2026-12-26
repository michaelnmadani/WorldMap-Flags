// Globe Hopper's own picture set. Every emoji the game used to show is drawn here in one style
// (flat, rounded, soft shading, the game's colours) so the game looks the same on every phone.
// `dom.append` swaps any of these emoji in on-screen text for its drawing automatically.

import { grownUp, tx } from '../core/edition';
import { awardKey, LINE_ICONS } from '../edition/grownupIcons';

const S = (body: string) => `<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;

// palette
const INK = '#1b2a6b';
const PINK = '#ff4f81';
const PINK_D = '#d93263';
const YEL = '#ffc23c';
const YEL_D = '#e89a12';
const TEAL = '#2ec4b6';
const TEAL_D = '#14a090';
const BLUE = '#4d7cfe';
const BLUE_D = '#2f57d6';
const SKY = '#4fb6ff';
const SKY_D = '#2389e0';
const PURPLE = '#8b5cf6';
const PURPLE_D = '#6a3bd1';
const GREEN = '#34c759';
const GREEN_D = '#22a046';
const RED = '#ff5a5f';
const RED_D = '#d93a3f';
const ORANGE = '#ff8a3d';
const ORANGE_D = '#e2661c';
const GREY = '#c9d3ea';
const GREY_D = '#9aa8cc';

const shine = (cx: number, cy: number, rx: number, ry: number, rot = -30) =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#fff" opacity=".45" transform="rotate(${rot} ${cx} ${cy})"/>`;

// ---------------------------------------------------------------- shared shapes

const STAR_PATH = 'M24 5.5l5.4 11.1 12.2 1.8-8.8 8.6 2.1 12.1L24 33.4l-10.9 5.7 2.1-12.1-8.8-8.6 12.2-1.8z';
const star = (fill = YEL, shade = YEL_D) =>
  S(
    `<path d="${STAR_PATH}" fill="${shade}" stroke="${shade}" stroke-width="5" stroke-linejoin="round" transform="translate(0 1.5)"/>` +
      `<path d="${STAR_PATH}" fill="${fill}" stroke="${fill}" stroke-width="4" stroke-linejoin="round"/>` +
      shine(19, 16, 4, 2.2, -35),
  );

const HEART_PATH = 'M24 41s-15-8.6-15-20.2C9 14.5 13.3 10 18.6 10c2.6 0 4.4 1.3 5.4 3 1-1.7 2.8-3 5.4-3C34.7 10 39 14.5 39 20.8 39 32.4 24 41 24 41z';
const heart = (fill: string, shade: string, empty = false) =>
  S(
    empty
      ? `<path d="${HEART_PATH}" fill="#fff" stroke="${GREY_D}" stroke-width="3.2" stroke-linejoin="round"/>`
      : `<path d="${HEART_PATH}" fill="${shade}" transform="translate(0 2)"/><path d="${HEART_PATH}" fill="${fill}"/>` + shine(17, 17, 4, 2.6, -40),
  );

const globe = (variant: 0 | 1 | 2) => {
  const land = [
    // Africa + Europe
    'M22 11c4 0 7 2 7 5s-3 3-2 6 4 3 4 7-3 7-5 9c-2-2-2-5-3-8s-5-3-5-7 1-5 3-7-2-5 1-5z',
    // Americas
    'M13 11c4-1 8 1 8 4s-3 4-5 5 1 4 3 6 2 6 0 9c-2-1-4-4-4-7s-4-4-5-7 0-9 3-10z',
    // Asia + Australia
    'M26 12c5-1 11 1 12 5s-2 6-5 6-4 3-7 2-3-4-3-7 1-5 3-6zM33 31c3 0 5 1 5 3s-3 3-5 2-3-5 0-5z',
  ][variant];
  return S(
    `<circle cx="24" cy="25.5" r="18" fill="${SKY_D}"/><circle cx="24" cy="24" r="18" fill="${SKY}"/>` +
      `<clipPath id="gl${variant}"><circle cx="24" cy="24" r="18"/></clipPath>` +
      `<g clip-path="url(#gl${variant})"><path d="${land}" fill="${GREEN}"/><path d="${land}" fill="${GREEN_D}" opacity=".35" transform="translate(1.5 1.5)"/>` +
      `<circle cx="30" cy="30" r="18" fill="#0b3d91" opacity=".12"/></g>` +
      shine(16, 14, 5, 2.6),
  );
};

const flagOnPole = (cloth: string) =>
  S(
    `<rect x="10" y="6" width="4" height="38" rx="2" fill="${GREY_D}"/><circle cx="12" cy="6.5" r="3" fill="${YEL}"/>` +
      `<path d="M14 9c8-4 13 4 24 0v17c-11 4-16-4-24 0z" fill="${shadeOf(cloth)}" transform="translate(0 1.5)"/>` +
      `<path d="M14 9c8-4 13 4 24 0v17c-11 4-16-4-24 0z" fill="${cloth}"/>` +
      shine(21, 12, 3.4, 1.6, -15),
  );

function shadeOf(c: string): string {
  return { [RED]: RED_D, [PINK]: PINK_D, [BLUE]: BLUE_D, [TEAL]: TEAL_D, [YEL]: YEL_D, [PURPLE]: PURPLE_D }[c] ?? c;
}

const medal = (fill: string, shade: string, n: number) =>
  S(
    `<path d="M14 4h8l4 14h-8z" fill="${BLUE}"/><path d="M34 4h-8l-4 14h8z" fill="${PINK}"/>` +
      `<circle cx="24" cy="31" r="13" fill="${shade}"/><circle cx="24" cy="29.5" r="13" fill="${fill}"/>` +
      `<circle cx="24" cy="29.5" r="9" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2"/>` +
      `<text x="24" y="35" text-anchor="middle" font-family="Fredoka, Arial Rounded MT Bold, sans-serif" font-weight="700" font-size="15" fill="#fff" stroke="${shade}" stroke-width=".8">${n}</text>`,
  );

const clockFace = (ring: string, ringShade: string) =>
  `<circle cx="24" cy="27.5" r="16" fill="${ringShade}"/><circle cx="24" cy="26" r="16" fill="${ring}"/>` +
  `<circle cx="24" cy="26" r="11.5" fill="#fff"/>` +
  `<path d="M24 26v-7M24 26l5 3" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><circle cx="24" cy="26" r="2" fill="${INK}"/>`;

const arrowsLoop = (once = false) =>
  S(
    `<path d="M36 20a13 13 0 00-23-4" fill="none" stroke="${BLUE_D}" stroke-width="6" stroke-linecap="round" transform="translate(0 1.5)"/>` +
      `<path d="M36 20a13 13 0 00-23-4" fill="none" stroke="${BLUE}" stroke-width="6" stroke-linecap="round"/>` +
      `<path d="M8 9l3 11 10-4z" fill="${BLUE}" stroke="${BLUE}" stroke-width="2.4" stroke-linejoin="round"/>` +
      `<path d="M12 28a13 13 0 0023 4" fill="none" stroke="${TEAL_D}" stroke-width="6" stroke-linecap="round" transform="translate(0 1.5)"/>` +
      `<path d="M12 28a13 13 0 0023 4" fill="none" stroke="${TEAL}" stroke-width="6" stroke-linecap="round"/>` +
      `<path d="M40 39l-3-11-10 4z" fill="${TEAL}" stroke="${TEAL}" stroke-width="2.4" stroke-linejoin="round"/>` +
      (once ? `<circle cx="24" cy="24" r="5" fill="${YEL}"/><text x="24" y="27.4" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="700" font-size="9" fill="${INK}">1</text>` : ''),
  );

const person = (x: number, fill: string, shade: string, scale = 1) =>
  `<g transform="translate(${x} 0) scale(${scale})" transform-origin="0 44">` +
  `<path d="M-10 44c0-9 4-15 10-15s10 6 10 15z" fill="${shade}"/><path d="M-10 43c0-9 4-14 10-14s10 5 10 14z" fill="${fill}"/>` +
  `<circle cx="0" cy="20" r="7.5" fill="#ffd2b0"/><path d="M-7.6 19c0-6 3.5-8.5 7.6-8.5s7.6 2.5 7.6 8.5c-2-3-5-4-7.6-4s-5.6 1-7.6 4z" fill="${INK}" opacity=".85"/>` +
  `<circle cx="-2.6" cy="21" r="1.1" fill="${INK}"/><circle cx="2.6" cy="21" r="1.1" fill="${INK}"/></g>`;

// ---------------------------------------------------------------- animal faces (player avatars)

interface FaceOpts {
  fur: string;
  shade: string;
  ears?: string; // svg drawn behind the head
  front?: string; // svg drawn on top (muzzle, markings)
  eyes?: string;
  nose?: string;
  cheeks?: boolean;
  head?: string; // replaces the round head
}
const EYES = `<circle cx="18" cy="25" r="2.7" fill="${INK}"/><circle cx="30" cy="25" r="2.7" fill="${INK}"/><circle cx="19" cy="24" r=".9" fill="#fff"/><circle cx="31" cy="24" r=".9" fill="#fff"/>`;
const SMILE = `<path d="M21 31.5q3 2.6 6 0" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>`;
const face = (o: FaceOpts) =>
  S(
    (o.ears ?? '') +
      (o.head ?? `<circle cx="24" cy="27.5" r="17" fill="${o.shade}"/><circle cx="24" cy="26" r="17" fill="${o.fur}"/>`) +
      (o.front ?? '') +
      (o.cheeks === false ? '' : `<ellipse cx="14.5" cy="30" rx="3" ry="2" fill="${PINK}" opacity=".35"/><ellipse cx="33.5" cy="30" rx="3" ry="2" fill="${PINK}" opacity=".35"/>`) +
      (o.eyes ?? EYES) +
      (o.nose ?? `<ellipse cx="24" cy="28.6" rx="2.3" ry="1.7" fill="${INK}"/>` + SMILE),
  );

const roundEars = (fill: string, inner: string, y = 12, x = 11) =>
  `<circle cx="${x}" cy="${y}" r="6.5" fill="${fill}"/><circle cx="${48 - x}" cy="${y}" r="6.5" fill="${fill}"/>` +
  `<circle cx="${x}" cy="${y}" r="3.4" fill="${inner}"/><circle cx="${48 - x}" cy="${y}" r="3.4" fill="${inner}"/>`;
const pointyEars = (fill: string, inner: string) =>
  `<path d="M9 22L10 4l12 9z" fill="${fill}"/><path d="M39 22L38 4 26 13z" fill="${fill}"/>` +
  `<path d="M12 17l.6-8.5 6 4.6z" fill="${inner}"/><path d="M36 17l-.6-8.5-6 4.6z" fill="${inner}"/>`;

const AVATARS: Record<string, string> = {
  '🦊': face({
    fur: ORANGE,
    shade: ORANGE_D,
    ears: pointyEars(ORANGE, '#ffe1c7'),
    front: `<path d="M24 43c-8 0-14-5-15-11 4 2 8 1 10-1 2 3 3 4 5 4s3-1 5-4c2 2 6 3 10 1-1 6-7 11-15 11z" fill="#fff6ec"/>`,
  }),
  '🐼': face({
    fur: '#fff',
    shade: GREY,
    ears: roundEars(INK, '#3b4a8a'),
    front: `<ellipse cx="17.5" cy="25.5" rx="5" ry="6" fill="${INK}" transform="rotate(20 17.5 25.5)"/><ellipse cx="30.5" cy="25.5" rx="5" ry="6" fill="${INK}" transform="rotate(-20 30.5 25.5)"/>`,
    eyes: `<circle cx="18" cy="25" r="2.2" fill="#fff"/><circle cx="30" cy="25" r="2.2" fill="#fff"/><circle cx="18.4" cy="25.4" r="1.2" fill="${INK}"/><circle cx="30.4" cy="25.4" r="1.2" fill="${INK}"/>`,
  }),
  '🦁': face({
    fur: YEL,
    shade: YEL_D,
    // A dark mane in two rings of tufts, so it shows on the orange background too.
    ears:
      `<path d="M43.5 24.0Q51.2 30.7 41.3 33.1Q45.0 42.6 35.1 40.0Q33.9 50.2 26.4 43.4Q20.6 51.8 17.1 42.2Q8.1 47.0 9.4 36.9Q-0.8 37.0 5.1 28.7Q-4.0 24.0 5.1 19.3Q-0.8 11.0 9.4 11.1Q8.1 1.0 17.1 5.8Q20.6 -3.8 26.4 4.6Q33.9 -2.2 35.1 8.0Q45.0 5.4 41.3 14.9Q51.2 17.3 43.5 24.0Z" fill="#7a3a12"/><path d="M40.0 27.9Q45.7 35.3 36.4 34.9Q38.0 44.1 29.9 39.4Q27.0 48.3 22.0 40.4Q15.4 46.9 14.6 37.6Q5.7 40.3 9.4 31.7Q0.2 29.9 7.5 24.0Q0.2 18.2 9.4 16.4Q5.6 7.8 14.6 10.4Q15.3 1.1 22.0 7.6Q26.9 -0.3 29.8 8.6Q37.9 3.8 36.3 13.0Q45.7 12.6 40.0 20.0Q48.5 24.0 40.0 27.9Z" fill="#a9541c"/>` +
      roundEars(YEL, '#a9541c', 13.5, 13.5),
    head: `<circle cx="24" cy="27" r="14" fill="${YEL_D}"/><circle cx="24" cy="26" r="14" fill="${YEL}"/><path d="M20.5 12.3q3.5 6 7 0-3.5-1.3-7 0z" fill="#a9541c"/>`,
    eyes: `<circle cx="18.8" cy="24" r="2.3" fill="${INK}"/><circle cx="29.2" cy="24" r="2.3" fill="${INK}"/><circle cx="19.6" cy="23.2" r=".8" fill="#fff"/><circle cx="30" cy="23.2" r=".8" fill="#fff"/>`,
    nose:
      `<ellipse cx="20.8" cy="31.8" rx="4.4" ry="3.7" fill="#fff3d6"/><ellipse cx="27.2" cy="31.8" rx="4.4" ry="3.7" fill="#fff3d6"/>` +
      `<path d="M21 27.3h6l-3 3.2z" fill="#7a3a12" stroke="#7a3a12" stroke-width="1.2" stroke-linejoin="round"/>` +
      `<path d="M24 30.5v1.8M20.8 32.8q1.8 1.6 3.2-.5 1.4 2.1 3.2.5" fill="none" stroke="#7a3a12" stroke-width="1.4" stroke-linecap="round"/>`,
    cheeks: false,
  }),
  '🐨': face({
    fur: GREY,
    shade: GREY_D,
    ears: `<circle cx="8.5" cy="17" r="8.5" fill="${GREY}"/><circle cx="39.5" cy="17" r="8.5" fill="${GREY}"/><circle cx="8.5" cy="17" r="4.8" fill="#f4dce6"/><circle cx="39.5" cy="17" r="4.8" fill="#f4dce6"/>`,
    nose: `<ellipse cx="24" cy="29" rx="3.6" ry="4.6" fill="${INK}"/>` + `<path d="M21 35q3 2 6 0" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>`,
  }),
  '🐯': face({
    fur: ORANGE,
    shade: ORANGE_D,
    ears: roundEars(ORANGE, '#ffe1c7', 12, 11),
    front:
      `<path d="M24 10v6M20 10.5l1.5 4.5M28 10.5l-1.5 4.5M8 24h5M8.5 29h4.5M40 24h-5M39.5 29h-4.5" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>` +
      `<ellipse cx="24" cy="32" rx="8" ry="6" fill="#fff6ec"/>`,
  }),
  '🐸': face({
    fur: GREEN,
    shade: GREEN_D,
    ears: `<circle cx="15" cy="14" r="7.5" fill="${GREEN}"/><circle cx="33" cy="14" r="7.5" fill="${GREEN}"/><circle cx="15" cy="14" r="5" fill="#fff"/><circle cx="33" cy="14" r="5" fill="#fff"/>`,
    eyes: `<circle cx="15.5" cy="14.5" r="2.6" fill="${INK}"/><circle cx="32.5" cy="14.5" r="2.6" fill="${INK}"/><circle cx="16.4" cy="13.6" r=".9" fill="#fff"/><circle cx="33.4" cy="13.6" r=".9" fill="#fff"/>`,
    nose: `<path d="M15 30q9 7 18 0" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/><circle cx="21.5" cy="25" r=".9" fill="${INK}"/><circle cx="26.5" cy="25" r=".9" fill="${INK}"/>`,
  }),
  '🐙': face({
    fur: PURPLE,
    shade: PURPLE_D,
    // Curling arms with suckers under a round head, so it can only be an octopus.
    ears:
      ['M14 26C4 24 1 33 5 38c3 3 7 0 5-3', 'M18 30C9 31 7 41 13 44c3.5 1.5 6-2 3.5-4', 'M34 26c10-2 13 7 9 12-3 3-7 0-5-3', 'M30 30c9 1 11 11 5 14-3.5 1.5-6-2-3.5-4', 'M21.5 32c-2 5-2 8-.5 13', 'M26.5 32c2 5 2 8 .5 13']
        .map((d) => `<path d="${d}" fill="none" stroke="${PURPLE_D}" stroke-width="6" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#a98bff" stroke-width="3.8" stroke-linecap="round"/>`)
        .join('') + `<g fill="#fff" opacity=".6"><circle cx="5.5" cy="31.5" r="1"/><circle cx="42.5" cy="31.5" r="1"/><circle cx="11" cy="38" r="1"/><circle cx="37" cy="38" r="1"/><circle cx="20.5" cy="40" r=".9"/><circle cx="27.5" cy="40" r=".9"/></g>`,
    head:
      `<path d="M24 3C13.5 3 8.5 10 9 18.5c.4 7 5 14.5 15 14.5s14.6-7.5 15-14.5C39.5 10 34.5 3 24 3z" fill="${PURPLE_D}" transform="translate(0 1.5)"/><path d="M24 3C13.5 3 8.5 10 9 18.5c.4 7 5 14.5 15 14.5s14.6-7.5 15-14.5C39.5 10 34.5 3 24 3z" fill="#a98bff"/>` +
      `<ellipse cx="17" cy="9.5" rx="3.4" ry="2.2" fill="#fff" opacity=".45" transform="rotate(-32 17 9.5)"/><circle cx="31" cy="9" r="1.7" fill="${PURPLE}" opacity=".6"/><circle cx="34.5" cy="13" r="1.2" fill="${PURPLE}" opacity=".6"/>`,
    eyes: `<circle cx="18" cy="20" r="4.2" fill="#fff"/><circle cx="30" cy="20" r="4.2" fill="#fff"/><circle cx="18.7" cy="20.5" r="2.3" fill="${INK}"/><circle cx="29.3" cy="20.5" r="2.3" fill="${INK}"/><circle cx="19.4" cy="19.7" r=".8" fill="#fff"/><circle cx="30" cy="19.7" r=".8" fill="#fff"/>`,
    nose: `<path d="M20.5 27q3.5 3 7 0" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/><ellipse cx="13.5" cy="25" rx="2" ry="1.3" fill="${PINK}" opacity=".5"/><ellipse cx="34.5" cy="25" rx="2" ry="1.3" fill="${PINK}" opacity=".5"/>`,
    cheeks: false,
  }),
  '🦄': face({
    fur: '#fff',
    shade: GREY,
    ears: `<path d="M24 1l4 13h-8z" fill="${YEL}"/><path d="M21.5 7l5-1M20.7 10.5l6.6-1.2" stroke="${YEL_D}" stroke-width="1.4"/>` + pointyEars('#fff', '#ffd1e0'),
    front: `<path d="M38 14c4 4 5 10 3 16-2-4-5-6-7-6 2-4 3-7 4-10z" fill="${PURPLE}"/><path d="M34 12c3 2 4 6 4 10-2-2-4-3-6-3 1-2 2-5 2-7z" fill="${PINK}"/>`,
    nose: `<ellipse cx="24" cy="32" rx="7" ry="5" fill="#ffd1e0"/><circle cx="21.5" cy="32" r="1" fill="${PINK_D}"/><circle cx="26.5" cy="32" r="1" fill="${PINK_D}"/>`,
  }),
  '🐧': face({
    fur: INK,
    shade: '#0f1a4a',
    ears: `<path d="M20 9c1-4 4-6 7-5-2 1-3 3-3 5z" fill="${INK}"/>`,
    front: `<path d="M24 16c3-4 11-4 12 3 2 9-4 18-12 18s-14-9-12-18c1-7 9-7 12-3z" fill="#fff"/>`,
    nose: `<path d="M20.5 28h7l-3.5 4.6z" fill="${ORANGE}" stroke="${ORANGE}" stroke-width="1.6" stroke-linejoin="round"/>`,
  }),
  '🐵': face({
    fur: '#a0673a',
    shade: '#7d4b25',
    ears: roundEars('#a0673a', '#f2c9a2', 24, 7),
    front: `<path d="M24 15c-4-2-11-1-11 8 0 4 2 5 2 7 0 5 4 9 9 9s9-4 9-9c0-2 2-3 2-7 0-9-7-10-11-8z" fill="#f2c9a2"/>`,
  }),
  '🐶': face({
    fur: '#e8b27a',
    shade: '#c98d52',
    ears: `<path d="M7 12c3-5 9-5 10-1l-3 17c-5 0-9-9-7-16z" fill="#9a5f2e"/><path d="M41 12c-3-5-9-5-10-1l3 17c5 0 9-9 7-16z" fill="#9a5f2e"/>`,
    front: `<ellipse cx="24" cy="32" rx="8" ry="6" fill="#fff3e3"/><circle cx="31" cy="20" r="4" fill="#9a5f2e" opacity=".55"/>`,
    nose: `<ellipse cx="24" cy="29.5" rx="3" ry="2.2" fill="${INK}"/>` + `<path d="M21 33q3 2.4 6 0" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/><path d="M24 33.6v2.4" stroke="${PINK}" stroke-width="2.4" stroke-linecap="round"/>`,
  }),
  '🐱': face({
    fur: '#ffb259',
    shade: '#e88d2a',
    ears: pointyEars('#ffb259', '#ffd9e5'),
    front: `<path d="M24 9v5M20.5 9.5l1 4M27.5 9.5l-1 4" stroke="#e07a12" stroke-width="1.8" stroke-linecap="round"/><path d="M9 28h7M9.5 32l6-2M39 28h-7M38.5 32l-6-2" stroke="${INK}" stroke-width="1.3" stroke-linecap="round" opacity=".6"/>`,
    nose: `<path d="M22 28h4l-2 2.4z" fill="${PINK_D}" stroke="${PINK_D}" stroke-width="1.2" stroke-linejoin="round"/><path d="M24 30.4q-1.5 2.6-4 1.6M24 30.4q1.5 2.6 4 1.6" fill="none" stroke="${INK}" stroke-width="1.5" stroke-linecap="round"/>`,
  }),
  '🐰': face({
    fur: '#fff',
    shade: GREY,
    ears: `<ellipse cx="17" cy="9" rx="4.6" ry="11" fill="#fff"/><ellipse cx="31" cy="9" rx="4.6" ry="11" fill="#fff"/><ellipse cx="17" cy="9" rx="2.2" ry="7.5" fill="#ffd1e0"/><ellipse cx="31" cy="9" rx="2.2" ry="7.5" fill="#ffd1e0"/>`,
    nose: `<path d="M22.2 28h3.6L24 30.2z" fill="${PINK}" stroke="${PINK}" stroke-width="1.2" stroke-linejoin="round"/><path d="M24 30.2q-1.5 2.6-4 1.6M24 30.2q1.5 2.6 4 1.6" fill="none" stroke="${INK}" stroke-width="1.5" stroke-linecap="round"/><rect x="22.6" y="32" width="2.8" height="3" rx=".8" fill="#fff" stroke="${GREY_D}" stroke-width=".8"/>`,
  }),
  '🐻': face({
    fur: '#a0673a',
    shade: '#7d4b25',
    ears: roundEars('#a0673a', '#d79b6a'),
    front: `<ellipse cx="24" cy="31" rx="8" ry="6.4" fill="#e8bf94"/>`,
  }),
  '🦉': face({
    fur: '#9a6a44',
    shade: '#774d2c',
    ears: `<path d="M8 14l4-9 7 7zM40 14l-4-9-7 7z" fill="#9a6a44"/>`,
    front: `<circle cx="17.5" cy="24.5" r="7" fill="#fff6e5"/><circle cx="30.5" cy="24.5" r="7" fill="#fff6e5"/><path d="M14 37q10-6 20 0" fill="none" stroke="#c99a6e" stroke-width="2" stroke-linecap="round"/>`,
    eyes: `<circle cx="17.5" cy="24.5" r="3.6" fill="${INK}"/><circle cx="30.5" cy="24.5" r="3.6" fill="${INK}"/><circle cx="18.7" cy="23.3" r="1.2" fill="#fff"/><circle cx="31.7" cy="23.3" r="1.2" fill="#fff"/>`,
    nose: `<path d="M21.8 29h4.4L24 33z" fill="${YEL}" stroke="${YEL_D}" stroke-width="1" stroke-linejoin="round"/>`,
    cheeks: false,
  }),
  '🐬': face({
    fur: SKY,
    shade: SKY_D,
    head:
      `<path d="M7 30c0-12 8-21 19-21 9 0 15 6 15 13 0 4-2 6-5 7l6 3c-2 3-6 4-9 3-4 4-9 6-14 6-7 0-12-4-12-11z" fill="${SKY_D}" transform="translate(0 1.5)"/>` +
      `<path d="M7 30c0-12 8-21 19-21 9 0 15 6 15 13 0 4-2 6-5 7l6 3c-2 3-6 4-9 3-4 4-9 6-14 6-7 0-12-4-12-11z" fill="${SKY}"/>` +
      `<path d="M22 9c2-5 7-6 9-5-1 2-2 4-2 6z" fill="${SKY_D}"/><path d="M11 33c3 4 8 5 13 4" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="3" stroke-linecap="round"/>`,
    eyes: `<circle cx="27" cy="20" r="2.6" fill="${INK}"/><circle cx="27.9" cy="19.1" r=".9" fill="#fff"/>`,
    nose: `<path d="M30 27q4 2 8 0" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>`,
    cheeks: false,
  }),
  '🦖': face({
    fur: GREEN,
    shade: GREEN_D,
    head:
      `<path d="M8 32c0-14 6-24 18-24 9 0 15 6 15 14v8c0 7-6 12-15 12H14c-4 0-6-4-6-10z" fill="${GREEN_D}" transform="translate(0 1.5)"/>` +
      `<path d="M8 32c0-14 6-24 18-24 9 0 15 6 15 14v8c0 7-6 12-15 12H14c-4 0-6-4-6-10z" fill="${GREEN}"/>` +
      `<path d="M10 16l3-6 3 5 3-7 3 6 3-7 3 6" fill="${YEL}" stroke="${YEL}" stroke-width="1.5" stroke-linejoin="round"/>`,
    eyes: `<circle cx="22" cy="21" r="2.8" fill="${INK}"/><circle cx="33" cy="21" r="2.8" fill="${INK}"/><circle cx="23" cy="20" r="1" fill="#fff"/><circle cx="34" cy="20" r="1" fill="#fff"/>`,
    nose: `<path d="M16 32q12 6 22 0" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/><path d="M20 33.6l1.5 2.4 1.5-2M30 33.8l1.5 2.2 1.4-2.4" fill="#fff" stroke="#fff" stroke-width="1"/><circle cx="35" cy="27" r=".9" fill="${INK}"/><circle cx="38" cy="27" r=".9" fill="${INK}"/>`,
    cheeks: false,
  }),
  '🦜': face({
    fur: RED,
    shade: RED_D,
    ears: `<path d="M18 11c-2-6 2-9 6-9-1 3 0 6 2 8z" fill="${YEL}"/><path d="M26 10c1-5 6-7 9-5-2 2-3 4-3 7z" fill="${BLUE}"/>`,
    front: `<circle cx="17" cy="24" r="5.4" fill="#fff"/><circle cx="31" cy="24" r="5.4" fill="#fff"/>`,
    eyes: `<circle cx="17.5" cy="24.5" r="2.4" fill="${INK}"/><circle cx="30.5" cy="24.5" r="2.4" fill="${INK}"/><circle cx="18.3" cy="23.7" r=".8" fill="#fff"/><circle cx="31.3" cy="23.7" r=".8" fill="#fff"/>`,
    nose: `<path d="M19 29c0-3 3-4 5-4s5 1 5 4c0 5-3 9-5 10 0-3-2-5-5-6z" fill="${YEL}"/><path d="M19.5 30.5q4.5 2 9 0" fill="none" stroke="${YEL_D}" stroke-width="1.4"/>`,
    cheeks: false,
  }),
  '🐝': face({
    fur: YEL,
    shade: YEL_D,
    ears: `<ellipse cx="11" cy="12" rx="7" ry="5" fill="#dff3ff" opacity=".95" transform="rotate(-30 11 12)"/><ellipse cx="37" cy="12" rx="7" ry="5" fill="#dff3ff" opacity=".95" transform="rotate(30 37 12)"/><path d="M19 10q-2-5-5-6M29 10q2-5 5-6" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/><circle cx="14" cy="4" r="1.8" fill="${INK}"/><circle cx="34" cy="4" r="1.8" fill="${INK}"/>`,
    front: `<path d="M8.5 34h31M11 39h26" stroke="${INK}" stroke-width="3.6" stroke-linecap="round" opacity=".9"/>`,
    nose: SMILE,
  }),
  // The whole turtle from the side: only the shell makes it one.
  '🐢': S(
    `<path d="M8 36l-5 3.5 7 .5zM12 37h7v5.5a2 2 0 01-2 2h-3a2 2 0 01-2-2zM25 37h7v5.5a2 2 0 01-2 2h-3a2 2 0 01-2-2z" fill="#6bb548" stroke="#6bb548" stroke-width="1.5" stroke-linejoin="round"/>` +
      `<path d="M30 34c4 1 5-2 5-8 0-6 3.5-9.5 7.5-9.5 3.5 0 5 3 5 6 0 4-2.5 6-5 7-1.5 6-5 8.5-10 8.5z" fill="#8fd16a"/><path d="M47.3 24.5c-.6 2.8-2.7 4.3-4.8 5" fill="none" stroke="#5fae3c" stroke-width="1.4" stroke-linecap="round"/>` +
      `<path d="M4 35C4 21 11 12 20.5 12S36.5 21 36.5 35z" fill="#c9772e"/><path d="M4 33.5C4 20 11 10.5 20.5 10.5S36.5 20 36.5 33.5z" fill="#e79a45"/>` +
      `<path d="M15.5 17.5h10l4 7-4 7h-10l-4-7z" fill="#f6bd6b" stroke="#c9772e" stroke-width="1.7" stroke-linejoin="round"/><path d="M15.5 17.5l-3.3-4M25.5 17.5l3.3-4M11.5 24.5H5.4M29.5 24.5h6M15.5 31.5v2M25.5 31.5v2" stroke="#c9772e" stroke-width="1.7" stroke-linecap="round"/>` +
      `<path d="M2.5 35.5c0-1.8 1.3-3 3-3h30c1.7 0 3 1.2 3 3s-1.3 3-3 3h-30c-1.7 0-3-1.2-3-3z" fill="#fbe3b4"/><path d="M3 37c.4 1 1.4 1.5 2.5 1.5h30c1.1 0 2.1-.5 2.5-1.5z" fill="#e8c583"/>` +
      `<circle cx="42" cy="21.5" r="2.2" fill="${INK}"/><circle cx="42.7" cy="20.8" r=".8" fill="#fff"/><path d="M43 26.5q2 .4 3.2-1.2" fill="none" stroke="${INK}" stroke-width="1.4" stroke-linecap="round"/><ellipse cx="39.5" cy="25.5" rx="1.7" ry="1.1" fill="${PINK}" opacity=".45"/>`,
  ),
  '🐣': face({
    fur: YEL,
    shade: YEL_D,
    head:
      `<circle cx="24" cy="24" r="14" fill="${YEL_D}" transform="translate(0 1.5)"/><circle cx="24" cy="24" r="14" fill="${YEL}"/>` +
      `<path d="M7 30l4-3 4 3 4-3 4 3 4-3 4 3 4-3 4 3 3-2v6c0 7-8 12-17 12S7 41 7 34z" fill="#fff" stroke="${GREY}" stroke-width="1.2"/><path d="M7 30l4-3 4 3 4-3 4 3 4-3 4 3 4-3 4 3 3-2" fill="none" stroke="${GREY_D}" stroke-width="1.2" stroke-linejoin="round"/>` +
      `<path d="M22 9c0-3 2-4 3-4 0 2 1 3 2 4" fill="none" stroke="${YEL_D}" stroke-width="1.6" stroke-linecap="round"/>`,
    eyes: `<circle cx="19" cy="21" r="2.3" fill="${INK}"/><circle cx="29" cy="21" r="2.3" fill="${INK}"/><circle cx="19.8" cy="20.2" r=".8" fill="#fff"/><circle cx="29.8" cy="20.2" r=".8" fill="#fff"/>`,
    nose: `<path d="M21.5 25h5L24 28z" fill="${ORANGE}" stroke="${ORANGE}" stroke-width="1.2" stroke-linejoin="round"/>`,
    cheeks: false,
  }),
  '🦅': face({
    fur: '#8a5a36',
    shade: '#6b4224',
    head:
      `<path d="M8 40c0-14 4-22 10-26 0-4 3-8 6-8s6 4 6 8c6 4 10 12 10 26z" fill="#6b4224" transform="translate(0 1.5)"/><path d="M8 40c0-14 4-22 10-26 0-4 3-8 6-8s6 4 6 8c6 4 10 12 10 26z" fill="#8a5a36"/>` +
      `<path d="M13 26c0-10 5-17 11-17s11 7 11 17c-4-3-7-4-11-4s-7 1-11 4z" fill="#fff"/>`,
    eyes: `<circle cx="19" cy="19" r="2.3" fill="${INK}"/><circle cx="29" cy="19" r="2.3" fill="${INK}"/><circle cx="19.8" cy="18.2" r=".8" fill="#fff"/><circle cx="29.8" cy="18.2" r=".8" fill="#fff"/><path d="M15.5 15.5l6 1.5M32.5 15.5l-6 1.5" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>`,
    nose: `<path d="M20 22h8c0 4-2 7-5 8 0-2-1-3-3-4z" fill="${YEL}" stroke="${YEL_D}" stroke-width="1" stroke-linejoin="round"/>`,
    cheeks: false,
  }),
};

// ---------------------------------------------------------------- everything else

const ICON_ART: Record<string, string> = {
  // time
  '⏱': S(`<rect x="20" y="3" width="8" height="5" rx="2" fill="${PINK}"/><rect x="22.5" y="7" width="3" height="4" fill="${PINK_D}"/><path d="M36 11l3 3" stroke="${PINK}" stroke-width="4" stroke-linecap="round"/>` + clockFace(PINK, PINK_D) + shine(15, 18, 3.2, 1.8)),
  '⏰': S(`<circle cx="10" cy="10" r="5.6" fill="${YEL}"/><circle cx="38" cy="10" r="5.6" fill="${YEL}"/><path d="M12 42l4-5M36 42l-4-5" stroke="${RED_D}" stroke-width="3.4" stroke-linecap="round"/>` + clockFace(RED, RED_D) + shine(15, 18, 3.2, 1.8)),
  '⏳': S(
    `<path d="M14 8h20c0 10-7 12-7 16s7 6 7 16H14c0-10 7-12 7-16s-7-6-7-16z" fill="#e8f4ff" stroke="${GREY_D}" stroke-width="1.5"/>` +
      `<path d="M17 12h14c-1 4-5 6-7 8-2-2-6-4-7-8zM16.5 39c1-5 5-8 7.5-9 2.5 1 6.5 4 7.5 9z" fill="${YEL}"/>` +
      `<rect x="10" y="4" width="28" height="5" rx="2.5" fill="${PURPLE}"/><rect x="10" y="39" width="28" height="5" rx="2.5" fill="${PURPLE_D}"/>`,
  ),
  '📅': S(
    `<rect x="7" y="10" width="34" height="32" rx="6" fill="${GREY}"/><rect x="7" y="8.5" width="34" height="32" rx="6" fill="#fff"/>` +
      `<path d="M7 14.5a6 6 0 016-6h22a6 6 0 016 6v4H7z" fill="${RED}"/><rect x="14" y="4" width="4" height="9" rx="2" fill="${INK}"/><rect x="30" y="4" width="4" height="9" rx="2" fill="${INK}"/>` +
      `<text x="24" y="36" text-anchor="middle" font-family="Fredoka, Arial Rounded MT Bold, sans-serif" font-weight="700" font-size="15" fill="${INK}">7</text>`,
  ),

  // world
  '🌍': globe(0),
  '🌎': globe(1),
  '🌏': globe(2),
  '🌐': S(
    `<circle cx="24" cy="25.5" r="18" fill="${BLUE_D}"/><circle cx="24" cy="24" r="18" fill="${BLUE}"/>` +
      `<g fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="2.2"><ellipse cx="24" cy="24" rx="8" ry="18"/><path d="M24 6v36M6.5 24h35M9 15h30M9 33h30"/></g>` +
      shine(15, 14, 4, 2.2),
  ),
  '🗺': S(
    `<path d="M5 12l12-4 14 4 12-4v29l-12 4-14-4-12 4z" fill="#e7d3a8"/><path d="M17 8v29l14 4V12z" fill="#f6e7c4"/>` +
      `<path d="M8 20c3-2 6 0 7 3s-2 6-4 7-4-1-3-4zM33 15c3 0 6 2 6 5s-3 4-5 3-3-6-1-8zM22 25c3-1 5 1 5 3s-2 4-4 3-3-5-1-6z" fill="${GREEN}" opacity=".9"/>` +
      `<path d="M10 35c6-4 10-12 16-12s8-6 12-10" fill="none" stroke="${RED}" stroke-width="2" stroke-dasharray="3 3" stroke-linecap="round"/>` +
      `<path d="M36 8l4 4M40 8l-4 4" stroke="${RED_D}" stroke-width="2.4" stroke-linecap="round"/>`,
  ),
  '🧭': S(
    `<circle cx="24" cy="25.5" r="18" fill="${YEL_D}"/><circle cx="24" cy="24" r="18" fill="${YEL}"/><circle cx="24" cy="24" r="13.5" fill="#fff"/>` +
      `<path d="M24 11l4.5 13h-9z" fill="${RED}"/><path d="M24 37l-4.5-13h9z" fill="${GREY_D}"/><circle cx="24" cy="24" r="2.4" fill="${INK}"/>` +
      `<text x="24" y="9.6" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="700" font-size="6" fill="${INK}">N</text>`,
  ),
  '📍': S(
    `<path d="M24 45s-13-14-13-25a13 13 0 0126 0c0 11-13 25-13 25z" fill="${RED_D}" transform="translate(0 1)"/>` +
      `<path d="M24 44s-13-14-13-24a13 13 0 0126 0c0 10-13 24-13 24z" fill="${RED}"/><circle cx="24" cy="20" r="5.4" fill="#fff"/>` +
      shine(17, 12, 3.6, 2, -40),
  ),
  '🏰': S(
    `<path d="M6 20h8v-6h4v6h12v-6h4v6h8v24H6z" fill="${PURPLE_D}" transform="translate(0 1.5)"/>` +
      `<path d="M6 22v-8h3v3h2v-3h3v3h2v-3h3v8h10v-8h3v3h2v-3h3v3h2v-3h3v8l-1 21H7z" fill="#b9a6ff"/>` +
      `<path d="M19 22h10v21H19z" fill="#cfc1ff"/><path d="M21 43v-8a3 3 0 016 0v8z" fill="${INK}"/>` +
      `<path d="M11 26h3v5h-3zM34 26h3v5h-3z" fill="${INK}" opacity=".75"/>` +
      `<path d="M24 22V6" stroke="${GREY_D}" stroke-width="1.8"/><path d="M24 6l9 3-9 3z" fill="${PINK}"/>`,
  ),
  '🏛': S(
    `<path d="M24 4l19 10H5z" fill="${GREY_D}" transform="translate(0 1.5)"/><path d="M24 4l19 10H5z" fill="#cfdaf6"/><circle cx="24" cy="10" r="2" fill="${GREY_D}"/>` +
      `<rect x="7" y="14" width="34" height="4" rx="1" fill="${GREY}"/>` +
      `<path d="M10 19h4v17h-4zM19 19h4v17h-4zM28 19h4v17h-4zM35 19h4v17h-4z" fill="#dfe7fb" stroke="${GREY_D}" stroke-width="1.4"/>` +
      `<rect x="5" y="37" width="38" height="6" rx="2" fill="${GREY_D}"/><rect x="5" y="36" width="38" height="5" rx="2" fill="${GREY}"/>`,
  ),
  '🗽': S(
    `<path d="M15 44l2-20c0-6 3-9 7-9s7 3 7 9l2 20z" fill="#3fb89a"/><circle cx="24" cy="14" r="5.4" fill="#58cfae"/>` +
      `<path d="M18.5 11l-3-4M21 9.4l-1-4.4M24 9v-4.6M27 9.4l1-4.4M29.5 11l3-4" stroke="#58cfae" stroke-width="2" stroke-linecap="round"/>` +
      `<path d="M30 22l5-12" stroke="#3fb89a" stroke-width="4" stroke-linecap="round"/><path d="M33 8c0-3 2-5 3-6 1 2 3 3 2 6z" fill="${ORANGE}"/>` +
      `<rect x="12" y="41" width="24" height="5" rx="1.6" fill="${GREY_D}"/>`,
  ),

  // flags
  '🚩': flagOnPole(RED),
  '🏁': S(
    `<rect x="10" y="6" width="4" height="38" rx="2" fill="${GREY_D}"/><circle cx="12" cy="6.5" r="3" fill="${YEL}"/>` +
      `<clipPath id="chk"><path d="M14 9c8-4 13 4 24 0v17c-11 4-16-4-24 0z"/></clipPath><path d="M14 9c8-4 13 4 24 0v17c-11 4-16-4-24 0z" fill="#fff"/>` +
      `<g clip-path="url(#chk)" fill="${INK}"><path d="M14 4h6v6h-6zM26 4h6v6h-6zM20 10h6v6h-6zM32 10h6v6h-6zM14 16h6v6h-6zM26 16h6v6h-6zM20 22h6v6h-6zM32 22h6v6h-6z"/></g>`,
  ),
  '🎌': S(
    `<path d="M12 44L20 4M36 44L28 4" stroke="${GREY_D}" stroke-width="3" stroke-linecap="round"/>` +
      `<path d="M19 6L3 9l3 13 15-3z" fill="#fff" stroke="${GREY_D}" stroke-width="1.4" stroke-linejoin="round"/><circle cx="11.8" cy="13.6" r="3.6" fill="${RED}"/>` +
      `<path d="M29 6l16 3-3 13-15-3z" fill="#fff" stroke="${GREY_D}" stroke-width="1.4" stroke-linejoin="round"/><circle cx="36.2" cy="13.6" r="3.6" fill="${RED}"/>`,
  ),

  // rewards
  '⭐': star(),
  '★': star(),
  '🌟': star(),
  '✨': S(
    `<path d="M20 6l3.4 9.6L33 19l-9.6 3.4L20 32l-3.4-9.6L7 19l9.6-3.4z" fill="${YEL}" stroke="${YEL}" stroke-width="2" stroke-linejoin="round"/>` +
      `<path d="M36 26l2 5.6 5.6 2-5.6 2L36 41l-2-5.4-5.6-2 5.6-2z" fill="${YEL_D}" stroke="${YEL_D}" stroke-width="1.6" stroke-linejoin="round"/>` +
      `<path d="M37 4l1.4 3.6L42 9l-3.6 1.4L37 14l-1.4-3.6L32 9l3.6-1.4z" fill="${PINK}" stroke="${PINK}" stroke-width="1.2" stroke-linejoin="round"/>`,
  ),
  '🏆': S(
    `<path d="M14 9H7c0 9 4 13 10 13M34 9h7c0 9-4 13-10 13" fill="none" stroke="${YEL_D}" stroke-width="3.4" stroke-linecap="round"/>` +
      `<path d="M13 5h22v10c0 8-5 13-11 13S13 23 13 15z" fill="${YEL_D}" transform="translate(0 1.5)"/><path d="M13 5h22v10c0 8-5 13-11 13S13 23 13 15z" fill="${YEL}"/>` +
      `<rect x="21" y="27" width="6" height="8" fill="${YEL_D}"/><rect x="14" y="34" width="20" height="9" rx="3" fill="${PURPLE}"/><rect x="18" y="37" width="12" height="3" rx="1.5" fill="${YEL}"/>` +
      shine(18, 11, 2.4, 4.2, -10),
  ),
  '🥇': medal(YEL, YEL_D, 1),
  '🥈': medal('#d5ddf0', GREY_D, 2),
  '🥉': medal('#f0a464', '#c97434', 3),
  '🎉': S(
    `<path d="M6 43l9-25 15 15z" fill="${YEL_D}" transform="translate(0 1)"/><path d="M6 42l9-25 15 15z" fill="${YEL}"/>` +
      `<path d="M11 30l7 7M13.5 23.5l11 11" stroke="${PINK}" stroke-width="2.6"/>` +
      `<path d="M24 8c2 4 0 7-3 8M34 14c4-1 6 2 6 5M30 4l2 4" fill="none" stroke="${PURPLE}" stroke-width="2.6" stroke-linecap="round"/>` +
      `<circle cx="39" cy="8" r="2.4" fill="${TEAL}"/><circle cx="41" cy="27" r="2.2" fill="${PINK}"/><circle cx="20" cy="4" r="2" fill="${BLUE}"/><rect x="27" y="20" width="4" height="4" rx="1" fill="${RED}" transform="rotate(25 29 22)"/>`,
  ),
  '💯': S(
    `<text x="24" y="31" text-anchor="middle" font-family="Fredoka, Arial Rounded MT Bold, sans-serif" font-weight="700" font-size="22" fill="${RED}" transform="rotate(-8 24 24)" letter-spacing="-1">100</text>` +
      `<path d="M8 37q16 5 32-2M10 41q14 3 26-1" fill="none" stroke="${RED}" stroke-width="2.6" stroke-linecap="round"/>`,
  ),
  '🔥': S(
    `<path d="M24 44c-9 0-15-6-15-14 0-7 5-11 7-17 3 3 4 6 4 8 2-5 5-11 4-17 8 5 15 14 15 25 0 9-6 15-15 15z" fill="${ORANGE_D}" transform="translate(0 1)"/>` +
      `<path d="M24 43c-9 0-15-6-15-14 0-7 5-11 7-17 3 3 4 6 4 8 2-5 5-11 4-17 8 5 15 14 15 25 0 9-6 15-15 15z" fill="${ORANGE}"/>` +
      `<path d="M24 43c-5 0-8-3-8-8 0-4 3-6 4-9 2 2 3 3 3 5 2-3 3-5 3-8 4 3 6 8 6 12 0 5-3 8-8 8z" fill="${YEL}"/>`,
  ),
  '☄': S(
    `<path d="M40 6L16 22M42 14L22 27M32 4L14 17" stroke="${YEL}" stroke-width="3.4" stroke-linecap="round" opacity=".85"/>` +
      `<circle cx="16" cy="31" r="11" fill="${ORANGE_D}"/><circle cx="15.5" cy="30" r="11" fill="${ORANGE}"/><circle cx="12" cy="28" r="2.6" fill="${ORANGE_D}"/><circle cx="19" cy="34" r="2" fill="${ORANGE_D}"/>` +
      shine(11, 24, 3, 1.6),
  ),
  '⚡': S(
    `<path d="M27 3L9 27h12l-4 18 22-26H26z" fill="${YEL_D}" stroke="${YEL_D}" stroke-width="2.4" stroke-linejoin="round" transform="translate(0 1.5)"/>` +
      `<path d="M27 3L9 27h12l-4 18 22-26H26z" fill="${YEL}" stroke="${YEL}" stroke-width="2.4" stroke-linejoin="round"/>`,
  ),
  '🌩': S(
    `<path d="M12 30a8 8 0 01-1-16 11 11 0 0121-3 9 9 0 015 19z" fill="#7d8fc4"/><path d="M12 28a8 8 0 01-1-16 11 11 0 0121-3 9 9 0 015 19z" fill="#a9b8e6"/>` +
      `<path d="M25 24l-8 11h6l-3 10 11-13h-6l3-8z" fill="${YEL}" stroke="${YEL}" stroke-width="1.6" stroke-linejoin="round"/>`,
  ),
  '🚀': S(
    `<path d="M28 6c8-3 14-2 14-2s1 6-2 14L28 30l-10-10z" fill="#fff"/><path d="M42 4s1 6-2 14l-4 4-10-10 4-4c8-3 12-4 12-4z" fill="${GREY}" opacity=".6"/>` +
      `<circle cx="32" cy="16" r="4" fill="${SKY}" stroke="${BLUE_D}" stroke-width="2"/>` +
      `<path d="M18 20l-8 1-5 7 9-1zM28 30l-1 8-7 5 1-9z" fill="${RED}"/>` +
      `<path d="M14 28c-4 2-7 8-7 13 5 0 11-3 13-7z" fill="${ORANGE}"/><path d="M14 31c-2 1-4 4-4 7 3 0 6-2 7-4z" fill="${YEL}"/>`,
  ),
  '🔭': S(
    `<path d="M8 22l26-12 4 9-26 12z" fill="${BLUE}"/><path d="M33 8.5l6-3 5 11-6 3z" fill="${BLUE_D}"/><path d="M6 23l5-2 3 7-5 2z" fill="${INK}"/>` +
      `<path d="M21 26l-8 18M23 26l8 18M22 26v18" stroke="${GREY_D}" stroke-width="2.6" stroke-linecap="round"/>` +
      shine(20, 17, 5, 1.4, -24),
  ),
  '✈': S(
    `<path d="M42 8c-2-2-6-1-8 1l-7 7-17-5-4 4 13 9-7 7-6-1-3 3 7 4 4 7 3-3-1-6 7-7 9 13 4-4-5-17 7-7c2-2 3-6 1-8z" fill="${BLUE}" stroke="${BLUE}" stroke-width="1.6" stroke-linejoin="round"/>` +
      `<path d="M38 11l-10 10" stroke="#fff" stroke-opacity=".5" stroke-width="2.4" stroke-linecap="round"/>`,
  ),
  '📮': S(
    `<rect x="11" y="6" width="26" height="30" rx="13" fill="${RED_D}" transform="translate(0 1.5)"/><path d="M11 19a13 13 0 0126 0v17H11z" fill="${RED}"/>` +
      `<rect x="16" y="19" width="16" height="4" rx="2" fill="${INK}"/><rect x="14" y="27" width="20" height="5" rx="1" fill="${YEL}"/>` +
      `<rect x="20" y="36" width="8" height="8" fill="${INK}"/><rect x="14" y="42" width="20" height="3" rx="1.5" fill="${GREY_D}"/>` +
      shine(17, 12, 3, 1.6),
  ),
  '🛂': S(
    `<rect x="9" y="6" width="30" height="38" rx="4" fill="#0f6b63"/><rect x="9" y="4.5" width="30" height="38" rx="4" fill="${TEAL_D}"/>` +
      `<circle cx="24" cy="20" r="8" fill="none" stroke="${YEL}" stroke-width="2"/><path d="M16 20h16M24 12c-3 3-3 13 0 16M24 12c3 3 3 13 0 16" fill="none" stroke="${YEL}" stroke-width="1.6"/>` +
      `<rect x="16" y="33" width="16" height="2.6" rx="1.3" fill="${YEL}"/><rect x="9" y="4.5" width="4" height="38" rx="2" fill="#0f6b63" opacity=".5"/>`,
  ),

  // play
  '🎲': S(
    `<rect x="8" y="9" width="32" height="32" rx="8" fill="${GREY_D}"/><rect x="8" y="7" width="32" height="32" rx="8" fill="#fff" stroke="${GREY}" stroke-width="1.5"/>` +
      `<circle cx="16.5" cy="15.5" r="3" fill="${PINK}"/><circle cx="24" cy="23" r="3" fill="${PINK}"/><circle cx="31.5" cy="30.5" r="3" fill="${PINK}"/>` +
      `<circle cx="31.5" cy="15.5" r="3" fill="${PINK}"/><circle cx="16.5" cy="30.5" r="3" fill="${PINK}"/>`,
  ),
  '🎯': S(
    `<circle cx="22" cy="27.5" r="17" fill="${RED_D}"/><circle cx="22" cy="26" r="17" fill="${RED}"/><circle cx="22" cy="26" r="12" fill="#fff"/><circle cx="22" cy="26" r="7.5" fill="${RED}"/><circle cx="22" cy="26" r="3" fill="#fff"/>` +
      `<path d="M22 26L40 8" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/><path d="M38 4l1 6 6 1-4 4-6-1-1-6z" fill="${YEL}"/>`,
  ),
  '🎮': S(
    `<path d="M14 14h20c6 0 9 6 10 14 1 7-3 10-6 8l-6-6H16l-6 6c-3 2-7-1-6-8 1-8 4-14 10-14z" fill="${PURPLE_D}" transform="translate(0 1.5)"/>` +
      `<path d="M14 14h20c6 0 9 6 10 14 1 7-3 10-6 8l-6-6H16l-6 6c-3 2-7-1-6-8 1-8 4-14 10-14z" fill="${PURPLE}"/>` +
      `<path d="M14 19v8M10 23h8" stroke="#fff" stroke-width="3" stroke-linecap="round"/><circle cx="33" cy="20" r="2.4" fill="${YEL}"/><circle cx="37" cy="25" r="2.4" fill="${PINK}"/>`,
  ),
  '💡': S(
    `<circle cx="24" cy="19" r="13" fill="${YEL_D}" transform="translate(0 1.5)"/><circle cx="24" cy="19" r="13" fill="${YEL}"/>` +
      `<path d="M18 29h12v5H18z" fill="${YEL}"/><path d="M20 22l4 4 4-4M24 26v6" fill="none" stroke="${YEL_D}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<rect x="17" y="33" width="14" height="4" rx="2" fill="${GREY_D}"/><rect x="18" y="38" width="12" height="4" rx="2" fill="${GREY_D}"/><path d="M21 44h6" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>` +
      shine(18, 13, 3.6, 2),
  ),
  '✂': S(
    `<path d="M14 6l14 22M34 6L20 28" stroke="${GREY_D}" stroke-width="4.4" stroke-linecap="round"/><path d="M14 6l14 22M34 6L20 28" stroke="#e8eefc" stroke-width="2.4" stroke-linecap="round"/>` +
      `<circle cx="15" cy="36" r="6.5" fill="none" stroke="${PINK}" stroke-width="4"/><circle cx="33" cy="36" r="6.5" fill="none" stroke="${PINK}" stroke-width="4"/><circle cx="24" cy="21" r="2" fill="${INK}"/>`,
  ),
  '🎤': S(
    `<rect x="16" y="4" width="16" height="24" rx="8" fill="${GREY_D}"/><rect x="16" y="3" width="16" height="23" rx="8" fill="${GREY}"/>` +
      `<path d="M18 12h12M18 17h12" stroke="#fff" stroke-width="1.6" opacity=".8"/>` +
      `<path d="M10 22a14 14 0 0028 0" fill="none" stroke="${PURPLE}" stroke-width="3.4" stroke-linecap="round"/><path d="M24 36v6M17 43h14" stroke="${PURPLE}" stroke-width="3.4" stroke-linecap="round"/>`,
  ),
  '🎓': S(
    `<path d="M12 22v10c0 3 5 6 12 6s12-3 12-6V22z" fill="${INK}"/><path d="M24 8L2 18l22 10 22-10z" fill="#2c3e8f"/><path d="M24 8L2 18l22 10 22-10z" fill="${INK}" transform="translate(0 -1.5)"/>` +
      `<path d="M38 20v12" stroke="${YEL}" stroke-width="2"/><circle cx="38" cy="33" r="2.4" fill="${YEL}"/>`,
  ),
  '🔍': S(
    `<path d="M30 30l11 11" stroke="${PURPLE_D}" stroke-width="7.5" stroke-linecap="round"/>` +
      `<circle cx="20" cy="20" r="14" fill="${BLUE_D}"/><circle cx="20" cy="20" r="10" fill="#dff1ff"/>` +
      shine(16, 15, 4, 2.2, -40),
  ),
  '❔': S(
    `<circle cx="24" cy="25.5" r="18" fill="${GREY_D}"/><circle cx="24" cy="24" r="18" fill="${GREY}"/>` +
      `<path d="M18.5 18.5a5.6 5.6 0 1111 1.6c-1 2.4-5.5 3.2-5.5 7" fill="none" stroke="#fff" stroke-width="4.4" stroke-linecap="round"/><circle cx="24" cy="33.5" r="2.8" fill="#fff"/>`,
  ),

  // people and accounts
  '👥': S(person(17, BLUE, BLUE_D) + person(31, PURPLE, PURPLE_D)),
  '👨‍👩‍👧': S(person(12, BLUE, BLUE_D, 0.95) + person(36, PINK, PINK_D, 0.95) + person(24, YEL, YEL_D, 0.72)),
  '👨': S(person(24, BLUE, BLUE_D)),
  '👩': S(person(24, PINK, PINK_D)),
  '👧': S(person(24, YEL, YEL_D, 0.85)),
  '🔒': S(
    `<path d="M15 21v-6a9 9 0 0118 0v6" fill="none" stroke="${GREY_D}" stroke-width="5"/>` +
      `<rect x="9" y="20" width="30" height="24" rx="7" fill="${YEL_D}"/><rect x="9" y="19" width="30" height="23" rx="7" fill="${YEL}"/>` +
      `<circle cx="24" cy="29" r="3.6" fill="${INK}"/><path d="M24 30v6" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/>` +
      shine(15, 23, 3, 1.6, -20),
  ),
  '🔏': S(
    `<path d="M24 4l16 6v11c0 11-7 19-16 23C15 40 8 32 8 21V10z" fill="${BLUE_D}" transform="translate(0 1.5)"/><path d="M24 4l16 6v11c0 11-7 19-16 23C15 40 8 32 8 21V10z" fill="${BLUE}"/>` +
      `<path d="M19 22v-3a5 5 0 0110 0v3" fill="none" stroke="#fff" stroke-width="2.8"/><rect x="16" y="21" width="16" height="12" rx="3.4" fill="#fff"/><circle cx="24" cy="27" r="2" fill="${BLUE}"/>`,
  ),
  // A page with a seal: the licences.
  '📜': S(
    `<rect x="10" y="5.5" width="28" height="38" rx="5" fill="${GREY_D}"/><rect x="10" y="4" width="28" height="38" rx="5" fill="#fff"/>` +
      `<path d="M16 13h16M16 19h16M16 25h9" stroke="${BLUE}" stroke-width="2.8" stroke-linecap="round"/>` +
      `<path d="M27 33l-2 9 5-3 5 3-2-9z" fill="${PINK_D}"/><circle cx="30" cy="31" r="6" fill="${YEL_D}"/><circle cx="30" cy="30.2" r="6" fill="${YEL}"/>`,
  ),
  '📱': S(
    `<rect x="12" y="4" width="24" height="41" rx="6" fill="${INK}"/><rect x="15" y="9" width="18" height="29" rx="2" fill="${SKY}"/><circle cx="24" cy="41.5" r="1.6" fill="#fff" opacity=".7"/>` +
      `<circle cx="22" cy="22" r="6" fill="${GREEN}" opacity=".85"/>` + shine(19, 15, 3, 1.4),
  ),
  '📶': S(
    `<rect x="7" y="31" width="7" height="11" rx="2" fill="${TEAL}"/><rect x="17" y="23" width="7" height="19" rx="2" fill="${TEAL}"/><rect x="27" y="15" width="7" height="27" rx="2" fill="${TEAL}"/><rect x="37" y="7" width="7" height="35" rx="2" fill="${TEAL_D}"/>`,
  ),
  '📡': S(
    `<path d="M9 14a19 19 0 0025 25z" fill="${GREY}"/><path d="M9 14a19 19 0 0025 25" fill="none" stroke="${GREY_D}" stroke-width="2"/><path d="M21 27l9-9" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/><circle cx="31" cy="17" r="3" fill="${RED}"/>` +
      `<path d="M35 8a8 8 0 015 5M37 3a14 14 0 018 8" fill="none" stroke="${BLUE}" stroke-width="2.4" stroke-linecap="round"/><path d="M18 33l-6 10h14z" fill="${GREY_D}"/>`,
  ),
  '☁': S(`<path d="M13 37a9 9 0 01-1-18 12 12 0 0123-3 10 10 0 012 21z" fill="#8fb8f0"/><path d="M13 35a9 9 0 01-1-18 12 12 0 0123-3 10 10 0 012 21z" fill="#d9ecff"/>` + shine(20, 16, 5, 2.4, -10)),
  '📥': S(
    `<path d="M6 28h11l3 5h8l3-5h11v12a4 4 0 01-4 4H10a4 4 0 01-4-4z" fill="${BLUE}"/><path d="M6 28l5-14h26l5 14H31l-3 5h-8l-3-5z" fill="${BLUE_D}" opacity=".35"/>` +
      `<path d="M24 4v18M17 16l7 7 7-7" fill="none" stroke="${GREEN}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`,
  ),
  '🚧': S(
    `<rect x="9" y="22" width="4" height="22" rx="1.5" fill="${GREY_D}"/><rect x="35" y="22" width="4" height="22" rx="1.5" fill="${GREY_D}"/>` +
      `<rect x="4" y="12" width="40" height="13" rx="3" fill="#fff"/><clipPath id="bar"><rect x="4" y="12" width="40" height="13" rx="3"/></clipPath>` +
      `<g clip-path="url(#bar)" fill="${ORANGE}"><path d="M2 25L12 12h6L8 25zM16 25l10-13h6L22 25zM30 25l10-13h6L36 25z"/></g>` +
      `<circle cx="11" cy="8" r="3.4" fill="${YEL}"/><circle cx="37" cy="8" r="3.4" fill="${YEL}"/>`,
  ),
  '🏠': S(
    `<path d="M8 22L24 8l16 14v20H8z" fill="${PINK_D}" transform="translate(0 1.5)"/><path d="M8 22L24 8l16 14v20H8z" fill="#fff"/>` +
      `<path d="M4 23L24 5l20 18" fill="none" stroke="${PINK}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<rect x="20" y="29" width="8" height="13" rx="2" fill="${BLUE}"/><rect x="11" y="25" width="6" height="6" rx="1" fill="${SKY}"/>`,
  ),
  '⚙': S(
    `<path d="M21 4h6l1 5 4 2 4-3 4 4-3 4 2 4 5 1v6l-5 1-2 4 3 4-4 4-4-3-4 2-1 5h-6l-1-5-4-2-4 3-4-4 3-4-2-4-5-1v-6l5-1 2-4-3-4 4-4 4 3 4-2z" fill="${GREY_D}" transform="translate(0 1.5)"/>` +
      `<path d="M21 4h6l1 5 4 2 4-3 4 4-3 4 2 4 5 1v6l-5 1-2 4 3 4-4 4-4-3-4 2-1 5h-6l-1-5-4-2-4 3-4-4 3-4-2-4-5-1v-6l5-1 2-4-3-4 4-4 4 3 4-2z" fill="${GREY}"/>` +
      `<circle cx="24" cy="24" r="7" fill="#fff"/>`,
  ),
  '🔊': S(
    `<path d="M6 18h8l10-9v30l-10-9H6z" fill="${BLUE}" stroke="${BLUE}" stroke-width="2" stroke-linejoin="round"/>` +
      `<path d="M30 17a9 9 0 010 14M35 11a17 17 0 010 26" fill="none" stroke="${TEAL}" stroke-width="3.6" stroke-linecap="round"/>`,
  ),
  '🔕': S(
    `<path d="M12 34c3-3 3-7 3-12a9 9 0 0118 0c0 5 0 9 3 12z" fill="${GREY}"/><circle cx="24" cy="38" r="3.4" fill="${GREY_D}"/>` +
      `<path d="M8 8l32 32" stroke="${RED}" stroke-width="4" stroke-linecap="round"/>`,
  ),
  '🤫': S(
    `<circle cx="24" cy="25.5" r="18" fill="${YEL_D}"/><circle cx="24" cy="24" r="18" fill="${YEL}"/>` +
      `<path d="M15 20q3-2 6 0M27 20q3-2 6 0" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>` +
      `<path d="M19 31h10" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/><rect x="21.5" y="24" width="5" height="16" rx="2.5" fill="#ffd2b0" stroke="${ORANGE_D}" stroke-width="1"/>`,
  ),
  '🙂': S(
    `<circle cx="24" cy="25.5" r="18" fill="${YEL_D}"/><circle cx="24" cy="24" r="18" fill="${YEL}"/>` +
      `<circle cx="18" cy="20" r="2.6" fill="${INK}"/><circle cx="30" cy="20" r="2.6" fill="${INK}"/><path d="M16 28q8 7 16 0" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>` +
      shine(15, 14, 3.4, 1.8),
  ),
  '🐇': face({
    fur: '#fff',
    shade: GREY,
    ears: `<ellipse cx="15" cy="10" rx="4.2" ry="10" fill="#fff" transform="rotate(-18 15 10)"/><ellipse cx="33" cy="10" rx="4.2" ry="10" fill="#fff" transform="rotate(18 33 10)"/><ellipse cx="15" cy="10" rx="2" ry="7" fill="#ffd1e0" transform="rotate(-18 15 10)"/><ellipse cx="33" cy="10" rx="2" ry="7" fill="#ffd1e0" transform="rotate(18 33 10)"/>`,
    nose: `<path d="M22.2 28h3.6L24 30.2z" fill="${PINK}" stroke="${PINK}" stroke-width="1.2" stroke-linejoin="round"/><path d="M24 30.2q-1.5 2.6-4 1.6M24 30.2q1.5 2.6 4 1.6" fill="none" stroke="${INK}" stroke-width="1.5" stroke-linecap="round"/>`,
  }),

  // marks
  '✅': S(`<rect x="5" y="7" width="38" height="38" rx="11" fill="${GREEN_D}"/><rect x="5" y="5" width="38" height="38" rx="11" fill="${GREEN}"/><path d="M14 24l7 7 13-14" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`),
  '✓': S(`<path d="M9 25l10 10 20-21" fill="none" stroke="${GREEN}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`),
  '✗': S(`<path d="M12 12l24 24M36 12L12 36" fill="none" stroke="${RED}" stroke-width="7" stroke-linecap="round"/>`),
  '➡': S(`<path d="M8 24h28M25 12l12 12-12 12" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`),
  '🔄': arrowsLoop(),
  '🔁': arrowsLoop(true),
  '❤': heart(RED, RED_D),
  '🤍': heart('#fff', GREY, true),
  '🔎': '', // filled below (same as 🔍)
  '🎈': '', // filled below (Poppy's balloon)
};
ICON_ART['🔎'] = ICON_ART['🔍'];

// Awards that count something carry the number: days on a calendar page, days in a row on a
// flame, perfect quizzes on a rosette. They are written as the emoji and its number ('📅10').
const FUN = 'font-family="Fredoka, Arial Rounded MT Bold, sans-serif" font-weight="700" text-anchor="middle"';
for (const n of [10, 30, 100]) ICON_ART[`📅${n}`] = ICON_ART['📅'].replace(/font-size="15"([^>]*)>7</, `font-size="${n > 99 ? 14 : 16}"$1>${n}<`);
for (const n of [3, 7, 14, 30])
  ICON_ART[`🔥${n}`] = S(
    `<path d="M24 46c-10.5 0-17-6.5-17-15.5C7 22 13 18 15 10.5c3.5 3 4.5 6.5 4.5 9C22 14 25 9 24 2c9 5.5 17 15.5 17 27.5C41 39.5 34 46 24 46z" fill="${ORANGE_D}" transform="translate(0 1)"/>` +
      `<path d="M24 46c-10.5 0-17-6.5-17-15.5C7 22 13 18 15 10.5c3.5 3 4.5 6.5 4.5 9C22 14 25 9 24 2c9 5.5 17 15.5 17 27.5C41 39.5 34 46 24 46z" fill="${ORANGE}"/>` +
      `<circle cx="24" cy="31.5" r="11.5" fill="#fff3d1"/><text x="24" y="37" ${FUN} font-size="${n > 9 ? 15 : 17}" fill="${INK}">${n}</text>`,
  );
for (const n of [5, 10, 25, 50])
  ICON_ART[`💯${n}`] = S(
    `<path d="M15 28l-5 17 8-3 5 5 3-16zM33 28l5 17-8-3-5 5-3-16z" fill="${RED_D}"/>` +
      `<g fill="${YEL_D}">${[0, 30, 60].map((a) => `<rect x="10" y="6" width="28" height="28" rx="5" transform="rotate(${a} 24 20)"/>`).join('')}</g>` +
      `<circle cx="24" cy="20" r="15" fill="${YEL}"/><circle cx="24" cy="20" r="11.5" fill="#fff"/><text x="24" y="25.5" ${FUN} font-size="${n > 9 ? 14 : 17}" fill="${INK}">${n}</text>`,
  );

// The Flag Colours challenge: a painter's palette.
const PALETTE_PATH = 'M24 6C13 6 5 13.5 5 23.5S13 41 22 41c3 0 4.6-1.8 4.6-4 0-2.4-1.6-3.2-1.6-5 0-2 1.6-3.4 4-3.4h5c5.5 0 9-3.4 9-8.4C43 12 35 6 24 6z';
ICON_ART['🎨'] = S(
  `<path d="${PALETTE_PATH}" fill="#d9a45c" transform="translate(0 2)"/><path d="${PALETTE_PATH}" fill="#f7dba6"/>` +
    `<circle cx="13.5" cy="19" r="3.8" fill="${RED}"/><circle cx="22.5" cy="13" r="3.8" fill="${YEL}"/><circle cx="32.5" cy="15.5" r="3.8" fill="${GREEN}"/>` +
    `<circle cx="12" cy="29" r="3.8" fill="${BLUE}"/><circle cx="36" cy="23" r="2.6" fill="#fff"/>`,
);

// The Neighbours challenge: two houses side by side.
const house = (x: number, roof: string, shade: string, door: string) =>
  `<path d="M${x + 2} 24l10-9 10 9v17H${x + 2}z" fill="${shade}" transform="translate(0 1.5)"/><path d="M${x + 2} 24l10-9 10 9v17H${x + 2}z" fill="#fff"/>` +
  `<path d="M${x} 25l12-11 12 11" fill="none" stroke="${roof}" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>` +
  `<rect x="${x + 9}" y="30" width="6" height="11" rx="1.6" fill="${door}"/>`;
ICON_ART['🏘'] = S(house(0, PINK, PINK_D, BLUE) + house(24, TEAL, TEAL_D, PURPLE));

// Poppy's balloon, small: the brand mark.
ICON_ART['🎈'] = S(
  `<clipPath id="bl"><path d="M24 2C13 2 6 10 6 19c0 8 6 13 11 17 3 2 4 4 4 4h6s1-2 4-4c5-4 11-9 11-17 0-9-7-17-18-17z"/></clipPath>` +
    `<g clip-path="url(#bl)"><rect width="48" height="42" fill="${PINK}"/><path d="M24 2c-7 0-11 8-11 17 0 9 5 16 8 21h6c3-5 8-12 8-21 0-9-4-17-11-17z" fill="${TEAL}"/>` +
    `<path d="M24 2c-3.5 0-5 8-5 17s2.6 16 3.6 21h2.8c1-5 3.6-12 3.6-21S27.5 2 24 2z" fill="${YEL}"/><path d="M0 32q12 3 24 0t24 0v12H0z" fill="${PURPLE}"/>` +
    `<ellipse cx="16" cy="11" rx="4" ry="2.4" fill="#fff" opacity=".5" transform="rotate(-35 16 11)"/></g>` +
    `<path d="M21 40l1 3M27 40l-1 3" stroke="#8a5a36" stroke-width="1.4"/><rect x="18.5" y="42" width="11" height="6" rx="1.8" fill="#d08a45"/>`,
);

/** Every drawing, by emoji (without the variation selector). */
export const ART: Record<string, string> = { ...AVATARS, ...ICON_ART };

const VS16 = /\uFE0F/g;
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const finder = (keys: string[]) =>
  new RegExp(`(${[...keys].sort((a, b) => b.length - a.length).map((k) => [...k].map(escape).join('\\uFE0F?')).join('|')})\\uFE0F?`, 'gu');
/** Finds drawable emoji in text (with or without their variation selector). */
export const ART_RE = finder(Object.keys(ART));
/** The grown-up edition also knows a few pictures the kids' edition leaves as emoji. */
const GROWN_RE = finder([...new Set([...Object.keys(ART), ...Object.keys(LINE_ICONS)])]);
const artRe = () => (grownUp() ? GROWN_RE : ART_RE);

export const hasArt = (s: string) => {
  const re = artRe();
  re.lastIndex = 0;
  return re.test(s);
};

let n = 0;
/**
 * The drawing for one emoji as an inline element, or null if there is none.
 * The grown-up edition draws a plain line icon instead, and nothing at all where it has none.
 */
export function artEl(emoji: string): HTMLSpanElement | null {
  const key = emoji.replace(VS16, '');
  const line = grownUp();
  const svg = line ? LINE_ICONS[key] : ART[key];
  if (!svg) return null;
  const span = document.createElement('span');
  span.className = line ? 'art art-line' : 'art';
  span.setAttribute('aria-hidden', 'true');
  // Clip paths need ids that are unique on the page.
  const id = `a${++n}`;
  span.innerHTML = svg.replace(/id="(\w+)"/g, `id="$1-${id}"`).replace(/url\(#(\w+)\)/g, `url(#$1-${id})`);
  return span;
}

/**
 * Text as this edition shows it (see `tx`), with every drawable emoji swapped for its drawing.
 * In the grown-up edition a picture with no line icon disappears, along with the space after it.
 */
export function withArt(raw: string): (Node | string)[] {
  const text = tx(raw);
  if (!text) return [];
  const re = artRe();
  re.lastIndex = 0;
  if (!re.test(text)) return [text];
  const out: (Node | string)[] = [];
  let last = 0;
  re.lastIndex = 0;
  for (const m of text.matchAll(re)) {
    const i = m.index ?? 0;
    if (i > last) out.push(text.slice(last, i));
    const el = artEl(m[0]);
    last = i + m[0].length;
    if (el) out.push(el);
    else if (!grownUp()) out.push(m[0]);
    else if (text[last] === ' ') last++;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/** An award's picture: its own in the kids' edition; in the grown-up edition its line icon, or a star. */
export function awardIcon(emoji: string): string {
  if (!grownUp()) return emoji;
  const plain = emoji.replace(VS16, '');
  return LINE_ICONS[awardKey(plain)] ? awardKey(plain) : LINE_ICONS[plain] ? emoji : '⭐';
}
