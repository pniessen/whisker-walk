// The world map with a pad, for real (brief map-controller-fast): ?tv=1 at 1920x1080, a stand-in DualSense held for frames, an all-open save,
// on today's map and ?landscape=1. Ten far trips per map: from where the last one ended, to the open place farthest away on screen, steering
// like a player (the D-pad way that points at it; L1 / R1 when it is off screen or the push stalls), then Cross. Each trip: pushes, how many
// frames the first push took to light something, and the player's seconds (0.45 s a push, 0.5 a shoulder, 0.4 Cross, as the model).
// Then: an Xbox pad and a DualSense together, unplugging and plugging in with the map open, and a pad without a standard mapping.
//   node tools/verify/map-controller-fast.mjs [today,landscape]
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { connect, evaluate, readPort } from '../../scripts/record-page.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = resolve(ROOT, 'tools/verify/map-controller-fast-pics');
mkdirSync(OUT, { recursive: true });
const MAPS = (process.argv[2] ?? 'today,landscape').split(',');
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME');
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
const W = 1920, H = 1080;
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
    names: names.length, overlaps, minName: Math.min(...names.map(([, f]) => f)), area: (document.querySelector('.wwm-padarea.on')?.textContent || ''), hint: (document.querySelector('.wwm-hint')?.textContent || '').trim().slice(0, 90),
    strip: (document.querySelector('.wwm-padstrip')?.textContent || '').trim().replace(/\\s+/g, ' ').slice(0, 120), own: !!document.querySelector('.wwm[data-pad-own]') };
})()`;
const PUSH = 0.45, CROSS = 0.4, SHOULDER = 0.5, LET_GO = 0.2;
// In the page, with the game's own pick (padpick.js): the cheapest first move toward `goal` from the screen as it is now, over the eight
// ways and holds (as test/worldwalk.padtrips.test.js): { way, x, y, k (slides after the first), to (lit after it), slide (its seconds) }.
const PLAN = `(stops, lit, goal) => {
  const P = window.__padpick; if (!P) return null;
  const spots = stops.filter((s) => s.x != null).map((s) => ({ id: s.id, x: s.x, y: s.y, far: s.open ? 1 : P.SHUT }));
  const pos = new Map(spots.map((s) => [s.id, s])); if (!pos.has(lit) || !pos.has(goal)) return null;
  const WAYS = [['right', 1, 0], ['down-right', 1, 1], ['down', 0, 1], ['down-left', -1, 1], ['left', -1, 0], ['up-left', -1, -1], ['up', 0, -1], ['up-right', 1, -1]];
  const moves = (here) => { const out = []; for (const [way, x, y] of WAYS) { const n = Math.hypot(x, y), dir = { x: x / n, y: y / n }; let at = here, s = 0.45;
    for (let k = 0; k < 30; k++) { const nx = P.pickToward(spots, pos.get(at), dir, at, pos.get(here)); if (!nx || nx === here) break; at = nx; out.push({ to: at, s: k ? s + 0.2 : s, first: { way, x: Math.sign(x) * (y ? Math.SQRT1_2 : 1), y: Math.sign(y) * (x ? Math.SQRT1_2 : 1), k, to: at, slide: s - 0.45 } }); s += P.slideGap(k); } }
    for (const step of [1, -1]) { let at = here; const G = window.__groups; for (let k = 0; k < G.length; k++) { const g = P.groupStep(G, at, step), to = g && P.groupLanding(g, window.__where); if (!to || !pos.has(to)) break; at = to;
      out.push({ to, s: 0.5 + k * P.GROUP_GAP + (k ? 0.2 : 0), first: { way: step > 0 ? 'r1' : 'l1', button: step > 0 ? 5 : 4, k, to, slide: k * P.GROUP_GAP } }); } }
    return out; };
  const best = new Map([[lit, { s: 0, first: null }]]), done = new Set();
  for (;;) { let h = null; for (const [id, c] of best) if (!done.has(id) && (!h || c.s < best.get(h).s)) h = id; if (!h || h === goal) break; done.add(h);
    const c = best.get(h); for (const m of moves(h)) { const o = best.get(m.to); if (!o || c.s + 100 + m.s < o.s - 1e-9) best.set(m.to, { s: c.s + 100 + m.s, first: c.first ?? m.first }); } }
  return best.get(goal)?.first ?? null;
}`;
const BTN = { cross: 0, circle: 1, square: 2, l1: 4, r1: 5, r3: 11, up: 12, down: 13, left: 14, right: 15 };
const NAME = Object.fromEntries(Object.entries(BTN).map(([k, v]) => [v, k]));

const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const base = /** @type {string} */ (server.resolvedUrls?.local[0]).replace(/\/$/, '');
/** @type {string[]} */ const shots = [];
/** @type {Record<string, any[]>} */ const trips = {};
/** @type {string[]} */ const notes = [];

async function run(/** @type {string} */ map) {
  const profile = mkdtempSync(join(tmpdir(), 'mapfast-'));
  const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profile, `--window-size=${W},${H}`, '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--hide-scrollbars', '--mute-audio', '--no-first-run', 'about:blank'], { stdio: 'ignore' });
  try {
    const port = await readPort(profile);
    const target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
    const cdp = await connect(target.webSocketDebuggerUrl);
    await cdp.send('Runtime.enable'); await cdp.send('Page.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
    await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: PAD });
    const ev = (/** @type {string} */ x) => evaluate(cdp, x);
    const url = `${base}/?tv=1${map === 'landscape' ? '&landscape=1' : ''}`;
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
    /** A push held that way (the D-pad straight, the left stick on a slant) until `to` is lit or `k` slides went by; then let go. */
    const hold = async (/** @type {number} */ x, /** @type {number} */ y, /** @type {string} */ to, /** @type {number} */ k, /** @type {number | undefined} */ button) => {
      const b = button ?? (!y ? (x > 0 ? BTN.right : BTN.left) : !x ? (y > 0 ? BTN.down : BTN.up) : -1);
      const set = (on) => ev(b >= 0 ? `(window.__pads[0].buttons[${b}] = { pressed: ${on}, touched: ${on}, value: ${on ? 1 : 0} }, window.__pads[0].timestamp++)` : `(window.__pads[0].axes = [${on ? x : 0}, ${on ? y : 0}, 0, 0], window.__pads[0].timestamp++)`);
      // (watched in the page each frame: let go once `to` is lit, or after k + 1 steps)
      await ev(`(() => { const lit = () => document.querySelector('[data-wwm] .wwm-lit')?.getAttribute('data-wwm-stop') ?? ''; let last = lit(), n = 0, f0 = window.__frames; window.__held = false; window.__first = -1;
        (function w() { const l = lit(); if (l !== last) { if (!n) window.__first = window.__frames - f0; n++; last = l; } if (l === ${JSON.stringify(to)} || n > ${k}) { window.__held = true; return; } requestAnimationFrame(w); })(); })()`);
      await set(true); await until('window.__held', 120000);
      await set(false); await frames(3); return look();
    };
    for (let i = 0; i < 8; i++) { const b = await ev(`(() => { const b = document.querySelector('[data-vc="open"], [data-vc="done"], .join-moment-later'); if (b) b.click(); return !!b; })()`); if (!b && i > 2) break; await frames(15); }
    await ev(`document.querySelector('${OPEN}').click()`);
    if (!(await until(`!!document.querySelector('[data-wwm] [data-wwm-stop]')`))) throw new Error(map + ': no map');
    await frames(20);
    await pad(BTN.r3); await pad(BTN.r3); await frames(10); // (a press already down when the pad appears is not taken)
    await until(`!!document.querySelector('.wwm[data-pad-own]')`, 60000);
    await frames(20);
    console.log(map, 'on top:', await ev(`(() => { const OFF = '.hidden, [hidden], [inert], .away'; const ls = [...document.querySelectorAll('[data-pad-layer]')].filter((l) => !l.closest(OFF)); const o = document.getElementById('overlay'); const w = document.querySelector('.wwm'); return ls.length + ' layers, overlay ' + !!o + ' off ' + !!o?.closest(OFF) + ' has wwm ' + !!o?.querySelector('.wwm') + ' wwm in ' + (w?.parentElement?.id || w?.parentElement?.className) + ' wwm off ' + !!w?.closest(OFF) + ' | scene style: ' + !!document.querySelector('[data-wwm-scene], .wwm-scene')?.getAttribute('style') + ' | pad-focus: ' + document.body.classList.contains('pad-focus'); })()`));
    // (the game's own pick and neighbourhoods, from the save in the page, for the player's plan)
    await ev(`Promise.all([import('/src/worldwalk/padpick.js'), import('/src/worldwalk/model.js'), import('/src/progression.js')]).then(([P, M, G]) => {
      const m = M.walkMapModel(JSON.parse(localStorage.getItem('whisker-walk-save')), G.CATALOG); window.__groups = P.groupsOf(m, ${map === 'landscape'});
      window.__where = (id) => { const s = m.stops.find((t) => t.id === id); return s ? { x: s.x, z: s.z } : null; }; window.__padpick = P; })`);
    await until('!!window.__padpick', 30000);
    console.log(map, 'areas:', await ev('window.__groups.map((g) => g.key + ":" + g.ids.length).join(" ")'));
    let L = await look();
    console.log(map, 'opened on', L.lit, '| names', L.names, 'overlaps', L.overlaps, 'smallest', L.minName, 'px | strip:', L.strip);
    await shot('0-open');
    trips[map] = [];
    const tried = new Set([L.lit]);
    for (let t = 0; t < 10; t++) {
      const from = L.lit, at = L.stops.find((s) => s.id === from);
      // the far open place: the farthest on screen not yet a goal (one off screen counts as farthest)
      const goals = L.stops.filter((s) => s.open && !tried.has(s.id));
      if (!goals.length || !at) break;
      const far = (s) => (s.x == null || at.x == null ? 1e9 : Math.hypot(s.x - at.x, s.y - at.y));
      const goal = goals.sort((a, b) => far(b) - far(a))[0].id;
      tried.add(goal);
      let pushes = 0, shoulders = 0, firstFrames = -1, secs = CROSS, path = [];
      while (L.lit !== goal && pushes + shoulders < 10) {
        // a player who sees the screen: the cheapest way there from what is on it now (a push or a hold that way), only its first move, then look again
        const plan = await ev(`(${PLAN})(${JSON.stringify(L.stops)}, ${JSON.stringify(L.lit)}, ${JSON.stringify(goal)})`);
        const f0 = await ev('window.__frames'); const was = L.lit;
        if (!plan) { // (not on the screen that way: the next area)
          await pad(BTN.r1); shoulders++; secs += SHOULDER; L = await look(); path.push('r1>' + L.lit);
        } else {
          L = await hold(plan.x, plan.y, plan.to, plan.k, plan.button);
          if (plan.button) { shoulders++; secs += SHOULDER; } else { pushes++; secs += PUSH; }
          secs += plan.slide + (plan.k ? LET_GO : 0); path.push(`${plan.way}${plan.k ? '*' + (plan.k + 1) : ''}>${L.lit}`);
        }
        if (firstFrames < 0) firstFrames = plan ? await ev('window.__first') : (await ev('window.__frames')) - f0; // (frames from the push to the first place lit)
        if (t === 0 && pushes + shoulders === 1) await shot('1-first-push');
        if (L.lit === was && !plan) break;
      }
      const ok = L.lit === goal;
      // (Cross is counted, not pressed: on an open world it goes straight in; it is pressed once at the end, to see her go)
      const row = { from, goal, ok, presses: pushes + shoulders + 1, secs: +secs.toFixed(2), firstFrames, card: L.card, overlaps: L.overlaps, minName: L.minName, path: path.join(' ') };
      trips[map].push(row); console.log(map, 'trip', t + 1, JSON.stringify(row));
      if (t === 0 || t === 4) await shot(`${t === 0 ? 2 : 3}-trip${t + 1}-lit`);
    }
    // L1: the next area, its name large
    await pad(BTN.r1); await frames(2); L = await look(); console.log(map, 'R1 ->', L.lit, '| banner:', L.area); await shot('4-r1');
    if (map === MAPS[0]) {
      // two players: the Xbox pad drives too; then the DualSense is unplugged and plugged back with the map open; then only a pad that cannot be read
      await ev('window.__pads[1].on = true'); await frames(3);
      const x0 = (await look()).lit; await pad(BTN.left, 4, 1); const x1 = await look();
      notes.push(`${map}: Xbox pad with the DualSense on: left ${x0} -> ${x1.lit} | strip: ${x1.strip}`);
      await ev('window.__pads[0].on = false'); await frames(3); await pad(BTN.right, 4, 1); const x2 = await look();
      notes.push(`${map}: DualSense unplugged, Xbox right -> ${x2.lit} (own: ${x2.own})`);
      await ev('window.__pads[1].on = false; window.__pads[0].on = true'); await frames(3); await pad(BTN.left, 4, 0); const x3 = await look();
      notes.push(`${map}: Xbox out, DualSense back in, left -> ${x3.lit} (own: ${x3.own}) | strip: ${x3.strip}`);
      await shot('5-replug');
      await ev('window.__pads[0].on = false; window.__pads[2].on = true'); await frames(10); const x4 = await look();
      notes.push(`${map}: only an unreadable pad: hint "${x4.hint}"`);
      await shot('6-oddpad');
      await ev('window.__pads[2].on = false'); await frames(10);
      notes.push(`${map}: unreadable pad gone: hint "${(await look()).hint}"`);
      await ev('window.__pads[0].on = true'); await frames(3);
    }
    const goal = (await look()).lit; await pad(BTN.cross);
    const went = await until(`!document.querySelector('[data-wwm] [data-wwm-stop]')?.getClientRects().length`, 240000);
    notes.push(`${map}: Cross on ${goal}: ${went ? 'the map put away, she goes in' : 'still on the map'}`);
    await frames(30); await shot('7-cross-in');
    cdp.close();
  } finally {
    chrome.kill('SIGKILL'); await sleep(300); rmSync(profile, { recursive: true, force: true });
  }
}

try {
  for (const map of MAPS) await run(map).catch((e) => { console.error(map, e.message); process.exitCode = 1; });
} finally { await server.close(); }

for (const [map, rows] of Object.entries(trips)) {
  const s = rows.map((r) => r.secs).sort((a, b) => a - b), p = rows.map((r) => r.presses).sort((a, b) => a - b);
  console.log(`${map}: ${rows.length} trips, reached ${rows.filter((r) => r.ok).length}; presses median ${p[p.length >> 1]} max ${p.at(-1)}; seconds median ${s[s.length >> 1]} max ${s.at(-1)}; first push lit in ≤ ${Math.max(...rows.map((r) => r.firstFrames))} frames; overlaps max ${Math.max(...rows.map((r) => r.overlaps))}; smallest name ${Math.min(...rows.map((r) => r.minName))} px`);
}
for (const n of notes) console.log(n);
writeFileSync(join(OUT, 'trips.json'), JSON.stringify({ trips, notes }, null, 1));
const png = (/** @type {string} */ f) => `<figure><figcaption>${f}</figcaption><img src="data:image/png;base64,${readFileSync(join(OUT, f + '.png')).toString('base64')}"></figure>`;
writeFileSync(join(OUT, 'sheet.html'), '<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:8px;background:#10151f;color:#f1e0c2;font:700 13px system-ui;display:flex;flex-wrap:wrap;gap:8px;width:1184px}figure{margin:0}img{display:block;width:384px}</style>' + shots.map(png).join(''));
const sheetH = 16 + Math.ceil(shots.length / 3) * 245;
await new Promise((r) => spawn(CHROME, ['--headless=new', '--hide-scrollbars', '--no-first-run', `--window-size=1200,${sheetH}`, '--screenshot=' + join(OUT, 'sheet.png'), 'file://' + join(OUT, 'sheet.html')], { stdio: 'ignore' }).on('exit', r));
console.log('pictures:', shots.length, OUT);
