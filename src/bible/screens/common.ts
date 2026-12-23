// Pieces the Lands of Milk and Honey screens share.
import { sfx } from '../../audio/sfx';
import { store, type Player } from '../../core/store';
import { app } from '../../ui/app';
import { iconButton, segmented, sheet } from '../../ui/components';
import { factText, h, onTap } from '../../ui/dom';
import { ICONS } from '../../ui/icons';
import { picture } from '../../ui/picture';
import { GROUP_NAME, GROUP_ORDER, JOURNEYS, journeysFor, stopsOf } from '../journeys';
import { KIND_NAME, factsFor, siteNote, testamentsOf, whereLine } from '../places';
import { defaultBiblePrefs, type BiblePrefs, type BMode, type BTimer, type Journey, type Place, type TestamentChoice } from '../types';

export const MODES: { mode: BMode; icon: string; title: string; sub: string }[] = [
  { mode: 'place', icon: '📍', title: 'Place Quiz', sub: 'Name the highlighted place' },
  { mode: 'finder', icon: '🔍', title: 'Find the Place', sub: 'Pick the right pin on the map' },
  { mode: 'story', icon: '📖', title: 'Story Quiz', sub: 'Where did it happen?' },
  { mode: 'journey', icon: '🚶', title: 'Journey Quiz', sub: 'Follow the route' },
  { mode: 'mix', icon: '🎲', title: 'Mixed', sub: 'A bit of everything' },
];
export const MODE_NAME = Object.fromEntries(MODES.map((m) => [m.mode, m.title])) as Record<BMode, string>;

/** The player's game choices from last time, filled out with the defaults. */
export function prefsOf(player: Player): BiblePrefs {
  const prefs = { ...defaultBiblePrefs(), ...player.bible };
  // The times were 20, 12 and 7 seconds once: a player who chose one has the longer one that took its place.
  const longer: Record<number, BTimer> = { 20: 90, 12: 60, 7: 30 };
  prefs.timer = longer[prefs.timer] ?? prefs.timer;
  return prefs;
}

export function savePrefs(player: Player, patch: Partial<BiblePrefs>): void {
  player.bible = { ...prefsOf(player), ...patch };
  store.save();
}

/** The player, or null after sending the app to the players screen. */
export function needPlayer(): Player | null {
  const p = store.player;
  if (!p) queueMicrotask(() => app.go('players', {}, { replace: true }));
  return p;
}

export function topbar(title: string, ...right: (HTMLElement | null)[]): HTMLElement {
  return h('header', { class: 'topbar' }, iconButton(ICONS.back, 'Back', () => app.back()), h('h1', { class: 'topbar-title' }, title), h('div', { class: 'spacer' }), ...right);
}

/** Old Testament | New Testament | Both. */
export function testamentSwitch(value: TestamentChoice, onChange: (t: TestamentChoice) => void, cls = ''): HTMLElement {
  return segmented<TestamentChoice>(
    [
      { value: 'ot', label: 'Old Testament' },
      { value: 'nt', label: 'New Testament' },
      { value: 'both', label: 'Both' },
    ],
    value,
    onChange,
    { name: 'Testament', class: `seg-testament ${cls}` },
  );
}

/** "Old Testament", "New Testament" or "Old and New Testaments" for a place. */
export function testamentTag(p: Place): string {
  const t = testamentsOf(p);
  return t.length === 2 ? 'Old and New Testaments' : t[0] === 'ot' ? 'Old Testament' : 'New Testament';
}

/** The journeys of a testament to pick from, under their headings. The `ticked` ones carry a tick. */
export function journeyRows(t: TestamentChoice, ticked: (j: Journey) => boolean, onPick: (j: Journey) => void): HTMLElement[] {
  const list = journeysFor(t);
  return GROUP_ORDER.flatMap((g) => {
    const here = list.filter((j) => j.group === g);
    if (!here.length) return [];
    return [
      h('h2', { class: 'journey-group' }, GROUP_NAME[g]),
      ...here.map((j) => {
        const row = h(
          'button',
          { class: `journey-row ${ticked(j) ? 'done' : ''}`, type: 'button' },
          picture(`journeys/${j.id}`, 'journey-row-map'),
          h('span', { class: 'journey-row-text' }, h('b', null, j.title), h('span', null, `${j.who} · ${j.stops.length} stops · ${j.ref}`)),
          h('span', { class: 'journey-row-mark', 'aria-hidden': 'true' }, ticked(j) ? '✓' : '›'),
        );
        onTap(row, () => {
          sfx.tap();
          onPick(j);
        });
        return row;
      }),
    ];
  });
}

/** The journeys that pass through a place. */
export function journeysThrough(p: Place, t: TestamentChoice): string[] {
  return JOURNEYS.filter((j) => (t === 'both' || j.t === t) && stopsOf(j).some((s) => s.place?.id === p.id)).map((j) => j.id);
}

/** A place, all it is known for, in a sheet. */
export function placeSheet(p: Place, t: TestamentChoice, opts: { collected?: boolean } = {}): void {
  const facts = factsFor(p, t);
  const shown = facts.length ? facts : p.facts;
  const note = siteNote(p);
  const through = journeysThrough(p, 'both');
  let close = () => {};
  const body = h(
    'div',
    { class: 'place-card' },
    h('div', { class: 'place-card-meta' }, `${KIND_NAME[p.kind]} · ${whereLine(p)}`),
    p.aka ? h('div', { class: 'place-card-aka' }, `Also called ${p.aka}`) : null,
    h('div', { class: 'place-card-tag' }, testamentTag(p), opts.collected ? ' · ✓ Collected' : ''),
    h(
      'ul',
      { class: 'place-facts' },
      ...shown.map((f) => h('li', null, h('span', { class: 'fact-text' }, factText(f.text)), h('span', { class: 'fact-ref' }, f.ref))),
    ),
    note ? h('p', { class: 'place-note' }, note) : null,
    through.length
      ? h(
          'div',
          { class: 'place-journeys' },
          h('h3', null, 'Journeys through here'),
          ...through.map((id) => {
            const j = JOURNEYS.find((x) => x.id === id)!;
            const b = h('button', { class: 'journey-chip', type: 'button' }, j.title);
            b.addEventListener('click', () => {
              sfx.tap();
              close();
              app.go('journey', { id });
            });
            return b;
          }),
        )
      : null,
  );
  close = sheet(body, { title: p.name, class: 'place-sheet' });
}
