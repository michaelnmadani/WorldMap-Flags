/* Globe Hopper service worker (generated from src/sw-template.js at build time). */
const VERSION = '__VERSION__';
const CORE = __CORE__;
const LAZY = __LAZY__;
const CORE_CACHE = 'gh-core-' + VERSION;
const VOICE_CACHE = 'gh-voice-v1';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CORE_CACHE)
      .then((cache) => cache.addAll(CORE))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((k) => k.startsWith('gh-core-') && k !== CORE_CACHE)
          .map((k) => caches.delete(k)),
      );
      // Remove voice clips that are no longer part of the app.
      const voice = await caches.open(VOICE_CACHE);
      const wanted = new Set(LAZY.map((p) => new URL(p, self.registration.scope).href));
      for (const req of await voice.keys()) {
        if (!wanted.has(req.url)) await voice.delete(req);
      }
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const isVoice = url.pathname.includes('/voice/') && !url.pathname.endsWith('manifest.json');
  event.respondWith(
    (async () => {
      const cached = await caches.match(req, { ignoreSearch: true, ignoreVary: true });
      if (cached) return cached;
      try {
        const res = await fetch(req);
        if (res.ok && isVoice) {
          const cache = await caches.open(VOICE_CACHE);
          cache.put(req, res.clone());
        }
        return res;
      } catch (err) {
        if (req.mode === 'navigate') {
          const shell = await caches.match('./', { ignoreSearch: true, ignoreVary: true });
          if (shell) return shell;
        }
        throw err;
      }
    })(),
  );
});

/** Download every voice clip in the background so the narrator works offline. */
async function cacheAllVoices(port) {
  const cache = await caches.open(VOICE_CACHE);
  const have = new Set((await cache.keys()).map((r) => r.url));
  const todo = LAZY.map((p) => new URL(p, self.registration.scope).href).filter((u) => !have.has(u));
  let done = LAZY.length - todo.length;
  const report = () => port && port.postMessage({ type: 'voice-progress', done, total: LAZY.length });
  report();
  const BATCH = 8;
  for (let i = 0; i < todo.length; i += BATCH) {
    await Promise.all(
      todo.slice(i, i + BATCH).map(async (u) => {
        try {
          const res = await fetch(u);
          if (res.ok) await cache.put(u, res);
        } catch (e) {
          /* offline: try again next time */
        }
        done++;
      }),
    );
    report();
  }
  if (port) port.postMessage({ type: 'voice-done', done, total: LAZY.length });
}

self.addEventListener('message', (event) => {
  const data = event.data || {};
  if (data.type === 'cache-voices') {
    event.waitUntil(cacheAllVoices(event.ports && event.ports[0]));
  } else if (data.type === 'voice-status') {
    event.waitUntil(
      (async () => {
        const cache = await caches.open(VOICE_CACHE);
        const n = (await cache.keys()).length;
        if (event.ports && event.ports[0]) event.ports[0].postMessage({ type: 'voice-status', done: n, total: LAZY.length });
      })(),
    );
  }
});
