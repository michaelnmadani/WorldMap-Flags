// The Explorer Pass: what it opens, and (in the app) Apple's purchase sheet behind the grown-ups gate.
import { ICONS } from '../icons';
import { sfx } from '../../audio/sfx';
import { buyPass, canBuyPass, hasPass, onPassChange, passPrice, passStore, PASS_PERKS, restorePass, testBuild } from '../../core/pass';
import { isAndroidApp } from '../../core/platform';
import { app, type Screen } from '../app';
import { button, iconButton, parentGate, toast } from '../components';
import { balloons } from '../effects';
import { h } from '../dom';
import { Mascot } from '../mascot';
import { brand } from '../../core/edition';

export function passScreen(): Screen {
  const mascot = new Mascot('md', 'point');
  const body = h('div', { class: 'scroll pass' });
  let busy = false;

  const perks = h(
    'ul',
    { class: 'card pass-perks' },
    ...PASS_PERKS.map((p) =>
      h(
        'li',
        { class: 'pass-perk' },
        h('span', { class: 'pass-perk-icon', 'aria-hidden': 'true' }, p.icon),
        h('span', { class: 'pass-perk-text' }, h('b', null, p.title), h('span', null, p.sub)),
      ),
    ),
  );

  const render = () => {
    const owned = hasPass();
    mascot.setMood(owned ? 'cheer' : 'point');
    const hero = h(
      'div',
      { class: 'pass-hero' },
      mascot.el,
      h(
        'div',
        null,
        h('h2', { class: 'pass-title' }, owned ? 'You have the Explorer Pass!' : 'Explorer Pass'),
        h('p', { class: 'pass-tag' }, owned ? 'Every adventure is open. Thank you!' : 'Open every adventure. Pay once, keep it forever.'),
      ),
    );

    let actions: HTMLElement;
    if (owned) {
      actions = h('div', { class: 'pass-actions' }, button("Let's play!", () => app.go('home', {}, { replace: true }), { class: 'btn-primary btn-big', icon: '🎈', sound: 'pop' }));
    } else if (!canBuyPass()) {
      // The website: the pass is only described. No links out of the game (it is for children).
      actions = h(
        'section',
        { class: 'card pass-web' },
        h('span', { class: 'advanced-tip-icon', 'aria-hidden': 'true' }, '📱'),
        h('p', null, `The Explorer Pass is part of the ${brand().name} app. Every everyday game here on the website stays free.`),
      );
    } else {
      // The price is the shop's to give, in the player's own money: none is shown until it has.
      const label = h('span', null, 'Get the Explorer Pass');
      void passPrice().then((p) => p && (label.textContent = `Get it for ${p}`));
      const buy = button(label, () => {
        if (busy) return;
        parentGate(async () => {
          busy = true;
          buy.disabled = true;
          const r = await buyPass();
          busy = false;
          buy.disabled = false;
          if (r === 'bought') celebrate();
          else if (r === 'pending') toast('Waiting for a grown-up to say yes. It opens as soon as they do.', 4500);
          else if (r === 'failed') toast(`${passStore().name} did not answer. Please try again in a moment.`, 4000);
        });
      }, { class: 'btn-primary btn-big', icon: '⭐', sound: 'pop' });
      const restore = button('Restore purchase', () => {
        if (busy) return;
        parentGate(async () => {
          busy = true;
          restore.disabled = true;
          toast('Looking for your Explorer Pass…', 2500);
          const ok = await restorePass();
          busy = false;
          restore.disabled = false;
          if (ok) celebrate();
          else toast(`No Explorer Pass found for this ${passStore().account}.`, 3500);
        });
      }, { class: 'btn-ghost btn-small', sound: 'select' });
      actions = h(
        'div',
        { class: 'pass-actions' },
        h('p', { class: 'pass-ask' }, '👨‍👩‍👧 Ask a grown-up to help.'),
        buy,
        testBuild() ? h('p', { class: 'pass-note' }, 'This is a test app: the button opens the pass and nothing is charged.') : null,
        // Google Play does not share purchases made inside an app with a family.
        h('p', { class: 'pass-note' }, isAndroidApp() ? 'One payment, no subscription.' : 'One payment, no subscription. Shared with your family through Family Sharing.'),
        restore,
      );
    }

    const free = h(
      'section',
      { class: 'card pass-free' },
      h('h3', null, 'Always free'),
      h('p', null, 'Map Quiz, Flag Quiz, Flag Finder and Mix It Up on every level, countries of today and long ago, every continent, Explore, your Passport and Stickers, and one Beat the Clock round every day.'),
    );
    body.replaceChildren(hero, perks, actions, owned ? '' : free);
  };

  const celebrate = () => {
    sfx.sticker();
    balloons(12);
    render();
  };

  const el = h(
    'div',
    null,
    h(
      'header',
      { class: 'topbar' },
      iconButton(ICONS.back, 'Back', () => app.back()),
      h('h1', { class: 'topbar-title' }, h('span', { 'aria-hidden': 'true' }, '⭐'), ' Explorer Pass'),
      h('div', { class: 'spacer' }),
    ),
    body,
  );
  render();
  let off = () => {};

  return {
    el,
    captions: 'bottom',
    enter() {
      off = onPassChange(render);
    },
    leave() {
      off();
    },
  };
}

/** Opens the pass screen (what tapping anything locked does). */
export function showPass(): void {
  app.go('pass', {});
}
