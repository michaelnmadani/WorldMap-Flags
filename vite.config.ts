import { defineConfig, loadEnv, type Plugin } from 'vite';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else out.push(p);
  }
  return out;
}

/**
 * Writes dist/sw.js from src/sw-template.js after the build, injecting
 * the list of files to precache and a content hash used as cache version.
 * Voice clips other than the short phrases are cached lazily in the background.
 */
function serviceWorker(): Plugin {
  let outDir = 'dist';
  return {
    name: 'globe-hopper-service-worker',
    apply: 'build',
    configResolved(config) {
      outDir = config.build.outDir;
    },
    closeBundle() {
      // An app built as one edition (VITE_EDITION, the iPhone and Android apps) carries only what that edition
      // uses: its own voice, and the Bible edition's map only in the Bible app (which has no
      // recorded voice and no flags). The website is every edition, so it keeps everything.
      const unused: Record<string, string[]> = {
        kids: ['voice-atlas', 'data/bible-map.json', 'data/relief.webp', 'data/relief-paul.webp', 'data/relief-near.webp', 'relief', 'earth', 'art/atlas', 'art/bible'],
        grownup: ['voice', 'data/bible-map.json', 'data/relief.webp', 'data/relief-paul.webp', 'data/relief-near.webp', 'art/kids', 'art/bible'],
        bible: ['voice', 'voice-atlas', 'flags', 'data/world.json', 'data/historical.json', 'data/meta.json', 'relief', 'earth', 'art/kids', 'art/atlas'],
      };
      for (const path of unused[process.env.VITE_EDITION ?? ''] ?? []) rmSync(join(outDir, path), { recursive: true, force: true });
      if (process.env.VITE_EDITION) {
        // An app opens index.html: make that the edition's own page, so its title and first colours are right too.
        const page = { grownup: 'atlas.html', bible: 'bible.html' }[process.env.VITE_EDITION];
        if (page && existsSync(join(outDir, page))) renameSync(join(outDir, page), join(outDir, 'index.html'));
        // Only the website needs these: the other editions' pages, Home Screen launch pictures and previews.
        for (const path of ['atlas.html', 'bible.html', 'launch', 'atlas-preview.jpg', 'bible-preview.jpg']) rmSync(join(outDir, path), { recursive: true, force: true });
      }
      const files = walk(outDir)
        .map((f) => relative(outDir, f).split('\\').join('/'))
        // Launch pictures are fetched by iOS once, when a page is added to the Home Screen: not part of the app.
        .filter((f) => f !== 'sw.js' && !f.endsWith('.map') && !f.endsWith('.woff') && !f.startsWith('launch/'))
        .sort();
      const isLazy = (f: string) => /^voice(-atlas)?\//.test(f) && !/^voice(-atlas)?\/(p_|manifest)/.test(f);
      const digest = (f: string) => createHash('sha1').update(readFileSync(join(outDir, f))).digest('hex').slice(0, 10);
      // Every file carries its own content hash, so an update only downloads what changed.
      const core = [['./', digest('index.html')], ...files.filter((f) => !isLazy(f)).map((f) => [f, digest(f)])];
      // Each clip carries its own content hash, so a re-recorded clip replaces the copy saved on the device.
      const lazy = files.filter(isLazy).map((f) => [f, digest(f)]);
      const template = readFileSync('src/sw-template.js', 'utf8');
      const hash = createHash('sha1');
      hash.update(template);
      for (const f of files) {
        hash.update(f);
        hash.update(readFileSync(join(outDir, f)));
      }
      const version = hash.digest('hex').slice(0, 12);
      const sw = template
        .replace('__VERSION__', version)
        .replace('__CORE__', JSON.stringify(core))
        .replace('__LAZY__', JSON.stringify(lazy));
      writeFileSync(join(outDir, 'sw.js'), sw);
      console.log(`[sw] version ${version}: ${core.length} core files, ${lazy.length} lazy voice clips`);
    },
  };
}

/**
 * Tells the browser what a page may load and run: this app's own files, and nothing from anywhere
 * else. So even if something slipped in, it could not run, or send anything away. (GitHub Pages
 * cannot send headers, so it is a tag in the page.) The dev server works without it, and so do the
 * apps: every file they use is inside them, and Capacitor adds a script of its own to the page.
 */
/** Set to true together with COMMUNITY_ON in src/community/config.ts. */
const COMMUNITY_ON = false;

function contentSecurity(): Plugin {
  let database = '';
  return {
    name: 'globe-hopper-content-security',
    apply: 'build',
    configResolved(config) {
      // The community is switched off (see src/community/config.ts), so the pages may not reach its
      // database. A build made for the browser tests may: they still try the community.
      const url = COMMUNITY_ON || process.env.VITE_TEST_HOOKS === '1' ? loadEnv(config.mode, process.cwd(), 'VITE_SUPABASE_').VITE_SUPABASE_URL : '';
      database = url ? new URL(url).origin : '';
    },
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        if (process.env.VITE_EDITION) return html;
        // The small script in the page itself is allowed by its fingerprint.
        const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => `'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`);
        const policy = [
          "default-src 'self'",
          `script-src ${["'self'", ...inline].join(' ')}`,
          "style-src 'self' 'unsafe-inline'",
          "img-src 'self' data: blob:",
          "font-src 'self' data:",
          "media-src 'self' data: blob:",
          `connect-src ${["'self'", database].filter(Boolean).join(' ')}`,
          "object-src 'none'",
          "base-uri 'none'",
          "form-action 'none'",
        ].join('; ');
        return html.replace(/<meta charset="UTF-8" \/>/, (m) => `${m}\n    <meta http-equiv="Content-Security-Policy" content="${policy}" />`);
      },
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [contentSecurity(), serviceWorker()],
  build: {
    // Three pages, one app: index.html is the kids' edition, atlas.html the grown-up one and
    // bible.html the Bible edition.
    rollupOptions: { input: { main: 'index.html', atlas: 'atlas.html', bible: 'bible.html' } },
    target: 'es2020',
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 1500,
  },
  server: {
    host: true,
  },
});
