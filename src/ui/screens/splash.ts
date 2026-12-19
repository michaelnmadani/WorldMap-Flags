import { music } from '../../audio/music';
import { phrase } from '../../audio/lines';
import { narrator } from '../../audio/voice';
import { audio } from '../../audio/engine';
import { store } from '../../core/store';
import { app, type Screen } from '../app';
import { button } from '../components';
import { h } from '../dom';
import { Globe } from '../globe';
import { Mascot } from '../mascot';
import { loadWorld } from '../world';
import { brand, grownUp } from '../../core/edition';

export function splashScreen(): Screen {
  const mascot = new Mascot('lg', 'wave');
  const globeSlot = h('div', { class: 'splash-globe' });
  let globe: Globe | null = null;

  const play = button(matchMedia('(pointer: fine)').matches ? 'Click to Play!' : 'Tap to Play!', () => {
    audio.unlock();
    narrator.unlockDeviceVoice();
    if (store.settings.music) music.start('menu');
    const firstTime = store.data.players.length === 0;
    void narrator.say(firstTime ? [phrase('welcome'), phrase('newPlayer')] : [phrase('who')]);
    app.go('players', { add: firstTime }, { replace: true });
  }, { class: 'btn-play btn-big', icon: '🎈', sound: 'pop' });

  const el = h(
    'div',
    null,
    h('div', { class: 'sky' }, h('div', { class: 'cloud c1' }), h('div', { class: 'cloud c2' }), h('div', { class: 'cloud c3' })),
    h(
      'div',
      { class: 'splash-content' },
      grownUp()
        ? h('h1', { class: 'logo logo-atlas' }, h('span', { class: 'logo-over' }, 'Globe Hopper'), h('span', { class: 'logo-word' }, brand().short))
        : h('h1', { class: 'logo' }, h('span', { class: 'logo-globe' }, 'Globe'), h('span', { class: 'logo-hopper' }, 'Hopper')),
      h('p', { class: 'tagline' }, brand().tagline),
      h('div', { class: 'splash-hero' }, globeSlot, mascot.el),
      play,
      h('p', { class: 'splash-hint' }, '🔊 Turn your sound on!'),
    ),
  );

  return {
    el,
    captions: 'none',
    enter() {
      // The grown-up edition's title screen has the whole Earth behind it already (see backdrop.ts).
      if (grownUp()) return;
      loadWorld()
        .then((world) => {
          if (!el.isConnected) return;
          globe = new Globe(world, { interactive: false, autoRotate: true, palette: 'explore' });
          globe.jumpTo([10, 20], 1);
          globeSlot.appendChild(globe.el);
        })
        .catch(() => {});
    },
    leave() {
      setTimeout(() => globe?.destroy(), 350);
    },
  };
}
