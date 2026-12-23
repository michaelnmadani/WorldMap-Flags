// Draws the pictures on the home screens' tiles, and the little maps in the journey list of Lands of Milk and Honey,
// from the apps' own globes, flags and maps, so a picture always matches the game it opens.
// Needs the preinstalled Playwright:  node scripts/make-art.mjs [kids] [atlas] [bible]
// Writes public/art/<edition>/*.webp
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { mkdirSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url).pathname;
const only = process.argv.slice(2);
const server = await createServer({ root, server: { port: 5290, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const base = 'http://127.0.0.1:5290/';
const browser = await chromium.launch();

/** Runs in the page: helpers every drawing uses. */
const helpers = () => {
  const load = async (src) => {
    const img = new Image();
    img.src = src;
    await img.decode();
    return img;
  };
  /** A flag as a picture of its own, `w` wide (4:3). SVGs are drawn at the size asked for. */
  const flag = async (code, w) => {
    const img = await load(`flags/${code}.svg`);
    const c = document.createElement('canvas');
    c.width = w;
    c.height = Math.round((w * 3) / 4);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c;
  };
  /** The flag blowing in the wind: thin upright slices, each moved up or down and shaded. */
  const wave = (src, amp = 0.07, turns = 1.35, phase = 0) => {
    const w = src.width;
    const ht = src.height;
    const pad = Math.ceil(ht * amp * 1.6);
    const c = document.createElement('canvas');
    c.width = w;
    c.height = ht + pad * 2;
    const g = c.getContext('2d');
    for (let x = 0; x < w; x++) {
      const t = x / w;
      const grow = Math.min(1, t * 2.2);
      const a = t * Math.PI * 2 * turns + phase;
      const y = pad + Math.sin(a) * ht * amp * grow;
      g.drawImage(src, x, 0, 1, ht, x, y, 1, ht);
      const light = Math.cos(a) * grow;
      g.fillStyle = light > 0 ? `rgba(255,255,255,${0.2 * light})` : `rgba(6,14,50,${-0.3 * light})`;
      g.fillRect(x, y, 1, ht);
    }
    return c;
  };
  const round = (g, x, y, w, ht, r) => {
    g.beginPath();
    g.roundRect(x, y, w, ht, r);
  };
  /** A flag on a card, turned a little, with a shadow. */
  const card = (g, img, cx, cy, w, deg, edge = 5, r = 10, frame = '#fff') => {
    const ht = (w * 3) / 4;
    g.save();
    g.translate(cx, cy);
    g.rotate((deg * Math.PI) / 180);
    g.save();
    g.shadowColor = 'rgba(8,16,52,0.42)';
    g.shadowBlur = w * 0.09;
    g.shadowOffsetY = w * 0.045;
    g.fillStyle = frame;
    round(g, -w / 2 - edge, -ht / 2 - edge, w + edge * 2, ht + edge * 2, r + edge);
    g.fill();
    g.restore();
    round(g, -w / 2, -ht / 2, w, ht, r);
    g.clip();
    g.drawImage(img, -w / 2, -ht / 2, w, ht);
    const sheen = g.createLinearGradient(-w / 2, -ht / 2, w / 2, ht / 2);
    sheen.addColorStop(0, 'rgba(255,255,255,0.28)');
    sheen.addColorStop(0.45, 'rgba(255,255,255,0)');
    sheen.addColorStop(1, 'rgba(10,20,60,0.12)');
    g.fillStyle = sheen;
    g.fillRect(-w / 2, -ht / 2, w, ht);
    g.restore();
  };
  const canvas = (w, ht) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = ht;
    return [c, c.getContext('2d')];
  };
  /** The app's own globe, drawn once at `size` pixels. */
  const globe = async (size, at, zoom, code, opts = {}) => {
    const [{ Globe }, { loadWorld, shapeOf }, { MODERN }, { store }] = await Promise.all([
      import('/src/ui/globe.ts'),
      import('/src/ui/world.ts'),
      import('/src/core/entities.ts'),
      import('/src/core/store.ts'),
    ]);
    store.settings.reduceMotion = true;
    const world = await loadWorld();
    const g = new Globe(world, { interactive: false, palette: opts.palette ?? 'explore' });
    const box = document.createElement('div');
    box.style.cssText = `position:fixed;left:0;top:0;width:${size / 2}px;height:${size / 2}px;z-index:9`;
    g.el.style.cssText = 'width:100%;height:100%';
    box.appendChild(g.el);
    document.body.appendChild(box);
    g.jumpTo(at, zoom);
    if (code) {
      const { shape, meta } = shapeOf(world, MODERN.find((e) => e.code === code));
      g.setHighlight(shape, meta, { marker: false });
    }
    if (opts.pin) g.setPin(opts.pin);
    await new Promise((r) => setTimeout(r, 700));
    const [c, ctx] = canvas(size, size);
    ctx.drawImage(g.el.querySelector('canvas'), 0, 0, size, size);
    g.destroy();
    box.remove();
    return c;
  };
  const spark = (g, x, y, r, fill = '#ffe27a') => {
    g.save();
    g.translate(x, y);
    g.fillStyle = fill;
    g.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      g.quadraticCurveTo(0, 0, Math.cos(a + Math.PI / 2) * r, Math.sin(a + Math.PI / 2) * r);
    }
    g.fill();
    g.restore();
  };
  const svg = (markup) => load('data:image/svg+xml;utf8,' + encodeURIComponent(markup));
  const out = (c, q = 0.88) => c.toDataURL('image/webp', q);
  window.art = { load, flag, wave, card, canvas, globe, spark, svg, out, round };
};

async function studio(url, dpr = 2) {
  const page = await browser.newPage({ viewport: { width: 900, height: 900 }, deviceScaleFactor: dpr });
  page.on('pageerror', (e) => console.error('page error:', e.message));
  await page.goto(base + url);
  await page.waitForTimeout(1200);
  await page.evaluate(helpers);
  await page.evaluate(() => (document.getElementById('app').style.visibility = 'hidden'));
  return page;
}

function save(edition, name, dataUrl) {
  mkdirSync(`${root}public/art/${edition}`, { recursive: true });
  const buf = Buffer.from(dataUrl.split(',')[1], 'base64');
  writeFileSync(`${root}public/art/${edition}/${name}.webp`, buf);
  console.log(`${edition}/${name}.webp ${Math.round(buf.length / 1024)} KB`);
}

const draw = {
  // ------------------------------------------------------------ Globe Hopper: toys on a clear ground
  async kids() {
    const page = await studio('index.html');
    const pics = await page.evaluate(async () => {
      const { flag, wave, card, canvas, globe, spark, svg, out } = window.art;
      const W = 540;
      const H = 420;
      const res = {};
      const plane = await svg(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="256" height="256"><g stroke="#1b2a6b" stroke-width="0"><path d="M58 9c-3-3-8-2-11 1L36 21 12 14l-5 5 20 11-9 9-8-1-4 4 9 5 5 9 4-4-1-8 9-9 11 20 5-5-7-24 11-11c3-3 4-8 1-11z" fill="#fff"/><path d="M58 9L18 49l2 7 4-4-1-8 9-9 11 20 5-5-7-24 11-11c3-3 4-8 1-11z" fill="#cfdcff"/></g></svg>`,
      );
      {
        const [c, g] = canvas(W, H);
        const size = 400;
        const ball = await globe(size, [-52, -6], 1, 'BR');
        // The plane's trail passes behind the globe and comes round the front.
        g.save();
        g.translate(W / 2, H / 2 + 4);
        g.rotate(-0.42);
        g.strokeStyle = 'rgba(255,255,255,0.95)';
        g.lineWidth = 7;
        g.lineCap = 'round';
        g.setLineDash([3, 18]);
        g.beginPath();
        g.ellipse(0, 0, 246, 74, 0, Math.PI, Math.PI * 2);
        g.stroke();
        g.restore();
        g.save();
        g.shadowColor = 'rgba(4,40,50,0.45)';
        g.shadowBlur = 26;
        g.shadowOffsetY = 14;
        g.beginPath();
        g.arc(W / 2, H / 2 + 4, size / 2 - 26, 0, Math.PI * 2);
        g.fill();
        g.restore();
        g.drawImage(ball, (W - size) / 2, (H - size) / 2 + 4);
        g.save();
        g.translate(W / 2, H / 2 + 4);
        g.rotate(-0.42);
        g.strokeStyle = 'rgba(255,255,255,0.95)';
        g.lineWidth = 7;
        g.lineCap = 'round';
        g.setLineDash([3, 18]);
        g.beginPath();
        g.ellipse(0, 0, 246, 74, 0, 0.42, Math.PI);
        g.stroke();
        g.translate(232, 34);
        g.rotate(-0.3);
        g.shadowColor = 'rgba(4,30,60,0.4)';
        g.shadowBlur = 10;
        g.shadowOffsetY = 6;
        g.drawImage(plane, -50, -50, 100, 100);
        g.restore();
        spark(g, 74, 92, 20);
        spark(g, 474, 356, 15);
        res['map'] = out(c);
      }
      {
        const [c, g] = canvas(W, H);
        const pole = (x, top, code, w, lean, phase) => async () => {
          const f = wave(await flag(code, w * 2), 0.075, 1.3, phase);
          g.save();
          g.translate(x, H + 40);
          g.rotate(lean);
          const len = H + 40 - top;
          const wood = g.createLinearGradient(-7, 0, 7, 0);
          wood.addColorStop(0, '#fff');
          wood.addColorStop(0.5, '#e6ecff');
          wood.addColorStop(1, '#9fb0e0');
          g.shadowColor = 'rgba(90,0,40,0.35)';
          g.shadowBlur = 16;
          g.shadowOffsetY = 8;
          g.fillStyle = wood;
          g.beginPath();
          g.roundRect(-6, -len, 12, len, 6);
          g.fill();
          const fh = (w * f.height) / f.width;
          g.drawImage(f, 6, -len + 4, w, fh);
          g.shadowColor = 'transparent';
          g.fillStyle = '#ffc23c';
          g.beginPath();
          g.arc(0, -len - 2, 12, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = 'rgba(255,255,255,0.6)';
          g.beginPath();
          g.arc(-4, -len - 6, 4, 0, Math.PI * 2);
          g.fill();
          g.restore();
        };
        await pole(74, 104, 'jp', 176, -0.17, 0.6)();
        await pole(312, 96, 'br', 176, 0.05, 2.2)();
        await pole(168, 34, 'ca', 224, -0.03, 0)();
        res['flag'] = out(c);
      }
      {
        const [c, g] = canvas(W, H);
        const spots = [
          ['fr', 104, 92, -8], ['ke', 270, 74, 3], ['kr', 436, 96, 7],
          ['se', 96, 226, 5], ['gb', 446, 238, -6],
          ['za', 112, 352, -4], ['mx', 430, 366, 6],
        ];
        for (const [code, x, y, r] of spots) card(g, await flag(code, 260), x, y, 128, r, 7, 12);
        // The magnifying glass, with one flag seen large in it.
        const cx = 268;
        const cy = 210;
        const R = 112;
        g.save();
        g.shadowColor = 'rgba(70,20,0,0.5)';
        g.shadowBlur = 24;
        g.shadowOffsetY = 14;
        g.translate(cx, cy);
        g.rotate(Math.PI / 4);
        const h1 = g.createLinearGradient(0, -20, 0, 20);
        h1.addColorStop(0, '#6d8dff');
        h1.addColorStop(1, '#2744b0');
        g.fillStyle = h1;
        g.beginPath();
        g.roundRect(R + 4, -21, 130, 42, 20);
        g.fill();
        g.fillStyle = '#ffc23c';
        g.fillRect(R + 14, -17, 20, 34);
        g.fillStyle = '#fff';
        g.beginPath();
        g.arc(0, 0, R + 16, 0, Math.PI * 2);
        g.fill();
        g.restore();
        g.save();
        g.beginPath();
        g.arc(cx, cy, R, 0, Math.PI * 2);
        g.clip();
        const big = await flag('jm', 700);
        g.drawImage(big, cx - 162, cy - 121, 324, 243);
        const glass = g.createRadialGradient(cx - 40, cy - 50, 10, cx, cy, R);
        glass.addColorStop(0, 'rgba(255,255,255,0.42)');
        glass.addColorStop(0.5, 'rgba(255,255,255,0.04)');
        glass.addColorStop(1, 'rgba(10,30,90,0.3)');
        g.fillStyle = glass;
        g.fillRect(cx - R, cy - R, R * 2, R * 2);
        g.restore();
        g.strokeStyle = 'rgba(255,255,255,0.9)';
        g.lineWidth = 9;
        g.lineCap = 'round';
        g.beginPath();
        g.arc(cx, cy, R - 22, Math.PI * 1.12, Math.PI * 1.42);
        g.stroke();
        res['finder'] = out(c);
      }
      {
        const [c, g] = canvas(W, H);
        const size = 300;
        const ball = await globe(size, [20, 12], 1, null);
        card(g, await flag('in', 360), 128, 128, 176, -14, 8, 14);
        card(g, await flag('ar', 360), 420, 118, 168, 13, 8, 14);
        g.save();
        g.shadowColor = 'rgba(30,10,70,0.5)';
        g.shadowBlur = 24;
        g.shadowOffsetY = 12;
        g.beginPath();
        g.arc(270, 224, size / 2 - 22, 0, Math.PI * 2);
        g.fill();
        g.restore();
        g.drawImage(ball, 270 - size / 2, 224 - size / 2);
        const dice = await svg(
          `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 104" width="300" height="312"><path d="M50 4l42 21v46L50 98 8 71V25z" fill="#cbd6f5" stroke="#cbd6f5" stroke-width="8" stroke-linejoin="round"/><path d="M50 4l42 21-42 22L8 25z" fill="#fff" stroke="#fff" stroke-width="7" stroke-linejoin="round"/><path d="M8 27l41 21v49L8 71z" fill="#e8eeff" stroke="#e8eeff" stroke-width="7" stroke-linejoin="round"/><g fill="#ff4f81"><ellipse cx="50" cy="25" rx="8" ry="4.6"/><ellipse cx="18" cy="42" rx="4.6" ry="6.6" transform="rotate(-14 18 42)"/><ellipse cx="39" cy="77" rx="4.6" ry="6.6" transform="rotate(-14 39 77)"/><ellipse cx="28" cy="60" rx="4.6" ry="6.6" transform="rotate(-14 28 60)"/><ellipse cx="62" cy="58" rx="4.6" ry="6.6" transform="rotate(14 62 58)"/><ellipse cx="82" cy="66" rx="4.6" ry="6.6" transform="rotate(14 82 66)"/><ellipse cx="82" cy="44" rx="4.6" ry="6.6" transform="rotate(14 82 44)"/><ellipse cx="62" cy="80" rx="4.6" ry="6.6" transform="rotate(14 62 80)"/></g></svg>`,
        );
        g.save();
        g.shadowColor = 'rgba(30,10,70,0.5)';
        g.shadowBlur = 18;
        g.shadowOffsetY = 10;
        g.translate(120, 316);
        g.rotate(-0.16);
        g.drawImage(dice, -66, -68, 132, 137);
        g.restore();
        card(g, await flag('gr', 300), 432, 320, 140, 9, 7, 12);
        spark(g, 270, 40, 20);
        spark(g, 510, 224, 15);
        spark(g, 34, 232, 13);
        res['mix'] = out(c);
      }
      return res;
    });
    for (const [n, d] of Object.entries(pics)) save('kids', n, d);
    await page.close();
  },

  // ------------------------------------------------------------ Atlas: photographs, edge to edge
  async atlas() {
    const page = await studio('atlas.html');
    const pics = await page.evaluate(async () => {
      const { flag, wave, card, canvas, globe, out } = window.art;
      const W = 560;
      const res = {};
      {
        const [c, g] = canvas(W, W);
        const size = 1500;
        const ball = await globe(size, [13, 39], 2.6, 'IT');
        g.drawImage(ball, -(size - W) / 2, -(size - W) / 2 - 40);
        res['map'] = out(c, 0.8);
      }
      {
        const [c, g] = canvas(W, W);
        const f = wave(await flag('za', 1000), 0.06, 1.5, 0.4);
        const ht = W * 0.98;
        const wd = (ht * f.width) / f.height;
        g.save();
        g.translate(W / 2, W / 2 - 50);
        g.rotate(-0.09);
        g.drawImage(f, -wd / 2 + 6, -ht / 2 - 20, wd, ht);
        g.restore();
        res['flag'] = out(c, 0.8);
      }
      {
        const [c, g] = canvas(W, W);
        g.save();
        g.translate(W / 2, W / 2 - 40);
        g.rotate(-0.17);
        const codes = ['de', 'jp', 'ar', 'gb', 'ke', 'no', 'br', 'in', 'ca', 'gr', 'kr', 'mx', 'fr', 'se', 'eg', 'th', 'cl', 'tr', 'au', 'jm'];
        let i = 0;
        for (let row = -2; row <= 2; row++)
          for (let col = -2; col <= 1; col++) {
            const x = (col + 0.5) * 196 + (row % 2 ? 60 : -30);
            const y = row * 150;
            const hit = row === 0 && col === 0;
            g.globalAlpha = hit ? 1 : 0.62;
            card(g, await flag(codes[i++ % codes.length], 380), x, y, 168, 0, 0, 7, 'rgba(0,0,0,0)');
            g.globalAlpha = 1;
            if (hit) {
              g.strokeStyle = '#fff';
              g.lineWidth = 7;
              g.beginPath();
              g.roundRect(x - 84 - 9, y - 63 - 9, 186, 144, 13);
              g.stroke();
            }
          }
        g.restore();
        res['finder'] = out(c, 0.8);
      }
      {
        const [c, g] = canvas(W, W);
        const size = 1300;
        const ball = await globe(size, [135, -22], 1.5, 'AU');
        g.drawImage(ball, -(size - W) / 2 - 60, -(size - W) / 2 - 30);
        g.save();
        // The flag half, cut on a slant.
        g.beginPath();
        g.moveTo(W * 0.62, 0);
        g.lineTo(W, 0);
        g.lineTo(W, W);
        g.lineTo(W * 0.38, W);
        g.closePath();
        g.clip();
        const f = wave(await flag('au', 1000), 0.05, 1.4, 1.2);
        const ht = W * 1.02;
        g.drawImage(f, W * 0.36, -70, ((ht * f.width) / f.height) * 0.86, ht * 1.12);
        g.restore();
        g.strokeStyle = 'rgba(255,255,255,0.9)';
        g.lineWidth = 5;
        g.beginPath();
        g.moveTo(W * 0.62, -4);
        g.lineTo(W * 0.38, W + 4);
        g.stroke();
        res['mix'] = out(c, 0.8);
      }
      return res;
    });
    for (const [n, d] of Object.entries(pics)) save('atlas', n, d);
    await page.close();
  },

  // ------------------------------------------------------------ Lands of Milk and Honey: pieces of the old map
  async bible() {
    const page = await studio('bible.html');
    const sheets = [
      ['place', 'place', 280, 200], ['finder', 'finder', 280, 200], ['journey', 'journey', 280, 200], ['mix', 'mix', 520, 190], ['journeys', 'journeys', 520, 170],
    ];
    for (const [name, what, w, ht] of sheets) {
      const d = await page.evaluate(
        async ([what, w, ht]) => {
          const [{ BibleMap, loadBibleMap, MAP_COLORS }, { JOURNEY_BY_ID, stopsOf }, { routeStops }, { store }, { PLACE_BY_ID }] = await Promise.all([
            import('/src/bible/map.ts'), import('/src/bible/journeys.ts'), import('/src/bible/screens/route.ts'), import('/src/core/store.ts'), import('/src/bible/places.ts'),
          ]);
          store.settings.reduceMotion = true;
          const box = document.createElement('div');
          box.style.cssText = `position:fixed;left:0;top:0;width:${w}px;height:${ht}px;z-index:9`;
          document.body.appendChild(box);
          const map = new BibleMap(await loadBibleMap(), { interactive: false, scale: false });
          box.appendChild(map.el);
          await new Promise((r) => setTimeout(r, 150));
          const at = (id) => PLACE_BY_ID.get(id).ll;
          const follow = (id, pad) => {
            const stops = stopsOf(JOURNEY_BY_ID.get(id));
            map.setRoute(routeStops(stops));
            void map.routeTo(stops.length - 1, 0);
            map.jumpToFrame(stops.map((s) => s.ll), pad);
          };
          if (what === 'place') {
            map.jumpTo([at('jerusalem')[0], at('jerusalem')[1] - 0.12], 130);
            map.setHighlight({ ll: at('jerusalem'), color: MAP_COLORS.target, pulse: false });
          } else if (what === 'finder') {
            map.jumpTo([29.6, 36.0], 1050);
            map.setPins([
              { id: 'a', ll: at('corinth'), color: '#c8452f', letter: 'A' },
              { id: 'b', ll: at('ephesus'), color: '#8fb5d8', letter: 'B' },
              { id: 'c', ll: at('antioch'), color: '#e2b65b', letter: 'C' },
            ]);
          } else if (what === 'journey') follow('paul-1', 34);
          else if (what === 'journeys') follow('paul-2', 26);
          else {
            map.setLabels('both');
            map.jumpTo([36, 33.2], 1150);
          }
          await new Promise((r) => setTimeout(r, 350));
          const c = document.createElement('canvas');
          const src = map.el.querySelector('canvas');
          c.width = src.width;
          c.height = src.height;
          c.getContext('2d').drawImage(src, 0, 0);
          map.destroy();
          box.remove();
          return c.toDataURL('image/webp', 0.8);
        },
        [what, w, ht],
      );
      save('bible', name, d);
    }
    // The story tile: the star over the town, just before the morning of the other screens.
    const story = await page.evaluate(async () => {
      const { canvas, svg, out } = window.art;
      const houses = [[96, 26, 24], [118, 20, 38], [138, 30, 28], [166, 18, 48], [184, 28, 34], [210, 22, 24]];
      let town = '';
      let lamps = '';
      houses.forEach(([x, w, ht], i) => {
        town += `M${x} 150v-${ht + 14}h${w}v${ht + 14}Z`;
        lamps += `M${x + 6 + (i % 2) * 5} ${146 - ht}h3.4v5h-3.4ZM${x + 12 - (i % 3)} ${157 - ht}h3.4v5h-3.4Z`;
      });
      let stars = '';
      for (let i = 0; i < 46; i++) {
        const x = (i * 73.7) % 280;
        const y = (i * 41.3) % 92;
        stars += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.5 + ((i * 7) % 5) * 0.18).toFixed(2)}" fill="#ffe9bd" fill-opacity="${(0.4 + ((i * 3) % 6) * 0.1).toFixed(2)}"/>`;
      }
      const img = await svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 200" width="560" height="400"><defs>
        <linearGradient id="k" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2c4b72"/><stop offset=".3" stop-color="#7d86a0"/><stop offset=".52" stop-color="#f3bf72"/><stop offset=".7" stop-color="#ffdf9a"/></linearGradient>
        <radialGradient id="h"><stop offset="0" stop-color="#fff3cf"/><stop offset=".18" stop-color="#ffe2a0" stop-opacity=".7"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient></defs>
        <path d="M0 0H280V200H0Z" fill="url(#k)"/>${stars}
        <path d="M0 122C40 96 70 116 110 112S200 92 280 118V200H0Z" fill="#c7bd78"/>
        <circle cx="166" cy="40" r="48" fill="url(#h)"/><path d="M166 6l3.4 28L194 40l-24.600 6L166 100l-3.400-54L138 40l24.600-6Z" fill="#fff6dc"/>
        <path d="${town}M160 104a13 12 0 0 1 26 0Z" fill="#dcb679"/><path d="${lamps}" fill="#8a5c2e"/>
        <path d="M0 158C50 134 90 142 150 140S240 134 280 150V200H0Z" fill="#97a350"/><path d="M0 182C60 160 150 176 280 164V200H0Z" fill="#6b7d36"/>
        <g fill="#55652b"><path d="M52 162c1-14 2-24 7-34l2 1c-3 10-4 20-3 33Z"/><path d="M60 129c-9-9-20-8-25 0 8-4 16-4 25 0Zm0 0c-4-11-14-15-22-11 10 0 16 4 22 11Zm0 0c0-11 8-18 17-17-9 4-13 9-17 17Zm0 0c7-8 18-9 25-1-8-3-16-3-25 1Zm0 0c-9-2-17 3-19 11 5-6 11-9 19-11Zm0 0c8-1 16 4 17 12-4-6-9-10-17-12Z"/></g></svg>`);
      const [c, g] = canvas(560, 400);
      g.drawImage(img, 0, 0, 560, 400);
      return out(c, 0.86);
    });
    save('bible', 'story', story);
    // One small map for every journey in the list.
    const thumbs = await page.evaluate(async () => {
      const [{ BibleMap, loadBibleMap }, { JOURNEYS, stopsOf }, { routeStops }] = await Promise.all([import('/src/bible/map.ts'), import('/src/bible/journeys.ts'), import('/src/bible/screens/route.ts')]);
      const data = await loadBibleMap();
      const res = {};
      for (const j of JOURNEYS) {
        const box = document.createElement('div');
        box.style.cssText = 'position:fixed;left:0;top:0;width:116px;height:92px;z-index:9';
        document.body.appendChild(box);
        const map = new BibleMap(data, { interactive: false, scale: false });
        box.appendChild(map.el);
        await new Promise((r) => setTimeout(r, 60));
        const stops = stopsOf(j);
        map.setLabels(null);
        map.setRoute(routeStops(stops));
        void map.routeTo(stops.length - 1, 0);
        map.jumpToFrame(stops.map((s) => s.ll), 15, 40);
        await new Promise((r) => setTimeout(r, 160));
        res[j.id] = map.el.querySelector('canvas').toDataURL('image/webp', 0.78);
        map.destroy();
        box.remove();
      }
      return res;
    });
    for (const [n, d] of Object.entries(thumbs)) save('bible/journeys', n, d);
    await page.close();
  },
};

await Promise.all(Object.keys(draw).filter((k) => !only.length || only.includes(k)).map((k) => draw[k]()));
await browser.close();
await server.close();
