// Renders scripts/assets/bible-icon.svg to the icons of Footprints in the Scriptures (uses the preinstalled Playwright).
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';

const svg = readFileSync(new URL('./assets/bible-icon.svg', import.meta.url), 'utf8');
const out = new URL('../public/icons/', import.meta.url).pathname;
const browser = await chromium.launch();
const page = await browser.newPage();
for (const [name, size, pad] of [
  ['bible-512.png', 512, 0],
  ['bible-192.png', 192, 0],
  ['bible-apple-touch.png', 180, 0],
  ['bible-maskable-512.png', 512, 0.1],
]) {
  await page.setViewportSize({ width: size, height: size });
  const inner = Math.round(size * (1 - pad * 2));
  await page.setContent(
    `<html><body style="margin:0;background:#1a120b;display:grid;place-items:center;width:${size}px;height:${size}px">` +
      `<div style="width:${inner}px;height:${inner}px">${svg.replace('<svg ', `<svg width="${inner}" height="${inner}" `)}</div></body></html>`,
  );
  await page.screenshot({ path: out + name, omitBackground: false });
  console.log('wrote', name);
}
await browser.close();
