/* Globe Hopper service worker (generated from src/sw-template.js at build time). */
const VERSION = '__VERSION__';
/** [path, content hash] of every file the app needs to start and to work offline */
const CORE = __CORE__;
/** [path, content hash] of every voice clip that is fetched on demand */
const LAZY = __LAZY__;
const CORE_CACHE = 'gh-core-' + VERSION;
const VOICE_CACHE = 'gh-voice-v2';

const abs = (p) => new URL(p, self.registration.scope).href;
/** plain clip URL -> the URL it is stored under (which changes when the clip is re-recorded) */
const VOICE_URL = new Map(LAZY.map(([p, v]) => [abs(p), abs(p + '?v=' + v)]));

/** Tell every open copy of the app how far the download of this version has got. */
async function reportInstall(done, total) {
  const pages = await self.clients.matchAll({ includeUncontrolled: true, type: 'window' });
  for (const page of pages) page.postMessage({ type: 'update-progress', done, total, version: VERSION });
}

/**
 * Download this version. Files that did not change are copied from the version already on
 * the device, so an update only fetches what is new. The app shows the progress as a bar.
 */
async function installCore() {
  const cache = await caches.open(CORE_CACHE);
  const older = await Promise.all(
    (await caches.keys()).filter((k) => k.startsWith('gh-core-') && k !== CORE_CACHE).map((k) => caches.open(k)),
  );
  const total = CORE.length;
  let done = 0;
  let told = 0;
  const one = async ([path, v]) => {
    const url = abs(path + '?v=' + v);
    // Already there when an earlier try was cut off part-way.
    if (!(await cache.match(url))) {
      let res;
      for (const c of older) {
        res = await c.match(url);
        if (res) break;
      }
      // 'reload' skips the browser's own HTTP cache, so a new version never saves an old file.
      if (!res) res = await fetch(new Request(url, { cache: 'reload' }));
      if (!res.ok) throw new Error('could not download ' + path);
      await cache.put(url, res);
    }
    done++;
    if (done === total || Date.now() - told > 120) {
      told = Date.now();
      await reportInstall(done, total);
    }
  };
  await reportInstall(0, total);
  const queue = [...CORE];
  const worker = async () => {
    for (let next = queue.shift(); next; next = queue.shift()) await one(next);
  };
  await Promise.all(Array.from({ length: 6 }, worker));
}

self.addEventListener('install', (event) => {
  event.waitUntil(installCore().then(() => self.skipWaiting()));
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

/**
 * The clips of one voice. Each edition has its own folder ("voice" for the kids' edition,
 * "voice-atlas" for the grown-up one), and a page only saves the voice it uses.
 */
function voiceClips(dir) {
  const prefix = abs((dir || 'voice') + '/');
  return [...VOICE_URL.values()].filter((u) => u.startsWith(prefix));
}

async function voiceCount(dir) {
  const cache = await caches.open(VOICE_CACHE);
  const have = new Set((await cache.keys()).map((r) => r.url));
  const all = voiceClips(dir);
  let done = 0;
  for (const u of all) if (have.has(u)) done++;
  return { cache, have, done, all };
}

/** Download every clip of one voice in the background so the narrator works offline. */
async function cacheAllVoices(port, dir) {
  const { cache, have, done: already, all } = await voiceCount(dir);
  const todo = all.filter((u) => !have.has(u));
  const total = all.length;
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
    event.waitUntil(cacheAllVoices(port, data.dir));
  } else if (data.type === 'voice-status') {
    event.waitUntil(
      voiceCount(data.dir).then(({ done, all }) => {
        if (port) port.postMessage({ type: 'voice-status', done, total: all.length, failed: 0 });
      }),
    );
  }
});
