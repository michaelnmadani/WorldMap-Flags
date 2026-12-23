import { canSignIn } from '../../community/api';
import { communityShown } from '../../community/config';
import { isApp } from '../../core/platform';
import { freeClockLeft, hasPass } from '../../core/pass';
import { ICONS } from '../icons';
import { phrase } from '../../audio/lines';
import { narrator } from '../../audio/voice';
import { sfx } from '../../audio/sfx';
import { MODERN } from '../../core/entities';
import { STICKERS } from '../../core/achievements';
import { store, type Mode } from '../../core/store';
import { app, type Screen } from '../app';
import { avatarBadge, iconButton } from '../components';
import { formatNumber, h, onTap } from '../dom';
import { Mascot } from '../mascot';
import { nickname } from '../../community/names';
import { ed } from '../../core/edition';
import { picture } from '../picture';

export const MODES: { mode: Mode; icon: string; title: string; sub: string; color: string }[] = [
  { mode: 'map', icon: '🌍', title: 'Map Quiz', sub: 'Which one is glowing?', color: '#0f9a8b' },
  { mode: 'flag', icon: '🚩', title: 'Flag Quiz', sub: 'Whose flag is this?', color: '#f0457c' },
  { mode: 'finder', icon: '🔍', title: 'Flag Finder', sub: 'Tap the right flag!', color: '#e8590c' },
  { mode: 'mix', icon: '🎲', title: 'Mix It Up', sub: 'A bit of everything!', color: '#a06cd5' },
];

/** The grown-up edition says what each game asks, rather than asking it. */
const GROWN_SUB: Partial<Record<Mode, string>> = { map: 'Name the highlighted country', flag: 'Name the country from its flag' };

export function homeScreen(params: { greet?: boolean }): Screen {
  const player = store.player;
  if (!player) {
    queueMicrotask(() => app.go('players', {}, { replace: true }));
    return { el: h('div') };
  }
  const mascot = new Mascot('md');
  let dozeTimer = 0;
  let wake: (() => void) | null = null;
  const stamps = Object.keys(player.stats.stamps).filter((c) => !c.startsWith('H-')).length;
  const stickerCount = Object.keys(player.stickers).length;

  const soundBtn = iconButton(store.settings.sfx || store.settings.music ? ICONS.speaker : ICONS.mute, 'Sound', () => {
    const on = !(store.settings.sfx || store.settings.music);
    store.updateSettings({ sfx: on, music: on });
    soundBtn.querySelector('.btn-icon')!.innerHTML = on ? ICONS.speaker : ICONS.mute;
    soundBtn.setAttribute('aria-pressed', String(on));
  });
  soundBtn.setAttribute('aria-pressed', String(store.settings.sfx || store.settings.music));

  const who = h('button', { class: 'player-chip', type: 'button', 'aria-label': `${player.name}: change player` }, avatarBadge(player.avatar, player.color, 'sm', player.name), h('span', null, player.name));
  onTap(who, () => {
    sfx.back();
    app.go('players');
  });

  const tiles = h('div', { class: 'mode-grid' });
  for (const m of MODES) {
    const best = Math.max(0, ...store.data.scores.filter((x) => x.playerId === player.id && x.mode === m.mode && (!x.advanced || x.advanced === 'continent')).map((x) => x.score));
    const t = h(
      'button',
      { class: 'mode-tile', type: 'button', style: { '--tile': m.color } as Partial<CSSStyleDeclaration> },
      picture(m.mode, 'mode-art', m.icon),
      h('span', { class: 'mode-title' }, m.title),
      h('span', { class: 'mode-sub' }, ed(m.sub, GROWN_SUB[m.mode] ?? m.sub)),
      best > 0 ? h('span', { class: 'mode-best' }, `⭐ Best ${formatNumber(best)}`) : null,
    );
    onTap(t, () => {
      sfx.pop();
      app.go('setup', { mode: m.mode });
    });
    tiles.appendChild(t);
  }

  const small = (icon: string, label: string, badge: string, go: () => void) => {
    const b = h('button', { class: 'mini-tile', type: 'button' }, h('span', { class: 'mini-icon', 'aria-hidden': 'true' }, icon), h('span', { class: 'mini-label' }, label), badge ? h('span', { class: 'mini-badge' }, badge) : null);
    onTap(b, () => {
      sfx.tap();
      go();
    });
    return b;
  };

  const advancedBtn = h(
    'button',
    { class: 'home-link advanced-tile', type: 'button' },
    h('span', { class: 'mini-icon', 'aria-hidden': 'true' }, '🎯'),
    h('span', { class: 'home-link-text' }, h('b', null, 'Challenges'), h('span', null, hasPass() || !freeClockLeft(player) ? 'Beat the Clock and Pin Drop' : '🎁 A free Beat the Clock round today')),
    h('span', { class: 'tile-chevron', 'aria-hidden': 'true' }, '›'),
  );
  onTap(advancedBtn, () => {
    sfx.tap();
    app.go('advanced');
  });

  const communityBtn = h(
    'button',
    { class: 'home-link community-tile', type: 'button' },
    h('span', { class: 'mini-icon', 'aria-hidden': 'true' }, '🌐'),
    h('span', { class: 'home-link-text' }, h('b', null, 'Community'), h('span', null, player.cloud && canSignIn() ? `You are ${nickname(player.cloud)}` : isApp() ? 'World scoreboard and clubs' : 'World scoreboard')),
    h('span', { class: 'tile-chevron', 'aria-hidden': 'true' }, '›'),
  );
  onTap(communityBtn, () => {
    sfx.tap();
    app.go('community');
  });

  const el = h(
    'div',
    null,
    h('div', { class: 'sky' }, h('div', { class: 'cloud c1' }), h('div', { class: 'cloud c3' })),
    h('header', { class: 'topbar' }, who, h('div', { class: 'spacer' }), soundBtn, iconButton(ICONS.gear, 'Settings', () => app.go('settings'))),
    h(
      'div',
      { class: 'home-hero' },
      mascot.el,
      h('div', { class: 'home-hello' }, h('h1', { class: 'title' }, ed(`Hi, ${player.name}!`, `Welcome, ${player.name}`)), h('p', { class: 'subtitle' }, 'Where shall we fly today?')),
    ),
    tiles,
    h(
      'div',
      { class: 'mini-grid' },
      small('🗺️', 'Explore', '', () => app.go('explore')),
      small('🛂', 'Passport', `${stamps}/${MODERN.length}`, () => app.go('passport')),
      small('🏆', 'Scores', '', () => app.go('scores')),
      small('⭐', 'Stickers', `${stickerCount}/${STICKERS.length}`, () => app.go('stickers')),
    ),
    // The community is switched off for now (see communityShown), so Challenges takes the whole row.
    communityShown() ? h('div', { class: 'home-row' }, advancedBtn, communityBtn) : advancedBtn,
  );

  return {
    el,
    captions: 'top',
    enter() {
      if (params.greet) {
        mascot.setMood('wave', 2600);
        void narrator.say(phrase(player.stats.games > 0 ? 'hello' : 'choose'));
      }
      // Left alone for a while, Poppy dozes off; any tap wakes her with a wave.
      const doze = () => {
        window.clearTimeout(dozeTimer);
        dozeTimer = window.setTimeout(() => mascot.setMood('sleep'), 45_000);
      };
      wake = () => {
        if (mascot.el.classList.contains('mood-sleep')) mascot.setMood('wave', 1800);
        doze();
      };
      el.addEventListener('pointerdown', wake);
      doze();
    },
    leave() {
      window.clearTimeout(dozeTimer);
      if (wake) el.removeEventListener('pointerdown', wake);
    },
  };
}
