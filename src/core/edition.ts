// Two editions of one game. The kids' edition is Globe Hopper as it has always been. The grown-up
// edition is the same game, data, scoring and back end with a calmer look and plainer words.
// Players, progress and scoreboards are shared: both editions read and write the same save.
//
// Which edition runs is decided once, when the page loads:
//   - the page says so (atlas.html carries data-edition="grownup"), or
//   - the app was built as one (VITE_EDITION=grownup, for a separate iPhone or Android app), or
//   - a browser test asks for it (window.__GH_EDITION__).
import { GROWNUP_CALM, GROWNUP_RULES, GROWNUP_TEXT } from '../edition/grownupText';

export type Edition = 'kids' | 'grownup';

export const BRANDS: Record<Edition, { name: string; short: string; tagline: string }> = {
  kids: { name: 'Globe Hopper', short: 'Globe Hopper', tagline: 'Maps & Flags Adventure' },
  grownup: { name: 'Globe Hopper Atlas', short: 'Atlas', tagline: 'World maps and flags quiz' },
};

function read(): Edition {
  const forced = (globalThis as { __GH_EDITION__?: string }).__GH_EDITION__;
  if (forced === 'grownup' || forced === 'kids') return forced;
  if (typeof document !== 'undefined' && document.documentElement.dataset.edition === 'grownup') return 'grownup';
  // Written out in full so the build can put the value straight into the code.
  return import.meta.env.VITE_EDITION === 'grownup' ? 'grownup' : 'kids';
}

let cached: Edition | null = null;

export function edition(): Edition {
  return (cached ??= read());
}

/** Tests only: forget the edition so it is worked out again. */
export function resetEdition(): void {
  cached = null;
}

export const grownUp = (): boolean => edition() === 'grownup';

export const brand = () => BRANDS[edition()];

/** Pick a value by edition: `ed('Let's fly!', 'Start')`. */
export function ed<T>(kids: T, grown: T): T {
  return grownUp() ? grown : kids;
}

/**
 * On-screen text for this edition. The kids' edition shows text as written. The grown-up edition
 * swaps whole lines it knows for plainer ones, then calms what is left (no "Poppy", no "!").
 * An empty result means "show nothing".
 */
export function tx(text: string): string {
  if (!grownUp() || !text) return text;
  const lead = text.match(/^\s*/)![0];
  const trail = text.match(/\s*$/)![0];
  const core = text.slice(lead.length, text.length - trail.length || undefined);
  if (!core) return text;
  const known = GROWNUP_TEXT[core];
  if (known !== undefined) return known ? lead + known + trail : '';
  let out = core;
  for (const [from, to] of GROWNUP_RULES) out = out.replace(from, to);
  return lead + out + trail;
}

/**
 * A country's fact or name for the screen: written as data, not as the app's own wording, so the
 * grown-up edition only calms its punctuation and never swaps its words.
 */
export function calm(text: string): string {
  if (!grownUp() || !text) return text;
  let out = text;
  for (const [from, to] of GROWNUP_CALM) out = out.replace(from, to);
  return out;
}
