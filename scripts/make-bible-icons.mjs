// Renders scripts/assets/bible-icon.svg to the icons of Lands of Milk and Honey (uses the preinstalled Playwright).
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';

const svg = readFileSync(new URL('./assets/bible-icon.svg', import.meta.url), 'utf8');
// The two halves of the drawing: the land behind, and the pin in front.
const BACK = /<g id="back">[\s\S]*?<\/g>/;
const FRONT = /(?<=<\/g>)[\s\S]*(?=<\/svg>)/;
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
  // For the icon a phone cuts to its own shape: the land reaches the edges, the pin stays well inside them.
  const at = (art, px) => `<div style="position:absolute;inset:0;display:grid;place-items:center">${art.replace('<svg ', `<svg width="${px}" height="${px}" `)}</div>`;
  const art = pad ? at(svg.replace(FRONT, ''), size) + at(svg.replace(BACK, ''), Math.round(size * (1 - pad * 2))) : at(svg, size);
  await page.setContent(`<html><body style="margin:0;background:#f2a51f">${art}</body></html>`);
  await page.screenshot({ path: out + name, omitBackground: false });
  console.log('wrote', name);
}
await browser.close();
