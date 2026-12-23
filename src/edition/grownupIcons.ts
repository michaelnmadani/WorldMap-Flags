// The grown-up edition's icons: plain line drawings in the text colour, one for each picture
// the kids' edition shows. A picture with no entry here is simply left out.
const L = (body: string) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;

const GLOBE = L('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.8 2.6 4.2 5.6 4.2 9s-1.4 6.4-4.2 9c-2.8-2.6-4.2-5.6-4.2-9S9.2 5.6 12 3z"/>');
const FLAG = L('<path d="M5 21V4M5 4.5c4-2 6 2 10 0 1.2-.6 2.4-.8 4-.5v9c-1.6-.3-2.8-.1-4 .5-4 2-6-2-10 0"/>');
const STAR = L('<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>');
const SEARCH = L('<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/>');
const CHECK_CIRCLE = L('<circle cx="12" cy="12" r="9"/><path d="M8 12.3l2.7 2.7L16 9.5"/>');
const CLOCK = L('<circle cx="12" cy="13" r="8"/><path d="M12 9v4.2l2.8 1.8M9.5 2.5h5"/>');
const HEART = 'M12 20s-7.5-4.4-7.5-10.2A4.3 4.3 0 0112 7.4a4.3 4.3 0 017.5 2.4C19.5 15.6 12 20 12 20z';
const MEDAL = (n: number) =>
  L(`<circle cx="12" cy="14" r="6.5"/><path d="M8.5 8.2L6 2.5M15.5 8.2L18 2.5"/><text x="12" y="17" text-anchor="middle" font-size="7.5" font-family="system-ui,sans-serif" font-weight="700" fill="currentColor" stroke="none">${n}</text>`);
const PEOPLE = L('<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M16 5.2a3.2 3.2 0 010 5.6M17.5 14.3c2.1.9 3.5 3 3.5 5.7"/>');

export const LINE_ICONS: Record<string, string> = {
  '🌍': GLOBE,
  '🌎': GLOBE,
  '🌏': GLOBE,
  '🌐': GLOBE,
  '🚩': FLAG,
  '🏁': FLAG,
  '🔍': SEARCH,
  '🔎': SEARCH,
  '🎲': L('<path d="M3 7h3.5c3.5 0 5.5 10 9 10H21M18 14l3 3-3 3M3 17h3.5c1.2 0 2.2-1.2 3.1-2.8M21 7h-5.5c-1 0-1.9.8-2.7 2M18 4l3 3-3 3"/>'),
  '🗺': L('<path d="M9 4L3 6.5v13.5l6-2.5 6 2.5 6-2.5V4l-6 2.5L9 4zM9 4v13.5M15 6.5V20"/>'),
  '🧭': L('<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>'),
  '🛂': CHECK_CIRCLE,
  '✅': CHECK_CIRCLE,
  '🏆': L('<path d="M7.5 4h9v5a4.5 4.5 0 01-9 0V4zM7.5 5.5H4.5c0 3 1.2 4.5 3.3 4.8M16.5 5.5h3c0 3-1.2 4.5-3.3 4.8M12 13.5V17M8.5 20h7M9.5 17h5v3h-5z"/>'),
  '⭐': STAR,
  '★': STAR,
  '🌟': STAR,
  '🎯': L('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>'),
  '⏱': CLOCK,
  '⏰': CLOCK,
  '⏳': L('<path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9"/>'),
  '📅': L('<rect x="4" y="5.5" width="16" height="14.5" rx="2"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>'),
  '📍': L('<path d="M12 21s6.5-6.2 6.5-11.3a6.5 6.5 0 10-13 0C5.5 14.8 12 21 12 21z"/><circle cx="12" cy="9.7" r="2.3"/>'),
  '🎨': L('<path d="M12 3.5c-5 0-9 3.6-9 8.3 0 4.3 3.4 8.2 7.7 8.2 1.4 0 2.2-.8 2.2-1.9 0-1.1-.8-1.5-.8-2.4 0-.9.8-1.6 1.9-1.6h2.4c2.6 0 4.6-1.7 4.6-4.2 0-3.6-3.9-6.4-9-6.4z"/><circle cx="7.8" cy="11" r="1" fill="currentColor"/><circle cx="11" cy="7.5" r="1" fill="currentColor"/><circle cx="15.5" cy="8.5" r="1" fill="currentColor"/>'),
  '🏘': L('<path d="M3 20V9.5l5-3.5 4 2.8V20zM12 20V11l4.5-3 4.5 3v9zM3 20h18"/>'),
  '🏰': L('<path d="M4 20h16M5.5 20V10M9.8 20V10M14.2 20V10M18.5 20V10M3.5 10h17L12 4z"/>'),
  '🏛': L('<path d="M4 20h16M5.5 20V10M9.8 20V10M14.2 20V10M18.5 20V10M3.5 10h17L12 4z"/>'),
  '🔒': L('<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 018 0v2.5"/>'),
  '🔏': L('<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 018 0v2.5"/>'),
  '💡': L('<path d="M9 17.5h6M10 20.5h4M8.5 14.5A6 6 0 1115.5 14.5c-.6.6-.9 1.3-.9 2v1H9.4v-1c0-.7-.3-1.4-.9-2z"/>'),
  '✂': L('<circle cx="6" cy="7" r="2.5"/><circle cx="6" cy="17" r="2.5"/><path d="M8 8.5L20 18M8 15.5L20 6"/>'),
  '❤': L(`<path d="${HEART}" fill="currentColor"/>`),
  '🤍': L(`<path d="${HEART}"/>`),
  '🔥': L('<path d="M12 21c3.6 0 6-2.5 6-6 0-3.5-2.5-5-3.5-8-2 1-3 3-3 5-1-.5-2-1.8-2-3.5C7.5 10 6 12.3 6 15c0 3.5 2.4 6 6 6z"/>'),
  '✓': L('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  '✗': L('<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>'),
  '🎓': L('<path d="M2.5 9.5L12 5l9.5 4.5L12 14zM6.5 11.5v4.5c1.5 1.5 3.3 2.2 5.5 2.2s4-.7 5.5-2.2v-4.5M21.5 9.5v5"/>'),
  '🥇': MEDAL(1),
  '🥈': MEDAL(2),
  '🥉': MEDAL(3),
  '🔊': L('<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4zM15.5 9a4.5 4.5 0 010 6M18.2 6.5a8 8 0 010 11"/>'),
  '🔕': L('<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4zM16 9.5l5 5M21 9.5l-5 5"/>'),
  '🎤': L('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0013 0M12 18v3"/>'),
  '🎮': L('<rect x="3" y="7" width="18" height="10.5" rx="4"/><path d="M7.5 10.5v3.5M5.8 12.2h3.5M15.5 11h.1M18 13.5h.1"/>'),
  '⚙': L('<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.7M12 18.5v2.7M2.8 12h2.7M18.5 12h2.7M5.5 5.5l1.9 1.9M16.6 16.6l1.9 1.9M5.5 18.5l1.9-1.9M16.6 7.4l1.9-1.9"/>'),
  '👥': PEOPLE,
  '👨‍👩‍👧': PEOPLE,
  '⚡': L('<path d="M13 2.5L4.5 13.5H11l-1 8L18.5 10.5H12z"/>'),
  '🔄': L('<path d="M4 11a8 8 0 0114-4.5L20 8.5M20 4v4.5h-4.5M20 13a8 8 0 01-14 4.5L4 15.5M4 20v-4.5h4.5"/>'),
  '🔁': L('<path d="M4 11a8 8 0 0114-4.5L20 8.5M20 4v4.5h-4.5M20 13a8 8 0 01-14 4.5L4 15.5M4 20v-4.5h4.5"/>'),
  '🏠': L('<path d="M3.5 11L12 4l8.5 7M5.5 9.5V20h13V9.5M10 20v-5.5h4V20"/>'),
  '📥': L('<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M4.5 19.5h15"/>'),
  '➡': L('<path d="M4 12h15M13 6l6 6-6 6"/>'),
  '📶': L('<path d="M5 19v-3M10 19v-7M15 19V8M20 19V4"/>'),
  '📱': L('<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10.5 18h3"/>'),
  '❔': L('<circle cx="12" cy="12" r="9"/><path d="M9.3 9.3a2.8 2.8 0 115 1.7c-.8.9-2.3 1.4-2.3 3M12 17.2h.1"/>'),
  '🎁': L('<rect x="3.5" y="8" width="17" height="4" rx="1"/><path d="M5 12v8.5h14V12M12 8v12.5M12 8c-1.5-3.5-5-4-5-1.5S10.5 8 12 8zM12 8c1.5-3.5 5-4 5-1.5S13.5 8 12 8z"/>'),
  '▶': L('<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>'),
  'ℹ': L('<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.5h.1"/>'),
  // Lands of Milk and Honey
  '👣': L('<path d="M8 3.5c1.7 0 2.6 2 2.6 4.4S9.6 12 8 12 5.4 10.3 5.4 7.9 6.3 3.5 8 3.5zM6 14.5h4l-.4 2.4a1.6 1.6 0 01-3.2 0zM16 8c1.7 0 2.6 2 2.6 4.4s-1 4.1-2.6 4.1-2.6-1.7-2.6-4.1S14.3 8 16 8zM14 19h4l-.4 1.5a1.6 1.6 0 01-3.2 0z"/>'),
  '🍯': L('<path d="M12 2.800l7.800 4.500v9.400L12 21.200l-7.800-4.500V7.300zM4.600 11.500c2.500-1.300 4.300 1.200 7.200.4s4.600-2 7.600-.6"/>'),
  '📖': L('<path d="M12 6.5C10 5 7.2 4.5 3.5 5v13c3.7-.5 6.5 0 8.5 1.5 2-1.5 4.8-2 8.5-1.5V5c-3.7-.5-6.5 0-8.5 1.5zM12 6.5v13"/>'),
  '📜': L('<path d="M7 4.5h10.5a2 2 0 012 2V8h-3M7 4.5a2 2 0 00-2 2v11a2 2 0 002 2h10a2 2 0 002-2V8M7 4.5a2 2 0 012 2v11a2 2 0 01-2 2M11.5 10h4.5M11.5 13.5h4.5"/>'),
  '⛵': L('<path d="M12 3v13M12 4l6.5 11H12M11 6.5L5.5 15H11M3 17.5h18l-2 3H5z"/>'),
  '🚶': L('<circle cx="13" cy="4.5" r="1.8"/><path d="M12.5 8l-2.5 5 3 3 1 4.5M10 13l-2 7M12.5 8l3 3.5 2.5 1M12.5 8L9.5 10l-1.5 3"/>'),
  '⛰': L('<path d="M2.5 19.5L9.5 7l3.5 6 2.5-3.5 6 10zM7.5 10.5l2 1.5 2-1.5"/>'),
  '🌊': L('<path d="M3 9c2 0 2-1.5 4.5-1.5S9.5 9 12 9s2.5-1.5 4.5-1.5S19 9 21 9M3 14c2 0 2-1.5 4.5-1.5S9.5 14 12 14s2.5-1.5 4.5-1.5S19 14 21 14M3 19c2 0 2-1.5 4.5-1.5S9.5 19 12 19s2.5-1.5 4.5-1.5S19 19 21 19"/>'),
};

// Awards that count something carry the number (see ui/art.ts).
const count = (n: number, y: number, size: number) =>
  `<text x="12" y="${y}" text-anchor="middle" font-size="${size}" font-family="system-ui,sans-serif" font-weight="700" fill="currentColor" stroke="none">${n}</text>`;
for (const n of [10, 30, 100]) LINE_ICONS[`📅${n}`] = L(`<rect x="3" y="4.5" width="18" height="16.5" rx="2"/><path d="M3 9h18M8 2.5v4M16 2.5v4"/>${count(n, 18, n > 99 ? 7 : 8)}`);
for (const n of [3, 7, 14, 30])
  LINE_ICONS[`🔥${n}`] = L(`<path d="M12 22c5 0 8-3.2 8-7.8 0-5.2-3.9-7.2-5-12.2-2.8 1.6-4.2 4.2-4.1 7.2-1.4-.6-2.5-2-2.6-4C5.6 7.4 4 10.6 4 14.2 4 18.8 7 22 12 22z"/>${count(n, 18.5, n > 9 ? 7.5 : 8.5)}`);
for (const n of [5, 10, 25, 50]) LINE_ICONS[`💯${n}`] = L(`<circle cx="12" cy="9.5" r="7"/><path d="M8 15.5L6.5 22l5.5-2.8 5.5 2.8-1.5-6.5"/>${count(n, 12.4, n > 9 ? 7.5 : 8.5)}`);

// Award pictures that would be out of place in running text, so they are kept under names of their own
// (awardIcon in src/ui/art.ts asks for them).
const AWARD_ART: Record<string, string> = {
  '☄': L('<circle cx="8.2" cy="15.8" r="4.7"/><path d="M9.5 8.5L17 2.5M13 11.5l8-7M15.5 15l5.5-4.5"/>'),
  '🚀': L('<path d="M9 15c0-5.5 3-10 9.5-11.5C20 9.5 15.5 13.5 10.5 16.5zM9.5 11l-4 .7-2 3.3 4-.3M13 15l-.5 4-3.3 2 .3-4.5M5.5 17c-1.2.8-1.7 2.5-1.7 3.7 1.3 0 2.9-.5 3.7-1.7"/><circle cx="14.2" cy="8.7" r="1.5"/>'),
  '💯': L('<circle cx="12" cy="9.5" r="7"/><path d="M8 15.5L6.5 22l5.5-3 5.5 3-1.5-6.5M8.8 9.7l2.3 2.3 4.2-4.5"/>'),
  '🎌': L('<path d="M5 21L15.5 4M19 21L8.5 4M15.5 4c2 .2 3.5 1.2 5.5.8l-2.5 5c-2 .3-3.6-.8-5.7-1.2M8.5 4C6.5 4.2 5 5.2 3 4.8l2.5 5c2 .3 3.6-.8 5.7-1.2"/>'),
  '🔭': L('<path d="M3 13.5l13-6.5 2 4.2-13.5 5zM16 7l3-1.5 2.5 5L18 11.2M11 14l-3.5 7M11 14l4 7M11 13.7v3"/>'),
  '🦅': L('<path d="M12 13.5C10.5 8.5 7 6 2.5 6c.8 4 3 6 6 7l-2.5 1.5c1.7 1 3.5 1 5 .5L12 19l1-4c1.5.5 3.3.5 5-.5L15.5 13c3-1 5.2-3 6-7-4.5 0-8 2.5-9.5 7.5z"/>'),
  '🌩': L('<path d="M8 15H6.5a4 4 0 01-.4-8 6 6 0 0111.4 1.3A3.5 3.5 0 0117.5 15H16M12.8 10.5L9.5 16h4l-2 5.5"/>'),
  '📮': L('<path d="M4 4.5h1.5a1.2 1.2 0 002.4 0h2.3a1.2 1.2 0 002.4 0h2.3a1.2 1.2 0 002.4 0H20v15h-2.7a1.2 1.2 0 00-2.4 0h-2.3a1.2 1.2 0 00-2.4 0H7.9a1.2 1.2 0 00-2.4 0H4z"/><circle cx="12" cy="12" r="3.5"/>'),
  '✈': L('<path d="M20.5 3.5c-1.3-1-3-.5-4.2.7L13 7.5 5 5.5 3.5 7l6.7 3.3L7 13.5l-2.7-.3L3 14.5l3.8 2.7L9.5 21l1.3-1.3-.3-2.7 3.2-3.2L17 20.5 18.5 19l-2-8 3.3-3.3c1.2-1.2 1.7-2.9.7-4.2z"/>'),
  '🎈': L('<path d="M3 20l6-7 4 3.5L21 6M15.5 6H21v5.5"/>'),
};
/** The key an award's own picture is kept under. */
export const awardKey = (emoji: string) => `🏅${emoji}`;
for (const [emoji, svg] of Object.entries(AWARD_ART)) LINE_ICONS[awardKey(emoji)] = svg;
