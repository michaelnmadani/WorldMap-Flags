// Puts a test app on a connected Android emulator (or phone), starts it and plays a little: the
// things a browser test cannot see, such as the Back button, the phone's own voice and the app
// going to the background. Run by .github/workflows/android.yml:
//   node scripts/android-smoke.mjs <file.apk> <kids|grownup|bible> <folder for screenshots>
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';

const [apk, edition, shots] = process.argv.slice(2);
const pkg = `com.mikemadaniai.globehopper${{ kids: '', grownup: '.atlas', bible: '.footprints' }[edition]}.test`;
const title = { kids: 'Globe Hopper', grownup: 'Globe Hopper Atlas', bible: 'Footprints in the Scriptures' }[edition];
const adb = (...args) => execFileSync('adb', args, { encoding: 'utf8', maxBuffer: 1 << 26 });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(what, fn, ms = 30_000) {
  const end = Date.now() + ms;
  for (;;) {
    let value;
    try {
      value = await fn();
    } catch {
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
  const png = execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 1 << 26 });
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
  const waiting = new Map();
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id) waiting.get(m.id)?.(m);
    else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
  };
  send = (method, params = {}) => new Promise((ok) => (waiting.set(++id, ok), ws.send(JSON.stringify({ id, method, params }))));
  await send('Runtime.enable');
}
const errors = [];
async function run(expression) {
  const { result, error } = await send('Runtime.evaluate', { expression: `(async () => (${expression}))()`, awaitPromise: true, returnByValue: true, userGesture: true });
  if (error || result.exceptionDetails) throw new Error(`${expression}: ${error?.message ?? result.exceptionDetails.exception?.description}`);
  return result.result.value;
}
const seen = (sel) => run(`!!document.querySelector(${JSON.stringify(sel)})`);
const on = (screen) => until(`the ${screen} screen`, () => run(`document.getElementById('app').dataset.screen === '${screen}'`));
async function tap(sel, which = 'at(0)') {
  await until(sel, () => run(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].${which}; if (!e || e.disabled) return false; e.click(); return true; })()`));
  await wait(700);
}
const back = async () => (adb('shell', 'input', 'keyevent', 'KEYCODE_BACK'), await wait(900));
const inFront = () => adb('shell', 'dumpsys', 'activity', 'activities').split('\n').some((l) => /ResumedActivity/.test(l) && l.includes(pkg));
function check(ok, what) {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`);
  if (!ok) process.exitCode = 1;
}

try {
  adb('install', '-r', apk);
  adb('logcat', '-c');
  adb('shell', 'am', 'start', '-W', '-n', `${pkg}/com.mikemadaniai.globehopper.MainActivity`);
  await connect();
  await until('the first screen', () => seen('.btn-play'), 60_000);
  await wait(2500);
  shot('title');
  check((await run('document.title')) === title, `opens as ${title}`);
  console.log('     web view', await run('navigator.userAgent.match(/Chrome\\/\\S+/)?.[0]'), '| top of the screen', await run("getComputedStyle(document.documentElement).getPropertyValue('--safe-area-inset-top')"));
  check((await run('navigator.serviceWorker ? (await navigator.serviceWorker.getRegistrations()).length : 0')) === 0, 'does not keep a second copy of itself');

  await tap('.btn-play');
  await until('the new player window', () => seen('.name-input'));
  await run("(() => { const i = document.querySelector('.name-input'); i.value = 'Ada'; i.dispatchEvent(new Event('input', { bubbles: true })); })()");
  await tap('.sheet .btn-primary', 'at(-1)');
  await on('home');
  await wait(800);
  shot('home');

  await tap('.mini-tile', 'at(-1)');
  await on('stickers');
  await wait(1200);
  shot('awards');
  await back();
  check((await run("document.getElementById('app').dataset.screen")) === 'home', 'Back leaves the awards');

  await tap('.mode-tile');
  await on('setup');
  await tap('.btn-big, .setup-footer .btn-primary, .btn-primary', 'at(-1)');
  await on('game');
  await until('the first question', () => run("document.querySelectorAll('.choice:not([disabled])').length > 1"), 45_000);
  await wait(1500);
  shot('question');
  await tap('.choice:not([disabled])');
  await until('the answer', () => seen('.feedback.show'));
  await wait(900);
  shot('answer');
  await back();
  check(await seen('.sheet-backdrop.open .btn-danger'), 'Back in a game asks before leaving it');
  await back();
  check(!(await seen('.sheet-backdrop.open')) && (await seen('.screen-game')), 'Back again closes the question and stays in the game');
  await back();
  await tap('.sheet-backdrop.open .btn-danger');
  await on('home');

  if (edition !== 'bible') {
    await tap('.advanced-tile');
    await on('advanced');
    await run("document.querySelector('.screen-advanced .scroll')?.scrollTo(0, 0)");
    shot('challenges');
    await back();
  }

  // The phone's own voice, through the plugin. (An emulator may have no voices; a phone does.)
  const voices = await until('the voices', () => run("typeof speechSynthesis === 'undefined' ? 'none' : speechSynthesis.getVoices().length || (performance.now() > 60000 ? 'no voices' : 0)"), 90_000);
  console.log('     voices:', voices);
  check(voices !== 'none', "can use the phone's own voice");

  await back();
  await wait(1200);
  check(!inFront(), 'Back on the home screen puts the app away');
  adb('shell', 'am', 'start', '-W', '-n', `${pkg}/com.mikemadaniai.globehopper.MainActivity`);
  await wait(1500);
  check(inFront() && (await run("document.getElementById('app').dataset.screen")) === 'home', 'and it comes back where it was');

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
process.exit(process.exitCode ?? 0);
