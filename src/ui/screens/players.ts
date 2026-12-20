import { ICONS } from '../icons';
import { phrase } from '../../audio/lines';
import { narrator } from '../../audio/voice';
import { sfx } from '../../audio/sfx';
import { MODERN } from '../../core/entities';
import { store, type Player } from '../../core/store';
import { app, type Screen } from '../app';
import { avatarBadge, button, iconButton, sheet } from '../components';
import { h, onTap, replay } from '../dom';
import { Mascot } from '../mascot';
import { AVATARS } from '../../community/names';
import { bible, ed, grownUp } from '../../core/edition';
import { editionInfo } from '../../core/bridge';

export { AVATARS };
export const COLORS = ['#ff5d8f', '#ffb703', '#33c6b8', '#4cc9f0', '#a06cd5', '#ff8a3d', '#7bd389', '#5b7cfa'];

/** Sheet for creating or editing a player. */
export function playerSheet(existing: Player | null, onDone: (p: Player) => void): void {
  let avatar = existing?.avatar ?? AVATARS[Math.floor(Math.random() * AVATARS.length)];
  let color = existing?.color ?? COLORS[store.data.players.length % COLORS.length];
  const preview = h('div', { class: 'player-preview' });
  const input = h('input', {
    class: 'name-input',
    type: 'text',
    maxlength: '14',
    placeholder: 'Your name',
    autocomplete: 'off',
    autocapitalize: 'words',
    enterkeyhint: 'done',
    'aria-label': 'Your name',
  }) as HTMLInputElement;
  input.value = existing?.name ?? '';
  // The grown-up edition's picture is the first letter of the name, so it follows the typing.
  if (grownUp()) input.addEventListener('input', () => renderPreview());
  const renderPreview = () => {
    preview.replaceChildren(avatarBadge(avatar, color, 'lg', input.value));
  };
  const avatarGrid = h('div', { class: 'avatar-grid', role: 'radiogroup', 'aria-label': 'Pick a buddy' });
  for (const a of AVATARS) {
    const b = h('button', { class: `avatar-pick ${a === avatar ? 'on' : ''}`, type: 'button', 'aria-label': `Buddy ${a}` }, a);
    onTap(b, () => {
      sfx.select();
      avatar = a;
      avatarGrid.querySelectorAll('.avatar-pick').forEach((x) => x.classList.remove('on'));
      b.classList.add('on');
      replay(b, 'hop');
      renderPreview();
    });
    avatarGrid.appendChild(b);
  }
  const colorRow = h('div', { class: 'color-row', role: 'radiogroup', 'aria-label': 'Pick a colour' });
  for (const c of COLORS) {
    const b = h('button', { class: `color-pick ${c === color ? 'on' : ''}`, type: 'button', style: { background: c }, 'aria-label': `Colour ${c}` });
    onTap(b, () => {
      sfx.select();
      color = c;
      colorRow.querySelectorAll('.color-pick').forEach((x) => x.classList.remove('on'));
      b.classList.add('on');
      renderPreview();
    });
    colorRow.appendChild(b);
  }
  renderPreview();
  let close = () => {};
  const save = () => {
    const name = input.value.trim() || 'Explorer';
    let p: Player;
    if (existing) {
      store.updatePlayer(existing.id, { name, avatar, color });
      p = store.data.players.find((x) => x.id === existing.id)!;
    } else {
      p = store.addPlayer(name, avatar, color);
    }
    close();
    onDone(p);
  };
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') input.blur();
  });
  const body = h(
    'div',
    { class: 'player-form' },
    h('div', { class: 'player-form-top' }, preview, input),
    h('h3', null, 'Pick a buddy'),
    avatarGrid,
    h('h3', null, 'Pick a colour'),
    colorRow,
    button(existing ? 'Save' : "Let's go!", save, { class: 'btn-primary btn-big', icon: existing ? '✅' : '🎈', sound: 'pop' }),
  );
  close = sheet(body, { title: existing ? 'Edit explorer' : 'New explorer' });
  if (!existing) setTimeout(() => input.focus(), 350);
}

export function playersScreen(params: { add?: boolean }): Screen {
  const list = h('div', { class: 'player-grid' });
  const mascot = new Mascot('sm', 'wave');
  // Footprints in the Scriptures counts places collected; the countries game counts passport stamps.
  const total = bible() ? editionInfo.placeTotal : MODERN.length;

  const choose = (p: Player) => {
    store.setActive(p.id);
    app.clearHistory();
    app.go('home', { greet: true });
  };

  const render = () => {
    list.replaceChildren();
    for (const p of store.data.players) {
      const stamps = Object.keys(p.stats.stamps).filter((c) => !c.startsWith('H-')).length;
      const card = h(
        'div',
        { class: 'player-card', style: { '--pc': p.color } as Partial<CSSStyleDeclaration> },
        avatarBadge(p.avatar, p.color, 'lg', p.name),
        h('div', { class: 'player-name' }, p.name),
        h('div', { class: 'player-meta' }, `${bible() ? '📍' : '🛂'} ${stamps}/${total}`),
      );
      card.setAttribute('role', 'button');
      card.setAttribute('aria-label', `Play as ${p.name}`);
      card.tabIndex = 0;
      onTap(card, () => {
        sfx.pop();
        choose(p);
      });
      const edit = iconButton(ICONS.edit, `Edit ${p.name}`, () => playerSheet(p, render), 'player-edit');
      edit.addEventListener('pointerdown', (e) => e.stopPropagation());
      edit.addEventListener('pointerup', (e) => e.stopPropagation());
      edit.addEventListener('click', (e) => e.stopPropagation());
      card.appendChild(edit);
      list.appendChild(card);
    }
    const add = h('div', { class: 'player-card add', role: 'button', 'aria-label': ed('Add a new explorer', 'Add a player'), tabIndex: 0 }, h('div', { class: 'add-plus' }, '+'), h('div', { class: 'player-name' }, 'New explorer'));
    onTap(add, () => {
      sfx.tap();
      void narrator.say(phrase('newPlayer'));
      playerSheet(null, choose);
    });
    list.appendChild(add);
  };
  render();

  const el = h(
    'div',
    null,
    h('div', { class: 'sky' }, h('div', { class: 'cloud c1' }), h('div', { class: 'cloud c2' })),
    h(
      'header',
      { class: 'topbar' },
      h('div', { class: 'spacer' }),
      iconButton(ICONS.gear, 'Settings', () => app.go('settings')),
    ),
    h('div', { class: 'players-head' }, mascot.el, h('h1', { class: 'title' }, "Who's exploring today?")),
    list,
  );

  let autoSheet = 0;
  return {
    el,
    captions: 'bottom',
    enter() {
      if (params.add && store.data.players.length === 0) {
        autoSheet = window.setTimeout(() => {
          if (!document.querySelector('.sheet-backdrop')) playerSheet(null, choose);
        }, 450);
      }
    },
    leave() {
      window.clearTimeout(autoSheet);
    },
  };
}
