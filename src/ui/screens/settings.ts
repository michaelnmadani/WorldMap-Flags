import { canBuzz } from '../../core/haptics';
import { hasPass } from '../../core/pass';
import { showPass } from './pass';
import { Capacitor } from '@capacitor/core';
import { isAndroidApp } from '../../core/platform';
import { canSignIn, unlinkPlayer } from '../../community/api';
import { ICONS } from '../icons';
import { entityLines, phrase, type Say } from '../../audio/lines';
import { BY_CODE } from '../../core/entities';
import { narrator, englishVoices, voiceDir } from '../../audio/voice';
import { voiceInput } from '../../audio/listen';
import { store, type NarratorMode } from '../../core/store';
import { app, type Screen } from '../app';
import { avatarBadge, button, confirmSheet, iconButton, parentGate, segmented, sheet, slider, toast, toggle } from '../components';
import { withArt } from '../art';
import { h } from '../dom';
import { playerSheet } from './players';
import { atlas, bible, brand, ed, edition, grownUp } from '../../core/edition';

/** What the voice test says: Poppy introduces herself; the grown-up edition reads out a country. */
function testLine(): Say {
  if (bible()) {
    const text = 'Welcome to Lands of Milk and Honey. Jerusalem, the city of David.';
    return { id: 'b_test', text, caption: text };
  }
  const france = BY_CODE.get('FR');
  return atlas() && france ? entityLines(france).intro : phrase('testVoice');
}

export function settingsScreen(): Screen {
  const native = Capacitor.isNativePlatform();
  const s = store.settings;
  const set = (patch: Partial<typeof s>) => store.updateSettings(patch);
  const hasKeyboard = typeof matchMedia === 'function' && matchMedia('(hover: hover) and (pointer: fine)').matches;
  // The device's own "Reduce Motion" switch wins: while it is on, so is this, and it says why.
  const deviceCalm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const calmRow = toggle(
    'Calm motion',
    s.reduceMotion || deviceCalm,
    (v) => set({ reduceMotion: v }),
    deviceCalm ? 'On, because your device is set to reduce motion' : 'Less spinning, shaking and confetti',
  );
  if (deviceCalm) calmRow.querySelector('input')!.disabled = true;

  // ---- narrator
  const voiceSelect = h('select', { class: 'select', 'aria-label': 'Phone voice' }) as HTMLSelectElement;
  const fillVoices = () => {
    const voices = englishVoices();
    voiceSelect.replaceChildren(
      h('option', { value: '' }, 'Best female voice (automatic)'),
      ...voices.map((v) => h('option', { value: v.voiceURI }, `${v.name} (${v.lang})`)),
    );
    voiceSelect.value = store.settings.deviceVoice;
  };
  fillVoices();
  const synth = typeof speechSynthesis !== 'undefined' ? speechSynthesis : null;
  synth?.addEventListener?.('voiceschanged', fillVoices);
  voiceSelect.addEventListener('change', () => set({ deviceVoice: voiceSelect.value }));
  const deviceRow = h('div', { class: `row ${s.narrator === 'device' ? '' : 'hidden'}` }, h('span', { class: 'row-label' }, 'Voice'), voiceSelect);

  const narratorSeg = segmented<NarratorMode>(
    [
      // Lands of Milk and Honey has no recorded voice: it reads aloud with the phone's own.
      ...(bible() ? [] : [{ value: 'poppy' as NarratorMode, label: ed('Poppy', 'Recorded voice'), icon: '🎈' }]),
      { value: 'device', label: 'Phone voice', icon: '📱' },
      { value: 'off', label: 'Off', icon: '🤫' },
    ],
    s.narrator,
    (v) => {
      set({ narrator: v });
      deviceRow.classList.toggle('hidden', v !== 'device');
      if (v !== 'off') void narrator.say(testLine());
    },
    { name: 'Narrator' },
  );

  const rateSeg = segmented<number>(
    [
      { value: 0.88, label: 'Slow', icon: '🐢' },
      { value: 1, label: 'Normal', icon: '🙂' },
      { value: 1.12, label: 'Fast', icon: '🐇' },
    ],
    s.voiceRate,
    (v) => {
      set({ voiceRate: v });
      void narrator.say(testLine());
    },
    { name: 'Speaking speed' },
  );

  const autoSeg = segmented<0 | 3 | 5 | 10>(
    [
      { value: 3, label: '3 sec' },
      { value: 5, label: '5 sec' },
      { value: 10, label: '10 sec' },
      { value: 0, label: 'Tap Next' },
    ],
    s.autoNext,
    (v) => set({ autoNext: v }),
    { name: 'Next question' },
  );

  // ---- voice answers (touch-free play)
  // What is said goes to the phone's or the browser's speech service (see the privacy policy), so in
  // the kids' edition a grown-up switches it on. Anyone may switch it off.
  const voiceOn = (v: boolean) => {
    if (!v) return set({ voiceAnswers: false });
    const box = voiceRow.querySelector<HTMLInputElement>('input');
    if (box) box.checked = false;
    parentGate(() => {
      if (box) box.checked = true;
      set({ voiceAnswers: true });
    });
  };
  const voiceRow: HTMLElement = voiceInput.supported
    ? toggle('Answer with your voice', s.voiceAnswers, voiceOn, 'Say the button\'s colour: Red, Yellow, Green or Blue. Uses the microphone.')
    : h('div', { class: 'row' }, h('span', { class: 'row-text' }, h('span', { class: 'row-label' }, 'Answer with your voice'), h('span', { class: 'row-sub' }, 'Not available in this browser. It works in the iPhone app and in Safari or Chrome.')));

  const section = (title: string, ...rows: (HTMLElement | null)[]) =>
    h('section', { class: 'settings-section' }, h('h2', null, title), h('div', { class: 'card' }, ...rows));

  // ---- offline voices
  const offlineStatus = h('span', { class: 'row-sub' }, '');
  const offlineRow = h(
    'div',
    { class: 'row' },
    h('span', { class: 'row-text' }, h('span', { class: 'row-label' }, 'Save Poppy\'s voice for offline'), h('span', { class: 'row-sub' }, 'A big download, so use Wi-Fi'), offlineStatus),
    button('Download', () => downloadVoices(offlineStatus), { class: 'btn-small' }),
  );
  if (!('serviceWorker' in navigator) || !navigator.serviceWorker.controller) {
    offlineStatus.textContent = 'Available after installing the app';
  } else {
    queryVoices(offlineStatus);
  }

  const grownups = h(
    'div',
    { class: 'card grownups-locked' },
    button('Open grown-up settings', () => parentGate(() => openGrownups()), { class: 'btn-ghost', icon: '🔒' }),
  );

  const el = h(
    'div',
    null,
    h('header', { class: 'topbar' }, iconButton(ICONS.back, 'Back', () => app.back()), h('h1', { class: 'topbar-title' }, '⚙️ Settings'), h('div', { class: 'spacer' })),
    h(
      'div',
      { class: 'scroll settings' },
      section(
        '🔊 Sounds',
        toggle('Sound effects', s.sfx, (v) => set({ sfx: v })),
        slider('Effects volume', s.sfxVolume, (v) => set({ sfxVolume: v })),
        toggle('Music', s.music, (v) => set({ music: v })),
        slider('Music volume', s.musicVolume, (v) => set({ musicVolume: v })),
        isAndroidApp() ? null : h('p', { class: 'note' }, '🔕 No sound on iPhone? Check the silent switch or Action button on the side of the phone.'),
      ),
      section(
        '🎈 Narrator',
        h('div', { class: 'row column' }, h('span', { class: 'row-label' }, 'Who talks?'), narratorSeg),
        deviceRow,
        h('div', { class: 'row column' }, h('span', { class: 'row-label' }, 'Speaking speed'), rateSeg),
        toggle('Read fun facts out loud', s.readFacts, (v) => set({ readFacts: v })),
        // Milk and Honey speaks its lines without speech bubbles, so it has no such switch.
        bible() ? null : toggle('Show what Poppy says', s.captions, (v) => set({ captions: v }), 'Speech bubbles for reading along'),
        button('Test the voice', () => void narrator.say(testLine()), { class: 'btn-small btn-ghost', icon: '▶️' }),
      ),
      section(
        '🎮 Game',
        h(
          'div',
          { class: 'row column' },
          h('span', { class: 'row-text' }, h('span', { class: 'row-label' }, 'Countdown to the next question'), h('span', { class: 'row-sub' }, 'Starts when Poppy has finished the fun fact')),
          autoSeg,
        ),
        bible() ? null : voiceRow,
        toggle(bible() ? 'Show what happened there' : 'Show fun facts', s.showFacts, (v) => set({ showFacts: v })),
        bible() ? toggle('Show the scripture', s.showRefs, (v) => set({ showRefs: v }), 'A verse below the choices, while you answer') : null,
        toggle('Hints and 50:50', s.lifelines, (v) => set({ lifelines: v }), 'Helpers you can use a few times per game'),
        // Only where there is a keyboard to press. (Someone who talks to their computer can switch
        // it off, so that a spoken number is not taken for an answer.)
        hasKeyboard ? toggle('Number keys', s.numberKeys, (v) => set({ numberKeys: v }), 'Press 1 to 4 to pick an answer') : null,
      ),
      section(
        '✨ Display',
        grownUp() ? toggle('Mountains and valleys', s.showGround, (v) => set({ showGround: v }), bible() ? 'The lie of the land on every map' : 'Shading on the globe') : null,
        calmRow,
        toggle('Bigger text', s.bigText, (v) => set({ bigText: v })),
        canBuzz() ? toggle('Vibration', s.haptics, (v) => set({ haptics: v }), 'A little buzz on taps and answers') : null,
      ),
      // The apps carry every clip inside it, so there is nothing to download.
      native || bible() ? null : section('📶 Offline', offlineRow),
      bible() ? null : section(
        '⭐ Explorer Pass',
        h(
          'div',
          { class: 'row' },
          h('span', { class: 'row-text' }, h('span', { class: 'row-label' }, hasPass() ? 'You have the Explorer Pass' : 'Explorer Pass'), h('span', { class: 'row-sub' }, hasPass() ? 'Every adventure is open' : 'Beat the Clock and the Challenges')),
          button(hasPass() ? 'View' : 'See it', showPass, { class: 'btn-small', sound: 'select' }),
        ),
      ),
      h('section', { class: 'settings-section' }, h('h2', null, '👨‍👩‍👧 Grown-ups'), grownups),
      h(
        'section',
        { class: 'settings-section about' },
        h('h2', null, 'ℹ️ About'),
        h(
          'div',
          { class: 'card' },
          bible()
            ? h('p', null, h('b', null, brand().name), ' maps the places and journeys of the Old and New Testaments. Each place says, in our own words, what the Bible tells of it, with the chapter and verse to read it for yourself. The name comes from the promise of a good land in Exodus 3:8.')
            : h('p', null, h('b', null, brand().name), ed(' is a maps and flags quiz for curious kids.', ' is a maps and flags quiz. It shares its players and high scores with Globe Hopper, the kids’ edition.')),
          native ? null : h('p', null, 'To install on iPhone: open this page in Safari, tap the Share button, then “Add to Home Screen”.'),
          h('div', { class: 'about-buttons' }, button('Privacy policy', () => privacySheet(), { class: 'btn-small btn-ghost', icon: '🔏' }), button('Licences', () => licencesSheet(), { class: 'btn-small btn-ghost', icon: '📜' })),
          // On the website the two editions sit side by side and share one save, so each links to the other.
          native || bible()
            ? null
            : h('p', { class: 'edition-line' }, h('a', { class: 'edition-link', href: ed('./atlas.html', './'), onclick: toOtherEdition }, ed('Open the grown-up edition', 'Open the kids’ edition')), h('span', { class: 'note' }, 'It has the same players and scores.')),
          h(
            'p',
            { class: 'credits' },
            bible()
              ? 'Scripture: The Holy Bible, Berean Standard Bible, BSB (public domain). Mountains and valleys: Terrain Tiles, from SRTM and GMTED2010 (U.S. Geological Survey), ETOPO1 (NOAA) and EU-DEM (produced using Copernicus data and information funded by the European Union). Place positions: OpenBible.info Bible Geocoding Data (CC BY 4.0). Map data: Natural Earth (public domain). References checked against the King James Version (public domain). Fonts: Inter, Source Serif 4 and Young Serif (OFL).'
              : ed(
              'Map data: Natural Earth (public domain) via world-atlas. Flags: flag-icons (MIT). Historical flags: Wikimedia Commons (public domain). Poppy’s voice: Kokoro text-to-speech (Apache 2.0). Fonts: Fredoka and Nunito (OFL).',
              'Map data: Natural Earth (public domain) via world-atlas. Earth and city lights: NASA Visible Earth (public domain). Mountains and valleys: Terrain Tiles, from GMTED2010 and SRTM (U.S. Geological Survey) and ETOPO1 (NOAA). Flags: flag-icons (MIT). Historical flags: Wikimedia Commons (public domain). Narration: Kokoro text-to-speech (Apache 2.0). Fonts: Inter and Source Serif 4 (OFL).',
            ),
          ),
        ),
      ),
    ),
  );
  return { el, captions: 'bottom', leave: () => synth?.removeEventListener?.('voiceschanged', fillVoices) };
}

const native = () => Capacitor.isNativePlatform();

/**
 * The grown-up edition asks no grown-ups question before its settings, and it shares the kids'
 * players: so the way to it from the kids' edition is behind the question. (Coming back is not.)
 */
function toOtherEdition(e: Event): void {
  if (grownUp()) return;
  e.preventDefault();
  const href = (e.currentTarget as HTMLAnchorElement).href;
  parentGate(() => location.assign(href));
}

/** The privacy policy, shown inside the app (children's apps must not send them off to a website). */
function privacySheet(): void {
  const frame = h('iframe', { class: 'privacy-frame', src: `${import.meta.env.BASE_URL}privacy.html`, title: 'Privacy policy' });
  // The page is told which app it is in, and takes its colours. In the phone apps its text then
  // cannot be selected either: the menu a long press brings up has "Search Web" and "Share",
  // which lead out of the app. (The page runs no code of its own, so it is marked from here.)
  frame.style.visibility = 'hidden';
  frame.addEventListener('load', () => {
    const page = frame.contentDocument?.documentElement;
    if (page) {
      if (grownUp()) page.dataset.edition = edition();
      if (native()) page.dataset.app = '';
    }
    frame.style.visibility = '';
  });
  sheet(h('div', { class: 'privacy' }, frame), { title: '🔏 Privacy policy' });
}

/** The licences of the open-source parts (public/licences.txt, written by scripts/make-licences.mjs). */
function licencesSheet(): void {
  const text = h('pre', { class: 'licences', tabindex: '0' }, 'Loading…');
  sheet(h('div', { class: 'privacy' }, text), { title: '📜 Licences' });
  void fetch(`${import.meta.env.BASE_URL}licences.txt`)
    .then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status)))))
    .then(
      (all) => (text.textContent = all),
      () => text.replaceChildren(...withArt('The licences could not be loaded.')),
    );
}

function serviceWorkerMessage(msg: object, onMessage: (data: { type: string; done: number; total: number; failed?: number }) => void): boolean {
  const ctl = navigator.serviceWorker?.controller;
  if (!ctl) return false;
  const ch = new MessageChannel();
  ch.port1.onmessage = (e) => onMessage(e.data);
  ctl.postMessage(msg, [ch.port2]);
  return true;
}

function queryVoices(status: HTMLElement): void {
  serviceWorkerMessage({ type: 'voice-status', dir: voiceDir() }, (d) => {
    status.replaceChildren(...withArt(d.done >= d.total ? '✅ Saved on this device' : `${d.done} of ${d.total} clips saved`));
  });
}

function downloadVoices(status: HTMLElement): void {
  const ok = serviceWorkerMessage({ type: 'cache-voices', dir: voiceDir() }, (d) => {
    if (d.type === 'voice-done') {
      status.replaceChildren(...withArt(d.done >= d.total ? '✅ Saved on this device' : `${d.done} of ${d.total} clips saved. Tap Download to try again.`));
    } else status.textContent = `Downloading… ${Math.round((d.done / Math.max(1, d.total)) * 100)}%`;
  });
  if (!ok) toast('Install the app first (Share → Add to Home Screen).');
}

function openGrownups(): void {
  let close = () => {};
  const players = h('div', { class: 'manage-list' });
  const render = () => {
    players.replaceChildren(
      ...store.data.players.map((p) =>
        h(
          'div',
          { class: 'manage-row' },
          avatarBadge(p.avatar, p.color, 'sm', p.name),
          h('span', { class: 'manage-name' }, p.name),
          button('Edit', () => playerSheet(p, render), { class: 'btn-small btn-ghost' }),
          button('Reset', () =>
            confirmSheet(`Reset ${p.name}?`, 'This clears their stamps, stickers, stats and scores. It cannot be undone.', 'Reset', () => {
              store.resetPlayerProgress(p.id);
              toast('Progress reset');
              render();
            }), { class: 'btn-small btn-ghost' }),
          button('Delete', () =>
            confirmSheet(`Delete ${p.name}?`, p.cloud ? 'This removes the player, all of their scores, and their nickname, scores and backup online.' : 'This removes the player and all of their scores.', 'Delete', () => {
              // Online data goes too. If that fails (offline, signed out), "Delete account" still clears it.
              if (p.cloud && canSignIn()) void unlinkPlayer(p).catch(() => {});
              store.deletePlayer(p.id);
              toast('Player deleted');
              render();
            }), { class: 'btn-small btn-danger' }),
        ),
      ),
    );
    if (!store.data.players.length) players.appendChild(h('p', { class: 'note' }, 'No players yet.'));
  };
  render();
  const body = h(
    'div',
    { class: 'grownups' },
    h('h3', null, 'Players'),
    players,
    h('h3', null, 'Scores'),
    button('Clear all high scores', () =>
      confirmSheet('Clear high scores?', 'Every high score table will be emptied. This cannot be undone.', 'Clear', () => {
        store.resetScores();
        toast('High scores cleared');
      }), { class: 'btn-ghost' }),
    h('h3', null, 'Everything'),
    button('Reset the whole app', () =>
      confirmSheet('Reset everything?', `All players, scores and settings will be deleted${native() || bible() ? '' : ed(', in Atlas as well', ', in Globe Hopper as well')}. This cannot be undone.`, 'Reset all', () => {
        store.resetAll();
        close();
        app.clearHistory();
        app.go('splash', {}, { replace: true });
      }), { class: 'btn-danger' }),
    h('p', { class: 'note' }, 'Players, progress and scores are saved only on this device. Nothing about them is sent to the internet.'),
  );
  close = sheet(body, { title: '👨‍👩‍👧 Grown-up settings' });
}
