import { ICONS } from '../icons';
import { phrase } from '../../audio/lines';
import { narrator } from '../../audio/voice';
import { boardScores, store, type GamePrefs, type Length, type Level, type Mode } from '../../core/store';
import { app, type Screen } from '../app';
import { avatarBadge, iconButton, segmented, stars } from '../components';
import { formatNumber, h } from '../dom';

const ERA_ICON = { today: '🌍', history: '🏰', both: '✨' } as const;

export function scoresScreen(params: { prefs?: GamePrefs }): Screen {
  const p = store.player;
  const start = params.prefs ?? p?.prefs;
  // Pin Drop has boards of its own, next to the four everyday games.
  let mode: Mode | 'pin' = start?.advanced === 'pin' ? 'pin' : start?.mode ?? 'map';
  let level: Level = start?.level ?? 'easy';
  let length: Length = start?.length ?? 10;
  const list = h('div', { class: 'score-list' });

  const render = () => {
    const board = mode === 'pin' ? { mode: 'map' as Mode, advanced: 'pin' as const, level, length } : { mode, level, length };
    const rows = boardScores(store.data.scores, board).slice(0, 10);
    list.replaceChildren();
    if (!rows.length) {
      list.appendChild(h('div', { class: 'empty' }, h('div', { class: 'empty-icon' }, '🎈'), 'No scores here yet. Be the first!'));
      return;
    }
    rows.forEach((s, i) => {
      const medal = ['🥇', '🥈', '🥉'][i] ?? `${i + 1}`;
      const d = new Date(s.date);
      const where = s.advanced === 'continent' ? `🎓 All of ${s.region}` : s.region !== 'world' ? s.region : '';
      const extra = [ERA_ICON[s.era], s.timer ? `⏱️${s.timer}s` : '', where, s.spin ? '🔄' : ''].filter(Boolean).join(' ');
      list.appendChild(
        h(
          'div',
          { class: `score-row ${p && s.playerId === p.id ? 'mine' : ''}` },
          h('span', { class: 'score-rank' }, medal),
          avatarBadge(s.avatar, s.color, 'sm'),
          h(
            'div',
            { class: 'score-who' },
            h('div', { class: 'score-name' }, s.name),
            h('div', { class: 'score-extra' }, `${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} ${extra}`),
          ),
          h('div', { class: 'score-right' }, h('div', { class: 'score-points' }, formatNumber(s.score)), stars(s.stars)),
        ),
      );
    });
  };

  const modeSeg = segmented<Mode | 'pin'>(
    [
      { value: 'map', label: 'Maps', icon: '🌍' },
      { value: 'flag', label: 'Flags', icon: '🚩' },
      { value: 'finder', label: 'Finder', icon: '🔍' },
      { value: 'mix', label: 'Mix', icon: '🎲' },
      { value: 'pin', label: 'Pin', icon: '📍' },
    ],
    mode,
    (v) => {
      mode = v;
      render();
    },
    { name: 'Game' },
  );
  const levelSeg = segmented<Level>(
    [
      { value: 'easy', label: 'Easy', icon: '🐣' },
      { value: 'medium', label: 'Medium', icon: '🦊' },
      { value: 'hard', label: 'Hard', icon: '🦅' },
    ],
    level,
    (v) => {
      level = v;
      render();
    },
    { name: 'Level' },
  );
  const lengthSeg = segmented<Length>(
    [
      { value: 10, label: '10' },
      { value: 20, label: '20' },
      { value: 30, label: '30' },
      { value: 'survival', label: '❤️ Survival' },
    ],
    length,
    (v) => {
      length = v;
      render();
    },
    { name: 'Length' },
  );
  render();

  const el = h(
    'div',
    null,
    h('header', { class: 'topbar' }, iconButton(ICONS.back, 'Back', () => app.back()), h('h1', { class: 'topbar-title' }, '🏆 High Scores'), h('div', { class: 'spacer' })),
    h('div', { class: 'scroll scores' }, h('div', { class: 'filters' }, modeSeg, levelSeg, lengthSeg), list),
  );
  return {
    el,
    captions: 'bottom',
    enter() {
      void narrator.say(phrase('trophies'));
    },
  };
}
