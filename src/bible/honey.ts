// Honey running down from the top of the title screen. scripts/make-launch-images.mjs draws the same.
// The three drops in the middle keep stretching, slowly. Each is a picture of its own laid over the rest,
// so the phone only has to stretch it: inside the one drawing, every frame would draw the screen afresh.
const DROPS = [
  '<path fill="url(#hny)" d="M36 24H92C78 30 77 44 77 62V84A13 13 0 0 1 51 84V62C51 44 50 30 36 24Z"/><path class="shine" stroke-width="4" d="M58 50V78"/>',
  '<path fill="url(#hny)" d="M308 24H376C358 30 357 50 357 72V104A15 15 0 0 1 327 104V72C327 50 326 30 308 24Z"/><path class="shine" stroke-width="4.500" d="M335 52V98"/>',
  '<path fill="url(#hny)" d="M256 22H296C286 28 285 36 285 46V54A9 9 0 0 1 267 54V46C267 36 266 28 256 22Z"/><path class="shine" stroke-width="3" d="M272 40V52"/>',
].map((d) => d.replace('class="shine"', 'fill="none" stroke="#fff3c9" stroke-linecap="round" stroke-opacity=".75"'));
const EDGE =
  '<path fill="url(#hny)" d="M-30 0H438V30C424 30 424 44 412 44S400 28 386 28 366 30 354 30H300C286 30 288 40 276 40S266 28 252 28H172C158 28 160 38 148 38S138 28 124 28H96C82 28 84 34 70 34S40 28 30 28 16 46 4 46-10 30-30 30Z"/>' +
  '<path fill="none" stroke="#fff3c9" stroke-linecap="round" stroke-opacity=".38" stroke-width="3" d="M112 17H160M196 17H240"/>';
const COLOUR =
  '<defs><linearGradient id="hny" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="140"><stop offset="0" stop-color="#8a4f05"/><stop offset=".22" stop-color="#d07f0c"/><stop offset=".6" stop-color="#f3a824"/><stop offset="1" stop-color="#ffc94f"/></linearGradient></defs>';
const svg = (inside: string, cls = '') => `<svg ${cls}viewBox="0 0 420 150" preserveAspectRatio="xMidYMin meet" xmlns="http://www.w3.org/2000/svg">${inside}</svg>`;

export function honey(): string {
  // More of it to each side, for a window wider than the drawing.
  const sides = [-3, -2, -1, 1, 2, 3].map((n) => `<g transform="translate(${n * 420})">${EDGE}${DROPS.join('')}</g>`).join('');
  return svg(COLOUR + sides + EDGE) + DROPS.map((d, i) => svg(d, `class="drop d${i + 1}" `)).join('');
}

/** The same in one still picture. */
export const stillHoney = (): string => svg(COLOUR + EDGE + DROPS.join(''));
