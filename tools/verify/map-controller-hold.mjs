// The world map with a pad, held the naive way (brief map-controller-hold): at 1280x800, a stand-in DualSense, an all-open save with the
// Redwood Fog on, on today's map and ?landscape=1. Ten far trips per map, the left stick alone held straight at the goal (TRIP below):
// seconds, hops, path; where the button strip sits; the stick held left at the Redwood Fog's edge; Cross.
//   node tools/verify/map-controller-hold.mjs [today,landscape]
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { connect, evaluate, readPort } from '../../scripts/record-page.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = resolve(ROOT, 'tools/verify/map-controller-hold-pics');
mkdirSync(OUT, { recursive: true });
const MAPS = (process.argv[2] ?? 'today,landscape').split(',');
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME');
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
const W = 1280, H = 800;
const blank = () => ({ index: 0, connected: true, mapping: 'standard', timestamp: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })) });
const PAD = `window.__pads = [Object.assign(${JSON.stringify(blank())}, { id: 'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)' }),
  Object.assign(${JSON.stringify(blank())}, { index: 1, id: 'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)' }),
  Object.assign(${JSON.stringify(blank())}, { index: 2, mapping: '', id: 'Generic USB Joystick (Vendor: 0079 Product: 0006)' })];
window.__pad = window.__pads[0]; window.__pad.on = false;
Object.defineProperty(navigator, 'getGamepads', { value: () => window.__pads.map((p) => (p.on ? p : null)) });
Object.defineProperty(document, 'visibilityState', { get: () => 'visible' }); Object.defineProperty(document, 'hidden', { get: () => false });
window.__frames = 0; (function tick() { window.__frames++; requestAnimationFrame(tick); })();`;
const SEED = `(async () => {
  const { createProgression, CATALOG } = await import('/src/progression.js');
  const m = new Map();
  const s = JSON.parse(JSON.stringify(createProgression({ getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }).state));
  const ids = Object.keys(CATALOG.areas); Object.assign(s, { points: 5000, lifetimePoints: 9000, visits: 60 }); s.unlocked.areas = ids; for (const a of ids) s.walks[a] = 9;
  localStorage.clear(); localStorage.setItem('whisker-walk-save', JSON.stringify(s));
})()`;
const OPEN = '[data-dr-sheet="places"], .dr-where-card, [data-hb-sheet="places"]';
// where things are on screen: every stop (open or not), the lit one, the card's heading, names that overlap, the smallest name
const LOOK = `(() => {
  const r = (e) => { const b = e.getBoundingClientRect(); return b.width && b.height && b.right > 0 && b.bottom > 0 && b.left < innerWidth && b.top < innerHeight ? b : null; };
  const stops = [...document.querySelectorAll('[data-wwm] [data-wwm-stop]')].map((e) => { const q = (e.querySelector('.wwm-pin') ?? e).getBoundingClientRect(), b = q.width ? q : null; return { id: e.getAttribute('data-wwm-stop'), open: !e.classList.contains('can') && !/locked/i.test(e.textContent || ''), x: b ? b.x + b.width / 2 : null, y: b ? b.y + b.height / 2 : null }; });
  const names = [...document.querySelectorAll('[data-wwm] .wwm-name')].filter((e) => getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).display !== 'none' && +getComputedStyle(e).opacity > 0.2).map((e) => [r(e), parseFloat(getComputedStyle(e).fontSize)]).filter(([b]) => b);
  let overlaps = 0; for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) { const a = names[i][0], b = names[j][0]; if (a.left < b.right - 2 && b.left < a.right - 2 && a.top < b.bottom - 2 && b.top < a.bottom - 2) overlaps++; }
  const card = document.querySelector('.wwm-card-slot');
  return { stops, lit: document.querySelector('[data-wwm] .wwm-lit')?.getAttribute('data-wwm-stop') ?? '', card: card?.childElementCount ? (card.textContent || '').trim().replace(/\\s+/g, ' ').slice(0, 40) : '',
    names: names.length, overlaps, minName: Math.min(...names.map(([, f]) => f)), area: (document.querySelector('.wwm-padarea.on')?.textContent || ''), hint: (() => { const h = document.querySelector('.wwm-hint'); return h && h.getClientRects().length ? (h.textContent || '').trim().slice(0, 90) : '(hidden)'; })(),
    strip: (document.querySelector('.wwm-padstrip')?.textContent || '').trim().replace(/\\s+/g, ' ').slice(0, 120), own: !!document.querySelector('.wwm[data-pad-own]') };
})()`;
// The naive player, in the page (the brief map-controller-hold): only the left stick, held straight from the place she sees lit at the
// goal's pin, seeing the screen 0.3 s late (a child's reaction), let go once she sees the goal lit; done when it is lit and she has let go.
// Seconds are game seconds (the map's loop takes at most 0.05 s a frame, and a headless browser draws slower than that). Off screen, the goal's pin is where she last saw it (or, never seen, the way it lies on the ground). { ok, ms, hops, path }.
const TRIP = `(goal, maxMs) => new Promise((res) => {
  const pad = window.__pads[0], lit = () => document.querySelector('[data-wwm] .wwm-lit')?.getAttribute('data-wwm-stop') ?? '';
  const pin = (id) => { const e = document.querySelector('[data-wwm] [data-wwm-stop="' + id + '"]'); const q = e && (e.querySelector('.wwm-pin') ?? e).getBoundingClientRect(); return q && q.width ? { x: q.x + q.width / 2, y: q.y + q.height / 2 } : null; };
  const t0 = 0, hist = [[0, lit()]], path = [], times = []; const T0 = performance.now(); let was = lit(), seen = null, now = 0, last = performance.now(), frames = 0;
  const axes = (x, y) => { pad.axes = [x, y, 0, 0]; pad.timestamp++; };
  (function f() {
    const ts = performance.now(); now += Math.min(50, ts - last); last = ts; frames++; const l = lit(); // (game time: the map's loop takes at most 0.05 s a frame)
    if (l !== was) { path.push(l); times.push(Math.round(now - t0)); was = l; }
    hist.push([now, l]); while (hist.length > 1 && hist[1][0] <= now - 300) hist.shift();
    const eye = hist[0][1];
    if (now - t0 > maxMs) { axes(0, 0); return res({ ok: false, ms: now - t0, hops: path.length, path, times, fps: Math.round(frames / ((ts - T0) / 1000)) }); }
    if (eye === goal) { axes(0, 0); if (l === goal) return res({ ok: true, ms: now - t0, hops: path.length, path, times, fps: Math.round(frames / ((ts - T0) / 1000)) }); }
    else {
      const g = pin(goal); if (g) seen = g;
      const e = pin(eye) ?? { x: innerWidth / 2, y: innerHeight / 2 };
      let to = seen; if (!to) { const a = window.__where(eye), b = window.__where(goal); to = a && b ? { x: e.x + (b.x - a.x), y: e.y + (b.z - a.z) } : e; }
      const n = Math.hypot(to.x - e.x, to.y - e.y) || 1; axes((to.x - e.x) / n, (to.y - e.y) / n);
    }
    requestAnimationFrame(f);
  })();
})`;
const BTN = { cross: 0, circle: 1, square: 2, l1: 4, r1: 5, r3: 11, up: 12, down: 13, left: 14, right: 15 };

const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const base = /** @type {string} */ (server.resolvedUrls?.local[0]).replace(/\/$/, '');
/** @type {string[]} */ const shots = [];
/** @type {Record<string, any[]>} */ const trips = {};
/** @type {string[]} */ const notes = [];

async function run(/** @type {string} */ map) {
  const profile = mkdtempSync(join(tmpdir(), 'maphold-'));
  const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profile, `--window-size=${W},${H}`, '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--hide-scrollbars', '--mute-audio', '--no-first-run', 'about:blank'], { stdio: 'ignore' });
  try {
    const port = await readPort(profile);
    const target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
    const cdp = await connect(target.webSocketDebuggerUrl);
    await cdp.send('Runtime.enable'); await cdp.send('Page.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
    await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: PAD });
    const ev = (/** @type {string} */ x) => evaluate(cdp, x);
    const url = `${base}/?tv=1&redwoodfog=1${map === 'landscape' ? '&landscape=1' : '&landscape=0'}`;
    const until = async (/** @type {string} */ x, ms = 300000) => { const end = Date.now() + ms; while (!(await ev(x))) { if (Date.now() > end) return false; await sleep(250); } return true; };
    await cdp.send('Page.navigate', { url });
    await until(`!!document.querySelector('${OPEN}')`);
    await ev(SEED);
    await cdp.send('Page.navigate', { url });
    await sleep(1000);
    if (!(await until(`!!document.querySelector('${OPEN}')`))) throw new Error(map + ': no Change place');
    const frames = async (/** @type {number} */ n) => { const f0 = await ev('window.__frames'); await until(`window.__frames >= ${f0 + n}`, 120000); };
    const pad = async (/** @type {number} */ i, hold = 4, who = 0) => { await ev(`(window.__pads[${who}].on = true, window.__pads[${who}].buttons[${i}] = { pressed: true, touched: true, value: 1 }, window.__pads[${who}].timestamp++)`); await frames(hold); await ev(`(window.__pads[${who}].buttons[${i}] = { pressed: false, touched: false, value: 0 }, window.__pads[${who}].timestamp++)`); await frames(3); };
    const shot = async (/** @type {string} */ step) => { const s = await cdp.send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: W, height: H, scale: 1 } }); const f = `${map}-${step}`; writeFileSync(join(OUT, f + '.png'), Buffer.from(s.data, 'base64')); shots.push(f); };
    const look = () => ev(LOOK);
    for (let i = 0; i < 8; i++) { const b = await ev(`(() => { const b = document.querySelector('[data-vc="open"], [data-vc="done"], .join-moment-later'); if (b) b.click(); return !!b; })()`); if (!b && i > 2) break; await frames(15); }
    await ev(`document.querySelector('${OPEN}').click()`);
    if (!(await until(`!!document.querySelector('[data-wwm] [data-wwm-stop]')`))) throw new Error(map + ': no map');
    await frames(20);
    await pad(BTN.r3); await pad(BTN.r3); await frames(10); // (a press already down when the pad appears is not taken)
    await until(`!!document.querySelector('.wwm[data-pad-own]')`, 60000);
    await frames(20);
    console.log(map, 'on top:', await ev(`(() => { const OFF = '.hidden, [hidden], [inert], .away'; const ls = [...document.querySelectorAll('[data-pad-layer]')].filter((l) => !l.closest(OFF)); const o = document.getElementById('overlay'); const w = document.querySelector('.wwm'); return ls.length + ' layers, overlay ' + !!o + ' off ' + !!o?.closest(OFF) + ' has wwm ' + !!o?.querySelector('.wwm') + ' wwm in ' + (w?.parentElement?.id || w?.parentElement?.className) + ' wwm off ' + !!w?.closest(OFF) + ' | scene style: ' + !!document.querySelector('[data-wwm-scene], .wwm-scene')?.getAttribute('style') + ' | pad-focus: ' + document.body.classList.contains('pad-focus'); })()`));
    await ev(`Promise.all([import('/src/worldwalk/model.js'), import('/src/progression.js')]).then(([M, G]) => {
      const m = M.walkMapModel(JSON.parse(localStorage.getItem('whisker-walk-save')), G.CATALOG);
      window.__where = (id) => { const s = m.stops.find((t) => t.id === id); return s ? { x: s.x, z: s.z } : null; }; window.__ready = true; })`);
    await until('!!window.__ready', 30000);
    let L = await look();
    console.log(map, 'opened on', L.lit, '| places', L.stops.length, 'open', L.stops.filter((s) => s.open).length, '| strip:', L.strip);
    await shot('0-open');
    // the strip's own row: none of the zoom buttons, List or Whole map under it
    const cover = await ev(`(() => { const s = document.querySelector('.wwm-padstrip')?.getBoundingClientRect(); if (!s || !s.width) return 'no strip';
      const hit = [...document.querySelectorAll('[data-wwm] .wwm-ctl button, [data-wwm] .wwm-bar button')].filter((b) => { const r = b.getBoundingClientRect(); return r.width && r.left < s.right && s.left < r.right && r.top < s.bottom && s.top < r.bottom; });
      return hit.length ? 'covers ' + hit.map((b) => (b.textContent || b.getAttribute('aria-label') || '?').trim()).join(', ') : 'covers nothing (strip ' + Math.round(s.top) + '-' + Math.round(s.bottom) + ' px)'; })()`);
    notes.push(`${map}: strip at ${W}x${H}: ${cover} | hint shown: "${L.hint}"`);
    trips[map] = [];
    // the ten open places farthest (on the ground) from Peopleville, each trip from Peopleville (the brief's measure); the walk back is not timed
    const HOME = 'neighborhood', tried = new Set([HOME]);
    for (let t = 0; t < 10; t++) {
      if (L.lit !== HOME) { await ev(`(${TRIP})(${JSON.stringify(HOME)}, 12000)`); await frames(30); L = await look(); }
      const from = L.lit, a = await ev(`window.__where(${JSON.stringify(from)})`);
      const goals = [];
      for (const s of L.stops.filter((s) => s.open && !tried.has(s.id))) { const b = await ev(`window.__where(${JSON.stringify(s.id)})`); if (a && b) goals.push({ id: s.id, d: Math.hypot(b.x - a.x, b.z - a.z) }); }
      if (!goals.length) break;
      const goal = goals.sort((p, q) => q.d - p.d)[0].id; tried.add(goal);
      const r = await ev(`(${TRIP})(${JSON.stringify(goal)}, 12000)`);
      await frames(4); L = await look();
      const row = { from, goal, ok: r.ok && L.lit === goal, secs: +(r.ms / 1000).toFixed(2), hops: r.hops, path: r.path.join(' '), times: r.times.join(' '), fps: r.fps };
      trips[map].push(row); console.log(map, 'trip', t + 1, JSON.stringify(row));
      if (t === 0 || t === 5) await shot(`${t ? 2 : 1}-trip${t + 1}`);
    }
    if (map === 'landscape' && L.stops.some((s) => s.id === 'redwoodfog')) {
      // the tester's dead end: at the Redwood Fog's edge, the stick held left for 2 s
      await ev(`(${TRIP})('redwoodfog', 12000)`); await frames(4);
      await ev(`(() => { const p = window.__pads[0]; p.axes = [-1, 0, 0, 0]; p.timestamp++; window.__path = []; let was = '', n = 0; (function f() { const l = document.querySelector('[data-wwm] .wwm-lit')?.getAttribute('data-wwm-stop') ?? ''; if (l !== was) { window.__path.push(l); was = l; } if (n > 30 && document.querySelector('[data-wwm] .wwm-shake')) window.__shook = true; if (++n < 120) { p.timestamp++; requestAnimationFrame(f); } else { p.axes = [0, 0, 0, 0]; p.timestamp++; window.__left = true; } })(); })()`);
      await until('window.__left', 60000); await frames(4);
      notes.push(`${map}: from redwoodfog, the stick held left 2 s: ${await ev('window.__path.join(" > ")')} | shake: ${await ev('!!window.__shook')}`);
      await shot('3-fog-left');
    }
    const goal = (await look()).lit; await pad(BTN.cross);
    const went = await until(`!document.querySelector('[data-wwm] [data-wwm-stop]')?.getClientRects().length`, 240000);
    notes.push(`${map}: Cross on ${goal}: ${went ? 'the map put away, she goes in' : 'still on the map'}`);
    cdp.close();
  } finally {
    chrome.kill('SIGKILL'); await sleep(300); rmSync(profile, { recursive: true, force: true });
  }
}

try {
  for (const map of MAPS) await run(map).catch((e) => { console.error(map, e.message); process.exitCode = 1; });
} finally { await server.close(); }

for (const [map, rows] of Object.entries(trips)) {
  const s = rows.map((r) => r.secs).sort((a, b) => a - b), h = rows.map((r) => r.hops).sort((a, b) => a - b);
  console.log(`${map}: ${rows.length} trips, reached ${rows.filter((r) => r.ok).length}; seconds median ${s[s.length >> 1]} max ${s.at(-1)}; hops median ${h[h.length >> 1]} max ${h.at(-1)}`);
}
for (const n of notes) console.log(n);
writeFileSync(join(OUT, 'trips.json'), JSON.stringify({ trips, notes }, null, 1));
const png = (/** @type {string} */ f) => `<figure><figcaption>${f}</figcaption><img src="data:image/png;base64,${readFileSync(join(OUT, f + '.png')).toString('base64')}"></figure>`;
writeFileSync(join(OUT, 'sheet.html'), '<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:8px;background:#10151f;color:#f1e0c2;font:700 13px system-ui;display:flex;flex-wrap:wrap;gap:8px;width:1184px}figure{margin:0}img{display:block;width:384px}</style>' + shots.map(png).join(''));
const sheetH = 16 + Math.ceil(shots.length / 3) * 245;
await new Promise((r) => spawn(CHROME, ['--headless=new', '--hide-scrollbars', '--no-first-run', `--window-size=1200,${sheetH}`, '--screenshot=' + join(OUT, 'sheet.png'), 'file://' + join(OUT, 'sheet.html')], { stdio: 'ignore' }).on('exit', r));
console.log('pictures:', shots.length, OUT);
