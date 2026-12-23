// Lands of Milk and Honey: setting up a quiz.
import { store } from '../../core/store';
import { app, type Screen } from '../../ui/app';
import { button, segmented, toggle } from '../../ui/components';
import { h } from '../../ui/dom';
import { REGION_BY_ID } from '../places';
import { kindsFor, poolCounts, regionsFor } from '../quiz';
import type { BiblePrefs, BLength, BLevel, BMode, BRegionChoice, BTimer } from '../types';
import { MODES, needPlayer, prefsOf, savePrefs, testamentSwitch, topbar } from './common';

export function setupScreen(params: { mode: BMode }): Screen {
  const player = needPlayer();
  if (!player) return { el: h('div') };
  const info = MODES.find((m) => m.mode === params.mode) ?? MODES[0];
  const prefs: BiblePrefs = { ...prefsOf(player), mode: info.mode };

  const section = (title: string, control: HTMLElement, cls = '') => h('section', { class: `setup-section ${cls}` }, h('h2', { class: 'setup-h' }, title), control);
  const count = h('p', { class: 'setup-note' });
  const regionSlot = h('div', { class: 'region-slot' });
  let refresh = () => {};

  const level = segmented<BLevel>(
    [
      { value: 'easy', label: 'Easy', sub: 'Best-known places' },
      { value: 'medium', label: 'Medium', sub: 'More places' },
      { value: 'hard', label: 'Hard', sub: 'Every place' },
    ],
    prefs.level,
    (v) => {
      prefs.level = v;
      refresh();
    },
    { class: 'seg-cards', name: 'Level' },
  );

  const testament = testamentSwitch(prefs.testament, (t) => {
    prefs.testament = t;
    if (prefs.region !== 'all' && !regionsFor(t).includes(prefs.region)) prefs.region = 'all';
    renderRegions();
    refresh();
  });

  const renderRegions = () => {
    const options: { value: BRegionChoice; label: string }[] = [{ value: 'all', label: 'Everywhere' }, ...regionsFor(prefs.testament).map((r) => ({ value: r as BRegionChoice, label: REGION_BY_ID.get(r)!.name }))];
    regionSlot.replaceChildren(
      segmented<BRegionChoice>(options, prefs.region, (v) => {
        prefs.region = v;
        refresh();
      }, { class: 'seg-wrap', name: 'Where' }),
    );
  };
  renderRegions();
  // A journey crosses the whole map, so the Journey Quiz is always played everywhere.
  const regionSection = section('Where', regionSlot);
  if (prefs.mode === 'journey') {
    prefs.region = 'all';
    regionSection.classList.add('hidden');
  }

  const length = segmented<BLength>(
    [
      { value: 10, label: '10', sub: 'questions' },
      { value: 20, label: '20', sub: 'questions' },
      { value: 30, label: '30', sub: 'questions' },
      { value: 'survival', label: 'Survival', sub: '3 lives' },
    ],
    prefs.length,
    (v) => (prefs.length = v),
    { name: 'Game length' },
  );
  const timer = segmented<BTimer>(
    [
      { value: 0, label: 'Off' },
      { value: 90, label: '90s' },
      { value: 60, label: '60s' },
      { value: 30, label: '30s' },
    ],
    prefs.timer,
    (v) => (prefs.timer = v),
    { name: 'Timer' },
  );
  const facts = h('div', { class: 'setup-toggle' }, toggle('Show what happened there', store.settings.showFacts, (v) => store.updateSettings({ showFacts: v }), 'After each answer, with the chapter and verse'));
  const refs = h('div', { class: 'setup-toggle' }, toggle('Show the scripture', store.settings.showRefs, (v) => store.updateSettings({ showRefs: v }), 'A verse below the choices, while you answer'));

  refresh = () => {
    const n = poolCounts(prefs);
    const kinds = kindsFor(prefs);
    const parts: string[] = [];
    if (kinds.includes('place') || kinds.includes('finder')) parts.push(`${kinds.includes('place') ? n.places : n.finder} places`);
    if (kinds.includes('story')) parts.push(`${n.stories} stories`);
    if (kinds.includes('journey')) parts.push(`${n.journeys} journeys`);
    const note = prefs.mode === 'mix' && prefs.region !== 'all' ? ' Journeys are left out when the game keeps to one part of the map.' : '';
    count.textContent = `${parts.join(', ')} at this level.${note}${prefs.level !== 'hard' ? ' More are added if a long game needs them.' : ''}`;
  };
  refresh();

  const go = button('Start', () => {
    savePrefs(player, { ...prefs, mode: info.mode });
    app.go('game', { prefs: { ...prefs } }, { replace: true });
  }, { class: 'btn-primary btn-big btn-go', icon: '▶', sound: 'pop' });

  const el = h(
    'div',
    null,
    topbar(`${info.icon} ${info.title}`),
    h(
      'div',
      { class: 'scroll setup' },
      h('p', { class: 'setup-lead' }, info.sub),
      section('Difficulty', level),
      section('Testament', testament),
      h('div', { class: 'setup-go' }, go),
      regionSection,
      section('Length', length),
      section('Timer', timer),
      facts,
      refs,
      count,
    ),
  );
  return { el, captions: 'none' };
}
