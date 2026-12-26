import { ICONS } from '../icons';
import { phrase } from '../../audio/lines';
import { narrator } from '../../audio/voice';
import { boardFor, boardScores, clockLength, isChallenge, isClockLength, store, type BoardLength, type Challenge, type GamePrefs, type Level, type Mode } from '../../core/store';
import { app, type Screen } from '../app';
import { avatarBadge, iconButton, segmented, stars } from '../components';
import { formatNumber, h } from '../dom';
import { ed } from '../../core/edition';

const ERA_ICON = { today: '🌍', history: '🏰', both: '✨' } as const;

export function scoresScreen(params: { prefs?: GamePrefs }): Screen {
  const p = store.player;
  const start = params.prefs ?? p?.prefs;
  // The challenges have boards of their own, next to the four everyday games.
  let mode: Mode | Challenge = isChallenge(start?.advanced) ? start.advanced : start?.mode ?? 'map';
  let level: Level = start?.level ?? 'easy';
  // Beat the Clock boards are picked as a length: 1, 3 or 5 minutes (always Hard).
  let length: BoardLength = start?.advanced === 'clock' ? clockLength(start.minutes ?? 1) : start?.length ?? 10;
  const list = h('div', { class: 'score-list' });
  const levelWrap = h('div', { class: 'filter-wrap' });

  const render = () => {
    const clock = isClockLength(length);
    levelWrap.classList.toggle('hidden', clock);
    list.replaceChildren();
    if (clock && mode !== 'map' && mode !== 'flag') {
      list.appendChild(h('div', { class: 'empty' }, h('div', { class: 'empty-icon' }, '⏱️'), 'Beat the Clock is played with Maps and Flags.'));
      return;
    }
    const rows = boardScores(store.data.scores, boardFor(mode, level, length)).slice(0, 10);
    if (!rows.length) {
      list.appendChild(h('div', { class: 'empty' }, h('div', { class: 'empty-icon' }, ed('🎈', '🏆')), 'No scores here yet. Be the first!'));
      return;
    }
    rows.forEach((s, i) => {
      // Rows slide in one after another.
      const delay = { '--i': String(i) } as Partial<CSSStyleDeclaration>;
      const medal = ['🥇', '🥈', '🥉'][i] ?? `${i + 1}`;
      const d = new Date(s.date);
      const where = s.advanced === 'continent' ? `🎓 All of ${s.region}` : s.advanced === 'clock' ? '' : s.region !== 'world' ? s.region : '';
      const extra = [ERA_ICON[s.era], s.timer ? `⏱️${s.timer}s` : '', where, s.spin ? '🔄' : ''].filter(Boolean).join(' ');
      list.appendChild(
        h(
          'div',
          { class: `score-row ${p && s.playerId === p.id ? 'mine' : ''}`, style: delay },
          h('span', { class: 'score-rank' }, medal),
          avatarBadge(s.avatar, s.color, 'sm', s.name),
          h(
            'div',
            { class: 'score-who' },
            h('div', { class: 'score-name' }, s.name),
            h('div', { class: 'score-extra' }, `${d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} ${extra}`),
          ),
          h('div', { class: 'score-right' }, h('div', { class: 'score-points' }, formatNumber(s.score)), stars(s.stars)),
        ),
      );
    });
  };

  const modeSeg = segmented<Mode | Challenge>(
    [
      { value: 'map', label: 'Maps', icon: '🌍' },
      { value: 'flag', label: 'Flags', icon: '🚩' },
      { value: 'finder', label: 'Finder', icon: '🔍' },
      { value: 'mix', label: ed('Mix', 'Mixed'), icon: '🎲' },
      { value: 'pin', label: 'Pin', icon: '📍' },
      { value: 'colours', label: 'Colours', icon: '🎨' },
      { value: 'neighbours', label: 'Neighbours', icon: '🏘️' },
    ],
    mode,
    (v) => {
      mode = v;
      render();
    },
    { name: 'Game', class: 'seg-wrap seg-games' },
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
  levelWrap.appendChild(levelSeg);
  const lengthSeg = segmented<BoardLength>(
    [
      { value: 10, label: '10' },
      { value: 20, label: '20' },
      { value: 30, label: '30' },
      { value: 'survival', label: '❤️ Survival' },
      { value: '1m', label: '⏱️ 1 min' },
      { value: '3m', label: '⏱️ 3 min' },
      { value: '5m', label: '⏱️ 5 min' },
    ],
    length,
    (v) => {
      length = v;
      render();
    },
    { name: 'Length', class: 'seg-wrap seg-lengths' },
  );
  render();

  const el = h(
    'div',
    null,
    h('header', { class: 'topbar' }, iconButton(ICONS.back, 'Back', () => app.back()), h('h1', { class: 'topbar-title' }, '🏆 High Scores'), h('div', { class: 'spacer' })),
    h('div', { class: 'scroll scores' }, h('div', { class: 'filters' }, modeSeg, levelWrap, lengthSeg), list),
  );
  return {
    el,
    captions: 'bottom',
    enter() {
      void narrator.say(phrase('trophies'));
    },
  };
}
