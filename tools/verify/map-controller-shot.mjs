// The world map with a PlayStation controller on a TV (src/worldwalk/padmap.js): the real game at 1920x1080 with ?tv=1 and a stand-in
// DualSense, on today's map and ?landscape=1, a fresh save and an all-open one. One scripted session each: the map opens, three places by
// pushes, a shut place's card, Triangle to the balloon and its card, back out, the list (Square) and go. Its own dev server.
//   node tools/verify/map-controller-shot.mjs [today,landscape] [fresh,full]
// Pictures go to tools/verify/map-controller-pics/ (gitignored), with sheet.png. Headless shell or $WW_CHROME only.
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { connect, evaluate, readPort } from '../../scripts/record-page.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = resolve(ROOT, 'tools/verify/map-controller-pics', process.argv[4] ?? '');
mkdirSync(OUT, { recursive: true });
const MAPS = (process.argv[2] ?? 'today,landscape').split(',');
const SAVES = (process.argv[3] ?? 'fresh,full').split(',');
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME');
mkdirSync(OUT, { recursive: true });
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
const W = 1920, H = 1080;
// A stand-in DualSense (standard mapping), kept visible, with a frame counter so a press is held for frames, not milliseconds.
const PAD = `window.__pad = { id: 'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)', index: 0, connected: true, mapping: 'standard', timestamp: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })) };
Object.defineProperty(navigator, 'getGamepads', { value: () => [window.__pad.on ? window.__pad : null] });
Object.defineProperty(document, 'visibilityState', { get: () => 'visible' }); Object.defineProperty(document, 'hidden', { get: () => false });
window.__frames = 0; (function tick() { window.__frames++; requestAnimationFrame(tick); })();
window.__shakes = 0; new MutationObserver((ms) => { for (const m of ms) if (m.target.classList?.contains('wwm-shake')) window.__shakes++; }).observe(document, { subtree: true, attributes: true, attributeFilter: ['class'] });`;
const SEED = (/** @type {string} */ kind) => `(async () => {
  const { createProgression, CATALOG } = await import('/src/progression.js');
  const m = new Map();
  const s = JSON.parse(JSON.stringify(createProgression({ getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }).state));
  if (${JSON.stringify(kind)} === 'full') { const ids = Object.keys(CATALOG.areas); Object.assign(s, { points: 5000, lifetimePoints: 9000, visits: 60 }); s.unlocked.areas = ids; for (const a of ids) s.walks[a] = 9; }
  localStorage.clear();
  localStorage.setItem('whisker-walk-save', JSON.stringify(s));
})()`;
const OPEN = '[data-dr-sheet="places"], .dr-where-card, [data-hb-sheet="places"]';
// what the map shows: the lit place, the card's heading and chosen button, the list, the strip
const LOOK = `(() => { const t = (e) => (e?.getAttribute?.('aria-label') || e?.textContent || '').trim().replace(/\\s+/g, ' ').slice(0, 60);
  const card = document.querySelector('.wwm-card-slot'), list = document.querySelector('.wwm-list-slot');
  const strip = document.querySelector('.wwm-padstrip');
  return { lit: [...document.querySelectorAll('.wwm-lit')].map((e) => e.getAttribute('data-wwm-stop') || (e.hasAttribute('data-tour-balloon') ? 'balloon' : t(e))).join(','),
    card: card?.childElementCount ? t(card.firstElementChild).slice(0, 50) : '', list: !!list?.childElementCount, focus: t(document.activeElement),
    strip: strip ? getComputedStyle(strip).display !== 'none' && getComputedStyle(strip).fontSize : 'none', shakes: window.__shakes,
    dialog: [...document.querySelectorAll('[data-pad-layer]:not([hidden])')].filter((e) => e.getClientRects().length).map((e) => t(e).slice(0, 30)).join(' | '), padFocus: document.body.classList.contains('pad-focus') };
})()`;

const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const base = /** @type {string} */ (server.resolvedUrls?.local[0]).replace(/\/$/, '');
const shots = [];

async function run(/** @type {string} */ map, /** @type {string} */ save) {
  const name = `${map}-${save}`;
  const profile = mkdtempSync(join(tmpdir(), 'mapctl-'));
  const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profile, `--window-size=${W},${H}`, '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--hide-scrollbars', '--mute-audio', '--no-first-run', 'about:blank'], { stdio: 'ignore' });
  try {
    const port = await readPort(profile);
    const target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
    const cdp = await connect(target.webSocketDebuggerUrl);
    await cdp.send('Runtime.enable');
    await cdp.send('Page.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
    await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: PAD });
    const ev = (/** @type {string} */ x) => evaluate(cdp, x);
    const url = `${base}/?tv=1${map === 'landscape' ? '&landscape=1' : ''}`;
    await cdp.send('Page.navigate', { url });
    const T0 = Date.now(), step = (/** @type {string} */ s) => console.log(name, 'at', Math.round((Date.now() - T0) / 1000) + 's', s);
    const until = async (/** @type {string} */ x, ms = 240000) => { const end = Date.now() + ms; while (!(await ev(x))) { if (Date.now() > end) return false; await sleep(250); } return true; };
    await until(`!!document.querySelector('${OPEN}')`);
    step('page up'); await ev(SEED(save));
    await cdp.send('Page.navigate', { url });
    await sleep(1000);
    if (!(await until(`!!document.querySelector('${OPEN}')`))) throw new Error(name + ': no Change place');
    await sleep(2000);
    const frames = async (/** @type {number} */ n) => { const f0 = await ev('window.__frames'); await until(`window.__frames >= ${f0 + n}`, 120000); };
    const pad = async (/** @type {number} */ i, hold = 4) => { await ev(`(window.__pad.on = true, window.__pad.buttons[${i}] = { pressed: true, touched: true, value: 1 }, window.__pad.timestamp++)`); await frames(hold); await ev(`(window.__pad.buttons[${i}] = { pressed: false, touched: false, value: 0 }, window.__pad.timestamp++)`); await frames(3); };
    const shot = async (/** @type {string} */ step) => { const s = await cdp.send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: W, height: H, scale: 1 } }); const f = `${name}-${step}`; writeFileSync(join(OUT, f + '.png'), Buffer.from(s.data, 'base64')); shots.push(f); };
    const log = async (/** @type {string} */ what) => console.log(name, what.padEnd(26), JSON.stringify(await ev(LOOK)));
    let shook = 0; // (a shake: the lit place says "no road that way")
    const settle = async () => { await until(`!!document.querySelector('.wwm-card-slot')?.childElementCount || !!document.querySelector('#tour-atlas:not([hidden])')?.getClientRects().length || window.__shakes > ${shook}`, 180000); shook = await ev('window.__shakes'); await frames(6); };

    for (let i = 0; i < 8; i++) { // (a fresh save's first-visit present on the home screen: not the map's, so opened by script)
      const b = await ev(`(() => { const b = document.querySelector('[data-vc="open"], [data-vc="done"], .join-moment-later'); if (b) b.click(); return !!b; })()`);
      if (!b && i > 2) break;
      await frames(15);
    }
    step('home up'); await ev(`document.querySelector('${OPEN}').click()`);
    if (!(await until(`!!document.querySelector('[data-wwm] [data-wwm-stop]')`))) throw new Error(name + ': no map');
    await frames(20);
    step('map up'); await pad(11); // (R3, back to the cat: the first press shows the pad is in use)
    await log('first press'); // (it only arms the pad: a press already down when a pad appears is not taken)
    await pad(11); await frames(10);
    await until(`!!document.querySelector('.wwm[data-pad-own]')`, 60000);
    await frames(10);
    await log('opened');
    await shot('1-open');
    // three places by pushes
    const been = new Set();
    for (const d of [15, 12, 14, 13, 15, 12, 14, 13, 15, 15, 12, 12]) {
      if (been.size >= 3) break;
      await pad(d);
      await settle();
      const look = await ev(LOOK);
      await log(`push ${({ 12: 'up', 13: 'down', 14: 'left', 15: 'right' })[d]}`);
      if (look.card && !been.has(look.card)) { been.add(look.card); if (been.size === 1) await shot('2-push'); }
      if (/paw|locked|shut|open it|spend/i.test(look.card) && !shots.includes(`${name}-3-shut`)) await shot('3-shut');
      if (look.card || look.dialog) await pad(1); // (Circle: the card or the World Tour shuts; with neither it would go home)
    }
    await pad(3); // Triangle: the balloon
    await settle();
    await log('triangle');
    await shot('4-balloon');
    await pad(15); // the ring moves along the stops (Cross would fly: not here)
    await frames(30);
    await log('tour: right');
    await shot('5-balloon-ring');
    await pad(1); // Circle: one step back, to the map
    await frames(10);
    await log('circle');
    await pad(2); // Square: the list
    await until(`!!document.querySelector('.wwm-list-slot')?.childElementCount`, 60000);
    await frames(6);
    await log('square');
    await shot('6-list');
    await pad(13); await pad(13);
    await log('list down twice');
    await pad(0);
    await settle();
    await log('list go');
    await shot('7-list-go');
    await pad(4); await settle(); await log('L1');
    await pad(5); await settle(); await log('R1');
    cdp.close();
  } finally {
    chrome.kill('SIGKILL');
    await sleep(300);
    rmSync(profile, { recursive: true, force: true });
  }
}

try {
  for (const map of MAPS) for (const save of SAVES) await run(map, save).catch((e) => { console.error(e.message); process.exitCode = 1; });
} finally { await server.close(); }

// The sheet: every picture, small, on one page.
const png = (/** @type {string} */ f) => `<figure><figcaption>${f}</figcaption><img src="data:image/png;base64,${readFileSync(join(OUT, f + '.png')).toString('base64')}"></figure>`;
writeFileSync(join(OUT, 'sheet.html'), '<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:8px;background:#10151f;color:#f1e0c2;font:700 13px system-ui;display:flex;flex-wrap:wrap;gap:8px;width:1184px}figure{margin:0}img{display:block;width:384px}</style>' + shots.map(png).join(''));
const sheetH = 16 + Math.ceil(shots.length / 3) * 245;
await new Promise((r) => spawn(CHROME, ['--headless=new', '--hide-scrollbars', '--no-first-run', `--window-size=1200,${sheetH}`, '--screenshot=' + join(OUT, 'sheet.png'), 'file://' + join(OUT, 'sheet.html')], { stdio: 'ignore' }).on('exit', r));
console.log('pictures:', shots.length, OUT);
