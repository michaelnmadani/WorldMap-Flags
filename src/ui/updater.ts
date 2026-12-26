// Keeps the installed app up to date.
//
// On start (and whenever the app is brought back to the front) it asks the server for a
// newer version. If there is one it is downloaded straight away behind a progress bar,
// and nothing can be tapped until the app has switched over to it. A slow or missing
// connection never keeps anyone waiting: the check gives up and the game opens as it is.
import { app } from './app';
import { toast } from './components';
import { h, wait } from './dom';
import { brand, tx } from '../core/edition';

const UPDATED_KEY = 'gh-updated';
/** How long the check may take before the game opens anyway. */
const CHECK_TIMEOUT = 6000;
/** A download that stops making progress for this long is left to finish in the background. */
const STALL_TIMEOUT = 20_000;
/** Bringing the app to the front checks again, but not more often than this. */
const RECHECK_AFTER = 60_000;

/** Screens where the app may be held up or reloaded: never in the middle of a game. */
const quiet = () => app.screenName === 'splash' || app.screenName === 'home';

/** The blocking "getting the newest version" screen. */
class Gate {
  private fill = h('div', { class: 'update-fill' });
  private bar = h('div', { class: 'update-bar', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '100' }, this.fill);
  private title = h('h2', { class: 'update-title' });
  private note = h('p', { class: 'update-note' });
  private el = h(
    'div',
    { class: 'update-gate', role: 'dialog', 'aria-modal': 'true', 'aria-label': `Updating ${brand().name}` },
    h('div', { class: 'update-card', 'aria-live': 'polite' }, h('div', { class: 'update-icon', 'aria-hidden': 'true' }, '🎈'), this.title, this.bar, this.note),
  );
  private timer = 0;
  up = false;
  downloading = false;

  /** Stop every tap at once. The card only appears if the check is not instant. */
  block(): void {
    if (this.up) return;
    this.up = true;
    this.downloading = false;
    this.el.classList.remove('show', 'busy');
    this.title.textContent = 'Checking for updates…';
    this.note.textContent = '';
    this.fill.style.width = '0%';
    this.bar.removeAttribute('aria-valuenow');
    document.body.appendChild(this.el);
    document.getElementById('app')?.setAttribute('inert', '');
    this.timer = window.setTimeout(() => this.el.classList.add('show'), 450);
  }

  progress(done: number, total: number): void {
    if (!this.up) return;
    this.downloading = true;
    window.clearTimeout(this.timer);
    const pct = total > 0 ? Math.max(0, Math.min(100, Math.round((done / total) * 100))) : 0;
    this.el.classList.add('show', 'busy');
    this.title.textContent = 'Getting the newest version…';
    this.note.textContent = pct >= 100 ? tx('Almost ready!') : `${pct}%`;
    this.fill.style.width = `${pct}%`;
    this.bar.setAttribute('aria-valuenow', String(pct));
  }

  release(): void {
    if (!this.up) return;
    this.up = false;
    this.downloading = false;
    window.clearTimeout(this.timer);
    this.el.remove();
    if (!document.documentElement.classList.contains('sideways')) document.getElementById('app')?.removeAttribute('inert');
  }
}

/** Set by the early listener in index.html, which covers the moments before the app is running. */
type EarlyFlags = { __ghBooted?: boolean; __ghSwChanged?: boolean };

export function startUpdater(): void {
  const sw = navigator.serviceWorker;
  const early = window as unknown as EarlyFlags;
  // No controller yet means this is the very first visit: nothing older to replace.
  let installed = !!sw.controller;
  // From here on this module decides when to switch versions.
  early.__ghBooted = true;
  let ready = !!early.__ghSwChanged;
  let busy = false;
  let lastProgress = 0;
  const gate = new Gate();

  /** Switch to a version that has finished downloading, by reloading. */
  const apply = () => {
    if (!ready || !quiet()) return;
    ready = false;
    try {
      // Never reload twice in a row, whatever happens.
      const last = Number(sessionStorage.getItem(UPDATED_KEY) ?? 0);
      if (Date.now() - last < 30_000) return;
      sessionStorage.setItem(UPDATED_KEY, String(Date.now()));
    } catch {
      return;
    }
    location.reload();
  };
  sw.addEventListener('controllerchange', () => {
    if (!installed) {
      installed = true;
      return;
    }
    ready = true;
    apply();
  });
  app.onScreen(() => apply());
  apply();
  sw.addEventListener('message', (e) => {
    const d = e.data as { type?: string; done?: number; total?: number } | null;
    if (d?.type !== 'update-progress') return;
    lastProgress = Date.now();
    gate.progress(d.done ?? 0, d.total ?? 0);
  });

  /** Resolves when the new version has taken over, failed, or stopped making progress. */
  const finished = (worker: ServiceWorker) =>
    new Promise<'ready' | 'failed' | 'stalled'>((resolve) => {
      const stall = window.setInterval(() => {
        if (Date.now() - lastProgress > STALL_TIMEOUT) done('stalled');
      }, 1000);
      const done = (how: 'ready' | 'failed' | 'stalled') => {
        window.clearInterval(stall);
        worker.removeEventListener('statechange', onState);
        resolve(how);
      };
      const onState = () => {
        if (worker.state === 'activated') done('ready');
        else if (worker.state === 'redundant') done('failed');
      };
      worker.addEventListener('statechange', onState);
      onState();
    });

  const check = async (reg: ServiceWorkerRegistration) => {
    if (busy) return;
    busy = true;
    // Only hold the app up when there is an older version to replace, a connection to
    // fetch the new one, and no game in progress. Otherwise it downloads quietly and
    // takes over the next time the splash or home screen is showing.
    const gated = installed && quiet() && navigator.onLine !== false;
    if (gated) gate.block();
    try {
      const found = new Promise<ServiceWorker | null>((resolve) => {
        if (reg.installing) resolve(reg.installing);
        reg.addEventListener('updatefound', () => resolve(reg.installing), { once: true });
      });
      const checked = reg.update().then(
        () => reg.installing,
        () => null,
      );
      const worker = await Promise.race([found, checked, wait(CHECK_TIMEOUT).then(() => null)]);
      if (worker && gated) {
        lastProgress = Date.now();
        if (!gate.downloading) gate.progress(0, 1);
        const how = await finished(worker);
        if (how === 'ready') {
          gate.progress(1, 1);
          // The reload follows as soon as the new version takes over; this is only a safety net.
          await wait(4000);
        } else if (how === 'failed') {
          toast("The update didn't finish. I'll try again next time.", 3600);
        }
      }
    } finally {
      gate.release();
      busy = false;
    }
  };

  sw.register('./sw.js')
    .then((reg) => {
      void navigator.storage?.persist?.().catch(() => {});
      let lastCheck = Date.now();
      void check(reg);
      // An installed app is rarely launched fresh: phones keep it alive in the background
      // for days. Coming back to it counts as starting it.
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState !== 'visible' || Date.now() - lastCheck < RECHECK_AFTER) return;
        lastCheck = Date.now();
        void check(reg);
      });
    })
    .catch(() => {
      /* offline support unavailable (e.g. inside a preview frame) */
    });

  try {
    const last = Number(sessionStorage.getItem(UPDATED_KEY) ?? 0);
    if (last && Date.now() - last < 15_000) setTimeout(() => toast('✨ Updated to the newest version!', 3200), 600);
  } catch {
    /* private mode: no message, the update still applied */
  }
}
