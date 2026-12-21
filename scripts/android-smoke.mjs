// Puts a test app on a connected Android emulator (or phone), starts it and plays a little: the
// things a browser test cannot see, such as the Back button, the phone's own voice and the app
// going to the background. Run by .github/workflows/android.yml:
//   node scripts/android-smoke.mjs <file.apk> <kids|grownup|bible> <folder for screenshots>
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';

const [apk, edition, shots] = process.argv.slice(2);
const pkg = `com.mikemadaniai.globehopper${{ kids: '', grownup: '.atlas', bible: '.footprints' }[edition]}.test`;
const title = { kids: 'Globe Hopper', grownup: 'Globe Hopper Atlas', bible: 'Footprints in the Scriptures' }[edition];
const adb = (...args) => execFileSync('adb', args, { encoding: 'utf8', maxBuffer: 1 << 26, timeout: 90_000 });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(what, fn, ms = 30_000) {
  const end = Date.now() + ms;
  for (;;) {
    let value;
    try {
      value = await fn();
    } catch (e) {
      if (e instanceof Gone) throw e;
      /* not yet */
    }
    if (value) return value;
    if (Date.now() > end) throw new Error(`waited too long: ${what}`);
    await wait(300);
  }
}

mkdirSync(shots, { recursive: true });
let n = 0;
function shot(name) {
  const png = execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 1 << 26, timeout: 90_000 });
  const file = `${++n}-${name}.png`;
  writeFileSync(`${shots}/${file}`, png);
  if (process.env.PRINT_SCREENSHOTS) console.log(`@@SHOT ${edition}-${file}\n${png.toString('base64').replace(/(.{4000})/g, '$1\n')}\n@@END`);
}

// ---- talk to the page inside the app (test apps allow it) over the browser's debugging protocol
let send;
async function connect() {
  const pid = await until('the app to start', () => adb('shell', 'pidof', pkg).trim());
  await until('the page', () => adb('shell', 'cat', '/proc/net/unix').includes(`webview_devtools_remote_${pid}`));
  adb('forward', 'tcp:9333', `localabstract:webview_devtools_remote_${pid}`);
  const page = await until('the page to open', async () => (await (await fetch('http://127.0.0.1:9333/json')).json()).find((t) => t.type === 'page' && t.url.startsWith('https://localhost')));
  const ws = new WebSocket(page.webSocketDebuggerUrl.replace(/^ws:\/\/[^/]*/, 'ws://127.0.0.1:9333'));
  await new Promise((ok, no) => ((ws.onopen = ok), (ws.onerror = no)));
  let id = 0;
  let gone = false;
  const waiting = new Map();
  // The page went away: its process ended, unless this script stopped the app itself.
  ws.onclose = () => {
    gone = true;
    for (const answer of waiting.values()) answer({ error: { message: 'the app went away' } });
    waiting.clear();
  };
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id) (waiting.get(m.id)?.(m), waiting.delete(m.id));
    else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
  };
  send = (method, params = {}) => new Promise((ok) => {
    if (gone) return ok({ error: { message: 'the app went away' } });
    waiting.set(++id, ok);
    ws.send(JSON.stringify({ id, method, params }));
  });
  await send('Runtime.enable');
}
const errors = [];
class Gone extends Error {}
async function run(expression) {
  const { result, error } = await send('Runtime.evaluate', { expression: `(async () => (${expression}))()`, awaitPromise: true, returnByValue: true, userGesture: true });
  if (error?.message === 'the app went away') throw new Gone(error.message);
  if (error || result.exceptionDetails) throw new Error(`${expression}: ${error?.message ?? result.exceptionDetails.exception?.description}`);
  return result.result.value;
}
const seen = (sel) => run(`!!document.querySelector(${JSON.stringify(sel)})`);
const on = (screen) => until(`the ${screen} screen`, () => run(`document.getElementById('app').dataset.screen === '${screen}'`));
async function tap(sel, which = 'at(0)') {
  await until(sel, () => run(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].${which}; if (!e || e.disabled) return false; e.click(); return true; })()`));
  await wait(700);
}
const back = () => adb('shell', 'input', 'keyevent', 'KEYCODE_BACK');
/** Whether it comes true in good time (a rented emulator can be slow, so no fixed pauses). */
const soon = (fn) => until('', fn, 15_000).then(() => true, (e) => { if (e instanceof Gone) throw e; return false; });
const isOn = (screen) => soon(() => run(`document.getElementById('app').dataset.screen === '${screen}'`));
/** Everything that moves into place has arrived. */
const settled = async () => {
  await soon(() => run("document.getAnimations().every((a) => a.playState !== 'running' || a.effect.getTiming().iterations === Infinity)"));
  await run('new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true))))');
  await wait(1500);
};
const inFront = () => adb('shell', 'dumpsys', 'activity', 'activities').split('\n').some((l) => /ResumedActivity/.test(l) && l.includes(pkg));
function check(ok, what) {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`);
  if (!ok) process.exitCode = 1;
}
/** What the phone itself says about it: this app, its web view, and anything stopped for memory. */
function phoneLog(lines) {
  const told = adb('logcat', '-d', '-b', 'all')
    .split('\n')
    .filter((l) => !/AppsFilter|auditd|avc:|Handling local request|Registering plugin/.test(l) && (l.includes(pkg) || /chromium|Capacitor|lowmemorykiller|lmkd|am_kill|am_proc_died|am_crash|am_anr|input_interaction|FATAL|F DEBUG|libc +:/.test(l)));
  console.log(`---- the phone's log\n${told.slice(-lines).map((l) => l.slice(0, 300)).join('\n')}\n----`);
}

try {
  // A brand-new emulator may still be setting itself up, with no home screen for an app to give way to.
  adb('shell', 'settings', 'put', 'global', 'device_provisioned', '1');
  adb('shell', 'settings', 'put', 'secure', 'user_setup_complete', '1');
  await until("the phone's home screen", () => {
    adb('shell', 'input', 'keyevent', 'KEYCODE_HOME');
    return adb('shell', 'dumpsys', 'activity', 'activities').split('\n').some((l) => /ResumedActivity/.test(l) && /launcher/i.test(l) && !/FallbackHome/.test(l));
  }, 90_000);
  adb('install', '-r', apk);
  adb('logcat', '-c');
  adb('shell', 'am', 'start', '-W', '-n', `${pkg}/com.mikemadaniai.globehopper.MainActivity`);
  await connect();
  await until('the first screen', () => seen('.btn-play'), 60_000);
  if (edition === 'bible') {
    // The map on the title screen comes from a file, a moment after the rest.
    const drawn = await until('the map on the title screen', () => run("(() => { const c = document.querySelector('.splash-map canvas'); return c && c.width > 300 && c.getContext('2d').getImageData(c.width / 2, c.height / 2, 1, 1).data[3] > 0 && Math.round(performance.now()); })()"));
    console.log(`     the map was drawn ${drawn} ms after the page began`);
  }
  await settled();
  shot('title');
  check((await run('document.title')) === title, `opens as ${title}`);
  console.log('     web view', await run('navigator.userAgent.match(/Chrome\\/\\S+/)?.[0]'), '| top of the screen', await run("getComputedStyle(document.documentElement).getPropertyValue('--safe-area-inset-top')"));
  check((await run('navigator.serviceWorker ? (await navigator.serviceWorker.getRegistrations()).length : 0')) === 0, 'does not keep a second copy of itself');

  await tap('.btn-play');
  await until('the new player window', () => seen('.name-input'));
  await run("(() => { const i = document.querySelector('.name-input'); i.value = 'Ada'; i.dispatchEvent(new Event('input', { bubbles: true })); })()");
  await tap('.sheet .btn-primary', 'at(-1)');
  await on('home');
  await settled();
  shot('home');

  await tap('.mini-tile', 'at(-1)');
  await on('stickers');
  await settled();
  shot('awards');
  back();
  check(await isOn('home'), 'Back leaves the awards');

  await tap('.mode-tile');
  await on('setup');
  await tap('.btn-big, .setup-footer .btn-primary, .btn-primary', 'at(-1)');
  await on('game');
  await until('the first question', () => run("document.querySelectorAll('.choice:not([disabled])').length > 1"), 45_000);
  await settled();
  shot('question');
  await tap('.choice:not([disabled])');
  await until('the answer', () => seen('.feedback.show'));
  await wait(900);
  shot('answer');
  back();
  check(await soon(() => seen('.sheet-backdrop.open .btn-danger')), 'Back in a game asks before leaving it');
  await wait(600);
  back();
  check((await soon(async () => !(await seen('.sheet-backdrop.open')))) && (await seen('.screen-game')), 'Back again closes the question and stays in the game');
  await wait(600);
  back();
  await tap('.sheet-backdrop.open .btn-danger');
  await on('home');

  if (edition !== 'bible') {
    await tap('.advanced-tile');
    await on('advanced');
    await run("document.querySelector('.screen-advanced .scroll')?.scrollTo(0, 0)");
    await settled();
    shot('challenges');
    back();
    await on('home');
  }

  // The phone's own voice, through the plugin. (An emulator may have no voices; a phone does.)
  const voices = await until('the voices', () => run("typeof speechSynthesis === 'undefined' ? 'none' : speechSynthesis.getVoices().length || (performance.now() > 60000 ? 'no voices' : 0)"), 90_000);
  console.log('     voices:', voices);
  check(voices !== 'none', "can use the phone's own voice");

  await wait(600);
  back();
  const away = await soon(() => !inFront());
  check(away, 'Back on the home screen puts the app away');
  if (!away) {
    shot('still-here');
    console.log('     on the page:', await run("[...document.querySelectorAll('.stage > .screen, .sheet-backdrop')].map((e) => e.className).join(' | ')"));
    console.log(adb('shell', 'dumpsys', 'window').split('\n').filter((l) => /mCurrentFocus|mFocusedApp/.test(l)).join('\n'));
    phoneLog(80);
  }
  adb('shell', 'am', 'start', '-W', '-n', `${pkg}/com.mikemadaniai.globehopper.MainActivity`);
  check((await soon(inFront)) && (await isOn('home')), 'and it comes back where it was');

  adb('shell', 'am', 'force-stop', pkg);
  adb('shell', 'am', 'start', '-W', '-n', `${pkg}/com.mikemadaniai.globehopper.MainActivity`);
  await connect();
  await until('the first screen again', () => seen('.btn-play'), 60_000);
  await tap('.btn-play');
  await until('the players', () => run("document.body.textContent.includes('Ada')"));
  check(true, 'remembers the player after a restart');
} catch (e) {
  check(false, String(e.message ?? e));
  try {
    shot('stopped-here');
  } catch {
    /* no picture either */
  }
}
check(errors.length === 0, `no errors on the page${errors.length ? `:\n${errors.join('\n')}` : ''}`);
const crash = adb('logcat', '-d', '-b', 'crash').trim();
check(!crash.includes(pkg), `no crash${crash.includes(pkg) ? `:\n${crash.slice(0, 4000)}` : ''}`);
if (process.exitCode) phoneLog(160);
process.exit(process.exitCode ?? 0);
