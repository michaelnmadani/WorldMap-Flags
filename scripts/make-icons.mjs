// Renders scripts/assets/icon.svg to the PNG icons the PWA needs (uses the preinstalled Playwright).
import { chromium } from 'playwright';
import { existsSync, readFileSync } from 'node:fs';

const svg = readFileSync(new URL('./assets/icon.svg', import.meta.url), 'utf8');
const out = new URL('../public/icons/', import.meta.url).pathname;
const browser = await chromium.launch();
const page = await browser.newPage();
for (const [name, size, pad] of [
  ['icon-512.png', 512, 0],
  ['icon-192.png', 192, 0],
  ['apple-touch-icon.png', 180, 0],
  ['icon-maskable-512.png', 512, 0.1],
]) {
  await page.setViewportSize({ width: size, height: size });
  const inner = Math.round(size * (1 - pad * 2));
  await page.setContent(
    `<html><body style="margin:0;background:#2aa4ff;display:grid;place-items:center;width:${size}px;height:${size}px">` +
      `<div style="width:${inner}px;height:${inner}px">${svg.replace('<svg ', `<svg width="${inner}" height="${inner}" `)}</div></body></html>`,
  );
  await page.screenshot({ path: out + name, omitBackground: false });
  console.log('wrote', name);
}

// The native iPhone app (ios/): a 1024px icon with no transparency, and the launch picture.
const ios = new URL('../ios/App/App/Assets.xcassets/', import.meta.url).pathname;
if (existsSync(ios)) {
  await page.setViewportSize({ width: 1024, height: 1024 });
  await page.setContent(
    `<html><body style="margin:0;background:#2aa4ff;width:1024px;height:1024px">${svg.replace('<svg ', '<svg width="1024" height="1024" ')}</body></html>`,
  );
  await page.screenshot({ path: ios + 'AppIcon.appiconset/AppIcon-512@2x.png', omitBackground: false });
  console.log('wrote iOS app icon');
  await page.setViewportSize({ width: 2732, height: 2732 });
  await page.setContent(
    `<html><body style="margin:0;background:#1b2a6b;display:grid;place-items:center;width:2732px;height:2732px">` +
      `<div style="width:560px;height:560px;border-radius:124px;overflow:hidden">${svg.replace('<svg ', '<svg width="560" height="560" ')}</div></body></html>`,
  );
  for (const name of ['splash-2732x2732.png', 'splash-2732x2732-1.png', 'splash-2732x2732-2.png']) {
    await page.screenshot({ path: ios + 'Splash.imageset/' + name, omitBackground: false });
  }
  console.log('wrote iOS launch picture');
}
await browser.close();
