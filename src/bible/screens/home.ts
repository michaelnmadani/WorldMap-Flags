// Footprints in the Scriptures: the home screen. The testament switch here sets every game,
// Explore, the journeys and the places list.
import { sfx } from '../../audio/sfx';
import { store } from '../../core/store';
import { app, type Screen } from '../../ui/app';
import { avatarBadge, iconButton } from '../../ui/components';
import { formatNumber, h, onTap } from '../../ui/dom';
import { ICONS } from '../../ui/icons';
import { picture } from '../../ui/picture';
import { AWARDS } from '../awards';
import { journeysFor } from '../journeys';
import { PLACES, TESTAMENT_NAME } from '../places';
import { MODES, needPlayer, prefsOf, savePrefs, testamentSwitch } from './common';

export function homeScreen(): Screen {
  const player = needPlayer();
  if (!player) return { el: h('div') };
  const prefs = prefsOf(player);
  const collected = Object.keys(player.stats.stamps).filter((id) => PLACES.some((p) => p.id === id)).length;
  const awards = AWARDS.filter((a) => player.stickers[a.id]).length;

  const soundBtn = iconButton(store.settings.sfx || store.settings.music ? ICONS.speaker : ICONS.mute, 'Sound', () => {
    const on = !(store.settings.sfx || store.settings.music);
    // Off is everything off; music only comes on when asked for in Settings.
    store.updateSettings(on ? { sfx: true } : { sfx: false, music: false });
    soundBtn.querySelector('.btn-icon')!.innerHTML = on ? ICONS.speaker : ICONS.mute;
    soundBtn.setAttribute('aria-pressed', String(on));
  });
  soundBtn.setAttribute('aria-pressed', String(store.settings.sfx || store.settings.music));
  const who = h('button', { class: 'player-chip', type: 'button', 'aria-label': `${player.name}: change player` }, avatarBadge(player.avatar, player.color, 'sm', player.name), h('span', null, player.name));
  onTap(who, () => {
    sfx.back();
    app.go('players');
  });

  const journeysSub = h('span', null);
  const showJourneys = () => {
    const t = prefsOf(player).testament;
    journeysSub.textContent = `${journeysFor(t).length} journeys · ${TESTAMENT_NAME[t]}`;
  };
  showJourneys();

  const journeysTile = h(
    'button',
    { class: 'home-link journeys-tile', type: 'button' },
    picture('journeys', 'mode-art'),
    h('span', { class: 'mini-icon', 'aria-hidden': 'true' }, '🚶'),
    h('span', { class: 'home-link-text' }, h('b', null, 'Journeys'), journeysSub),
    h('span', { class: 'tile-chevron', 'aria-hidden': 'true' }, '›'),
  );
  onTap(journeysTile, () => {
    sfx.tap();
    app.go('journeys');
  });

  const tiles = h('div', { class: 'mode-grid' });
  for (const m of MODES) {
    const best = Math.max(0, ...(store.data.bibleScores ?? []).filter((x) => x.playerId === player.id && x.mode === m.mode).map((x) => x.score));
    const t = h(
      'button',
      { class: `mode-tile ${m.mode === 'mix' ? 'mode-wide' : ''}`, type: 'button' },
      picture(m.mode, 'mode-art', m.icon),
      h('span', { class: 'mode-title' }, m.title),
      h('span', { class: 'mode-sub' }, m.sub),
      best > 0 ? h('span', { class: 'mode-best' }, `Best ${formatNumber(best)}`) : null,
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

  const el = h(
    'div',
    null,
    h('header', { class: 'topbar' }, who, h('div', { class: 'spacer' }), soundBtn, iconButton(ICONS.gear, 'Settings', () => app.go('settings'))),
    h(
      'div',
      { class: 'scroll home-scroll' },
      h('div', { class: 'home-hello' }, h('h1', { class: 'title' }, `Welcome, ${player.name}`), h('p', { class: 'subtitle' }, 'Choose a quiz, or follow a journey')),
      testamentSwitch(prefs.testament, (t) => {
        savePrefs(player, { testament: t, region: 'all' });
        showJourneys();
      }, 'home-testament'),
      journeysTile,
      tiles,
      h(
        'div',
        { class: 'mini-grid' },
        small('🗺', 'Explore', '', () => app.go('explore')),
        small('📍', 'Places', `${collected}/${PLACES.length}`, () => app.go('passport')),
        small('🏆', 'Scores', '', () => app.go('scores')),
        small('⭐', 'Awards', `${awards}/${AWARDS.length}`, () => app.go('stickers')),
      ),
    ),
  );
  return { el, captions: 'none' };
}
