// Draws the icons of the three Android apps into android/app/src/<app>/res (uses the preinstalled
// Playwright). An Android icon is two layers, a picture on a background, which each phone cuts to
// its own shape (a circle, a rounded square): the picture stays inside the middle two thirds.
import { chromium } from 'playwright';
import { mkdirSync, readFileSync } from 'node:fs';

const read = (name) => readFileSync(new URL(`./assets/${name}`, import.meta.url), 'utf8');
/** The drawing without the full-size square behind it. */
const cut = (svg) => {
  const out = svg.replace(/<rect width="(512|1024)" height="\1" fill="url\(#\w+\)"\/>/, '');
  if (out === svg) throw new Error('could not find the background of the drawing');
  return out;
};
const ATLAS = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><g fill="none" stroke="#eef1ff" stroke-width="10">
  <circle cx="200" cy="200" r="117"/><ellipse cx="200" cy="200" rx="48" ry="117"/><path d="M83 200h234M99 141.5h202M99 258.5h202"/></g></svg>`;

const HONEY = read('bible-icon.svg');

const APPS = [
  { app: 'kids', art: cut(read('icon.svg')), size: 0.6, background: 'linear-gradient(#2aa4ff 15%, #9fdcff 85%)' },
  { app: 'atlas', art: ATLAS, size: 0.74, background: '#0b1f5f' },
  { app: 'milkhoney', art: HONEY.replace(/<g id="back">[\s\S]*?<\/g>/, ''), size: 0.72, background: `url('data:image/svg+xml;base64,${Buffer.from(HONEY.replace(/(?<=<\/g>)[\s\S]*(?=<\/svg>)/, '')).toString('base64')}') center / cover` },
];

const browser = await chromium.launch();
const page = await browser.newPage();
const draw = async (path, px, html) => {
  await page.setViewportSize({ width: px, height: px });
  await page.setContent(`<html><body style="margin:0;background:transparent">${html}</body></html>`);
  await page.screenshot({ path, omitBackground: true });
};

for (const { app, art, size, background } of APPS) {
  const dir = new URL(`../android/app/src/${app}/res/mipmap-xxxhdpi/`, import.meta.url).pathname;
  mkdirSync(dir, { recursive: true });
  // 108dp and 72dp at the sharpest density; Android scales them down for other screens.
  const [full, seen] = [432, 288];
  const layer = (inner) => `<div style="width:${full}px;height:${full}px;display:grid;place-items:center">${inner}</div>`;
  const picture = art.replace('<svg ', `<svg width="${full * size}" height="${full * size}" `);
  await draw(`${dir}ic_launcher_foreground.png`, full, layer(picture));
  await draw(`${dir}ic_launcher_background.png`, full, `<div style="width:${full}px;height:${full}px;background:${background}"></div>`);
  // Android 7 has no layers: one finished picture, cut to a circle, showing what a newer phone shows.
  const edge = (full - seen) / 2;
  await draw(
    `${dir}ic_launcher.png`,
    seen,
    `<div style="width:${seen}px;height:${seen}px;border-radius:50%;overflow:hidden"><div style="margin:-${edge}px;width:${full}px;height:${full}px;background:${background}">${layer(picture)}</div></div>`,
  );
  console.log('wrote', app);
}
await browser.close();
