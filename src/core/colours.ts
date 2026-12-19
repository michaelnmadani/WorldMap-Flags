// Flag Colours: how much of each colour a flag has, and how alike two flags are by colour.
import { FLAG_COLOURS, type ColourFamily, type FlagColour } from '../data/flagColours';

const NAMES: Record<ColourFamily, string> = {
  white: 'White',
  black: 'Black',
  grey: 'Grey',
  red: 'Red',
  orange: 'Orange',
  yellow: 'Yellow',
  green: 'Green',
  lightblue: 'Light blue',
  blue: 'Blue',
  purple: 'Purple',
  pink: 'Pink',
  brown: 'Brown',
};

/** How light a '#rrggbb' shade is, from 0 (black) to 1 (white). */
function lightness(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255];
  return (Math.max(r, g, b) + Math.min(r, g, b)) / 510;
}

/** The name a child would give the colour: Qatar's and Latvia's deep reds are "Dark red". */
export function colourName(family: ColourFamily, shade: string): string {
  if (family === 'red' && lightness(shade) < 0.36) return 'Dark red';
  return NAMES[family];
}

/** A flag's colours, biggest first. Empty for flags that were never measured (old flags). */
export function flagColours(code: string): readonly FlagColour[] {
  return FLAG_COLOURS[code] ?? [];
}

/**
 * How different two flags are by colour alone: the percentage points that would have to
 * change colour to turn one into the other (0 = the same, 100 = no colour in common).
 */
export function colourGap(a: string, b: string): number {
  const ca = flagColours(a);
  const cb = flagColours(b);
  if (!ca.length || !cb.length) return 100;
  const all = new Map<ColourFamily, number>();
  for (const [f, pct] of ca) all.set(f, pct);
  for (const [f, pct] of cb) all.set(f, (all.get(f) ?? 0) - pct);
  let sum = 0;
  for (const v of all.values()) sum += Math.abs(v);
  return sum / 2;
}

/**
 * The smallest gap between the answer and a wrong choice, so that exactly one choice fits
 * the colours shown: clearly different on Easy, a close call on Hard.
 */
export const COLOUR_GAP = { easy: 45, medium: 25, hard: 12 } as const;
