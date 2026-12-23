// Hand-drawn interface icons (so controls look the same on every device).
const svg = (body: string) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;

const SPEAKER = '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" stroke-width="2"/>';

export const ICONS = {
  back: svg('<path d="M15 5l-7 7 7 7"/>'),
  close: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
  gear: svg(
    '<circle cx="12" cy="12" r="5.5" stroke-width="2.6"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke-width="2"/>' +
      '<path stroke-width="2.8" d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M5.5 18.5l2.1-2.1M16.4 7.6l2.1-2.1"/>',
  ),
  speaker: svg(SPEAKER + '<path stroke-width="2.4" d="M15.5 9a4.5 4.5 0 010 6M18.2 6.5a8 8 0 010 11"/>'),
  mute: svg(SPEAKER + '<path stroke-width="2.6" d="M16 9.5l5 5M21 9.5l-5 5"/>'),
  plus: svg('<path d="M12 5v14M5 12h14"/>'),
  mountain: svg('<path d="M2.5 19l6.5-12 4 7 2.5-4 6 9z"/>'),
  minus: svg('<path d="M5 12h14"/>'),
  edit: svg('<path stroke-width="2.4" d="M4 20l1-4L16 5l3 3L8 19z"/>'),
  chevron: svg('<path d="M6 9l6 6 6-6"/>'),
} as const;
