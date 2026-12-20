// Footprints in the Scriptures: the scoreboards, one for each game, level, length and testament.
import { store } from '../../core/store';
import type { Screen } from '../../ui/app';
import { avatarBadge, segmented, stars } from '../../ui/components';
import { formatNumber, h } from '../../ui/dom';
import { bibleBoard } from '../progress';
import { REGION_BY_ID } from '../places';
import type { BiblePrefs, BLength, BLevel, BMode, TestamentChoice } from '../types';
import { MODES, prefsOf, testamentSwitch, topbar } from './common';

export function scoresScreen(params: { prefs?: BiblePrefs }): Screen {
  const p = store.player;
  const start = params.prefs ?? (p ? prefsOf(p) : undefined);
  let mode: BMode = start?.mode ?? 'place';
  let level: BLevel = start?.level ?? 'easy';
  let length: BLength = start?.length ?? 10;
  let testament: TestamentChoice = start?.testament ?? 'both';
  const list = h('div', { class: 'score-list' });

  const render = () => {
    list.replaceChildren();
    const rows = bibleBoard({ mode, level, length, testament }).slice(0, 10);
    if (!rows.length) {
      list.appendChild(h('div', { class: 'empty' }, h('div', { class: 'empty-icon' }, '🏆'), 'No scores here yet.'));
      return;
    }
    rows.forEach((s, i) => {
      const d = new Date(s.date);
      const extra = [s.timer ? `${s.timer}s timer` : '', s.region !== 'all' ? REGION_BY_ID.get(s.region)?.name ?? '' : ''].filter(Boolean).join(' · ');
      list.appendChild(
        h(
          'div',
          { class: `score-row ${p && s.playerId === p.id ? 'mine' : ''}`, style: { '--i': String(i) } as Partial<CSSStyleDeclaration> },
          h('span', { class: 'score-rank' }, ['🥇', '🥈', '🥉'][i] ?? `${i + 1}`),
          avatarBadge(s.avatar, s.color, 'sm', s.name),
          h('div', { class: 'score-who' }, h('div', { class: 'score-name' }, s.name), h('div', { class: 'score-extra' }, `${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}${extra ? ` · ${extra}` : ''}`)),
          h('div', { class: 'score-right' }, h('div', { class: 'score-points' }, formatNumber(s.score)), stars(s.stars)),
        ),
      );
    });
  };

  const modeSeg = segmented<BMode>(MODES.map((m) => ({ value: m.mode, label: m.title.replace(' Quiz', '').replace('Find the Place', 'Find') })), mode, (v) => {
    mode = v;
    render();
  }, { name: 'Game', class: 'seg-wrap' });
  const levelSeg = segmented<BLevel>([{ value: 'easy', label: 'Easy' }, { value: 'medium', label: 'Medium' }, { value: 'hard', label: 'Hard' }], level, (v) => {
    level = v;
    render();
  }, { name: 'Level' });
  const lengthSeg = segmented<BLength>([{ value: 10, label: '10' }, { value: 20, label: '20' }, { value: 30, label: '30' }, { value: 'survival', label: 'Survival' }], length, (v) => {
    length = v;
    render();
  }, { name: 'Length' });
  const tSeg = testamentSwitch(testament, (t) => {
    testament = t;
    render();
  });
  render();

  const el = h('div', null, topbar('🏆 Scores'), h('div', { class: 'scroll scores' }, h('div', { class: 'filters' }, modeSeg, levelSeg, lengthSeg, tSeg), list));
  return { el, captions: 'none' };
}
