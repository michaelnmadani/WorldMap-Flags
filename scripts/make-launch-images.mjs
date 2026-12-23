// Renders the launch pictures an iPhone shows while Atlas or Lands of Milk and Honey opens from
// the Home Screen (Safari → Share → Add to Home Screen), and lists them in atlas.html and bible.html.
// Without its own picture, a page added to the Home Screen can open on another edition's artwork.
// Uses the preinstalled Playwright:  node scripts/make-launch-images.mjs
import { chromium } from 'playwright';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url).pathname;
const out = root + 'public/launch/';
mkdirSync(out, { recursive: true });

// Portrait iPhone screens: [CSS width, CSS height, pixel ratio]. Every iPhone since the iPhone 8 / SE.
const SCREENS = [
  [440, 956, 3], // 16 Pro Max, 17 Pro Max
  [402, 874, 3], // 16 Pro, 17, 17 Pro
  [420, 912, 3], // Air
  [430, 932, 3], // 14 Pro Max, 15 Plus / Pro Max, 16 Plus
  [393, 852, 3], // 14 Pro, 15, 15 Pro, 16, 16e
  [428, 926, 3], // 12 / 13 Pro Max, 14 Plus
  [390, 844, 3], // 12, 13, 14, 12 / 13 Pro
  [375, 812, 3], // X, XS, 11 Pro, 12 / 13 mini
  [414, 896, 3], // XS Max, 11 Pro Max
  [414, 896, 2], // XR, 11
  [414, 736, 3], // 8 Plus
  [375, 667, 2], // 8, SE (2nd and 3rd)
];

// Atlas: the white line globe from its iPhone app's launch picture. Lands of Milk and Honey: the honey
// dripping from the top, as on its title screen, and its icon with rounded corners.
const atlasGlobe = 'data:image/png;base64,' + readFileSync(root + 'store/atlas/splash-2732.png').toString('base64');
const honeyIcon = readFileSync(root + 'scripts/assets/bible-icon.svg', 'utf8');
const honeyDrip = readFileSync(root + 'src/bible/screens/splash.ts', 'utf8').match(/const HONEY = `([\s\S]*?)\n\$\{/)[1] + '</svg>';
const EDITIONS = {
  atlas: {
    page: 'atlas.html',
    background: '#06113c',
    // The globe fills 468 of the picture's 2732 pixels: scale the whole picture so it is 38% of the width.
    art: (w) => {
      const size = Math.round((w * 0.38 * 2732) / 468);
      return `<img src="${atlasGlobe}" style="width:${size}px;height:${size}px;flex:none">`;
    },
  },
  bible: {
    page: 'bible.html',
    background: 'linear-gradient(#fffaf0, #fff4da 55%, #ffe6ae)',
    art: (w) => {
      const size = Math.round(w * 0.4);
      return (
        `<div style="position:absolute;top:0;left:0;width:${w}px;height:${Math.round((w * 150) / 420)}px">${honeyDrip.replace('<svg ', '<svg width="100%" height="100%" ')}</div>` +
        honeyIcon.replace('<svg ', `<svg width="${size}" height="${size}" style="flex:none;border-radius:${Math.round(size * 0.23)}px" `)
      );
    },
  },
};

const browser = await chromium.launch();
const page = await browser.newPage();
for (const [name, ed] of Object.entries(EDITIONS)) {
  const links = [];
  for (const [cw, ch, dpr] of SCREENS) {
    const w = cw * dpr;
    const h = ch * dpr;
    const file = `${name}-${w}x${h}.png`;
    await page.setViewportSize({ width: w, height: h });
    await page.setContent(
      `<html><body style="margin:0;background:${ed.background};width:${w}px;height:${h}px;display:flex;align-items:center;justify-content:center;overflow:hidden">${ed.art(w)}</body></html>`,
    );
    await page.waitForTimeout(50);
    await page.screenshot({ path: out + file });
    links.push(
      `    <link rel="apple-touch-startup-image" href="./launch/${file}" media="(device-width: ${cw}px) and (device-height: ${ch}px) and (-webkit-device-pixel-ratio: ${dpr}) and (orientation: portrait)" />`,
    );
  }
  const html = readFileSync(root + ed.page, 'utf8');
  const block = `    <!-- launch images: written by scripts/make-launch-images.mjs -->\n${links.join('\n')}\n    <!-- /launch images -->`;
  const marked = /    <!-- launch images[\s\S]*?<!-- \/launch images -->/;
  const next = marked.test(html) ? html.replace(marked, block) : html.replace(/(\s*<link rel="apple-touch-icon"[^>]*>)/, `$1\n${block}`);
  writeFileSync(root + ed.page, next);
  console.log(`wrote ${links.length} launch pictures for ${ed.page}`);
}
await browser.close();
