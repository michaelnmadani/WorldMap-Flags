/* Globe Hopper service worker (generated from src/sw-template.js at build time). */
const VERSION = '__VERSION__';
const CORE = __CORE__;
/** [path, content hash] of every voice clip that is fetched on demand */
const LAZY = __LAZY__;
const CORE_CACHE = 'gh-core-' + VERSION;
const VOICE_CACHE = 'gh-voice-v2';

const abs = (p) => new URL(p, self.registration.scope).href;
/** plain clip URL -> the URL it is stored under (which changes when the clip is re-recorded) */
const VOICE_URL = new Map(LAZY.map(([p, v]) => [abs(p), abs(p + '?v=' + v)]));

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CORE_CACHE)
      // 'reload' skips the browser's own HTTP cache, so a new version never precaches an old page.
      .then((cache) => cache.addAll(CORE.map((u) => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((k) => (k.startsWith('gh-core-') && k !== CORE_CACHE) || (k.startsWith('gh-voice-') && k !== VOICE_CACHE))
          .map((k) => caches.delete(k)),
      );
      // Remove voice clips that were re-recorded or are no longer part of the app.
      const voice = await caches.open(VOICE_CACHE);
      const wanted = new Set(VOICE_URL.values());
      for (const req of await voice.keys()) {
        if (!wanted.has(req.url)) await voice.delete(req);
      }
      await self.clients.claim();
    })(),
  );
});

async function voiceClip(stored) {
  const cache = await caches.open(VOICE_CACHE);
  const cached = await cache.match(stored);
  if (cached) return cached;
  const res = await fetch(stored);
  if (res.ok) {
    const copy = res.clone();
    // Saving is best effort: a full disk must not stop the clip from playing.
    cache.put(stored, copy).catch(() => {});
  }
  return res;
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const stored = VOICE_URL.get(url.origin + url.pathname);
  if (stored) {
    event.respondWith(voiceClip(stored));
    return;
  }
  event.respondWith(
    (async () => {
      const core = await caches.open(CORE_CACHE);
      const cached = await core.match(req, { ignoreSearch: true, ignoreVary: true });
      if (cached) return cached;
      try {
        return await fetch(req);
      } catch (err) {
        if (req.mode === 'navigate') {
          const shell = await core.match('./', { ignoreSearch: true, ignoreVary: true });
          if (shell) return shell;
        }
        throw err;
      }
    })(),
  );
});

async function voiceCount() {
  const cache = await caches.open(VOICE_CACHE);
  const have = new Set((await cache.keys()).map((r) => r.url));
  let done = 0;
  for (const u of VOICE_URL.values()) if (have.has(u)) done++;
  return { cache, have, done };
}

/** Download every voice clip in the background so the narrator works offline. */
async function cacheAllVoices(port) {
  const { cache, have, done: already } = await voiceCount();
  const todo = [...VOICE_URL.values()].filter((u) => !have.has(u));
  const total = VOICE_URL.size;
  let done = already;
  let failed = 0;
  const report = (type) => port && port.postMessage({ type, done, total, failed });
  report('voice-progress');
  const BATCH = 8;
  for (let i = 0; i < todo.length; i += BATCH) {
    await Promise.all(
      todo.slice(i, i + BATCH).map(async (u) => {
        try {
          const res = await fetch(u);
          if (!res.ok) throw new Error('bad response');
          await cache.put(u, res);
          done++;
        } catch (e) {
          failed++; // offline or out of space: the next try picks up where this one stopped
        }
      }),
    );
    report('voice-progress');
  }
  report('voice-done');
}

self.addEventListener('message', (event) => {
  const data = event.data || {};
  const port = event.ports && event.ports[0];
  if (data.type === 'cache-voices') {
    event.waitUntil(cacheAllVoices(port));
  } else if (data.type === 'voice-status') {
    event.waitUntil(
      voiceCount().then(({ done }) => {
        if (port) port.postMessage({ type: 'voice-status', done, total: VOICE_URL.size, failed: 0 });
      }),
    );
  }
});
