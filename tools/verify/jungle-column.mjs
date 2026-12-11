#!/usr/bin/env node
// One gold column at a time in the Rain Supper: the REAL game, a jungle walk with Mossy still to be greeted; she meows, so an errand's Pillar comes up,
// and the cat is placed where both spots are in front of her (placed, not walked). 1280x800 and 390x844, into tools/verify/jungle-column-pics/ (gitignored).
//   node node_modules/vite/bin/vite.js --port 5287 --strictPort     (first, in another shell)
//   node tools/verify/jungle-column.mjs --tag after [--base http://localhost:5287]
// Prints the cue:pillar objects in view at each picture. Headless shell or $WW_CHROME only.
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { connect, evaluate, readPort } from '../../scripts/record-page.mjs';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { trackBrowser } from '../../scripts/browserclose.mjs';

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const BASE = arg('--base', 'http://localhost:5287');
const TAG = arg('--tag', 'after');
const OUT = resolve('tools/verify/jungle-column-pics');
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME (the installed Google Chrome is not used here)');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// runs in the page
const START = `(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const until = async (fn) => { const end = Date.now() + 120000; for (;;) { let v = null; try { v = fn(); } catch {} if (v) return v; if (Date.now() > end) throw new Error('timed out ' + fn); await sleep(100); } };
  const button = (re) => [...document.querySelectorAll('button')].find((b) => re.test(b.textContent));
  const card = () => document.querySelector('#overlay:not(.hidden) .pause-card');
  await until(() => window.__ww?.progression && button(/Explore/));
  const p = window.__ww.progression;
  if (!p.state.unlocked.areas.includes('jungle')) p.state.unlocked.areas.push('jungle');
  p.state.tutorial = { ...(p.state.tutorial ?? {}), first: 'done' };
  p.setArea('jungle');
  await sleep(800);
  button(/Explore/).click();
  await until(() => card() || window.__ww.session?.cat);
  await sleep(1500);
  if (card()) {
    (document.getElementById('btn-resume') ?? button(/explore/i))?.click();
    await sleep(1200);
    if (card()) window.__ww.player.setTouchEngaged(true);
    await until(() => !card());
  }
  await sleep(4000);
  for (let i = 0; i < 6; i++) { const b = [...document.querySelectorAll('button')].find((x) => /^\\s*(OK|Got it)\\b/i.test(x.textContent) && x.offsetParent); if (!b) break; b.click(); await sleep(400); }
})()`;
const MEOW = `(async () => {
  for (const type of ['keydown', 'keyup']) { document.body.dispatchEvent(new KeyboardEvent(type, { code: 'KeyV', key: 'v', bubbles: true })); await new Promise((r) => setTimeout(r, 120)); }
})()`;
const COLUMNS = `window.__ww.session.scene.children.filter((c) => c.name === 'cue:pillar' && c.visible).map((c) => ({ x: +c.position.x.toFixed(1), z: +c.position.z.toFixed(1) }))`;
// The columns are faint in a bright morning, so each one the game draws gets an outline and a number on the picture (this script's overlay only).
const OUTLINE = `(async () => {
  const cols = window.__ww.session.scene.children.filter((c) => c.name === 'cue:pillar' && c.visible);
  let cam = null;
  for (const c of cols) c.children[0].onBeforeRender = (_r, _s, camera) => { cam = camera; }; // the camera, read off a column as it is drawn
  await new Promise((r) => setTimeout(r, 1500));
  document.querySelectorAll('.col-mark').forEach((e) => e.remove());
  if (!cam) return;
  cols.forEach((c, i) => {
    const at = (y) => { const p = c.position.clone(); p.y += y; p.project(cam); return { x: (p.x + 1) / 2 * innerWidth, y: (1 - p.y) / 2 * innerHeight }; };
    const foot = at(0), up = Math.max(0, at(24).y), d = document.createElement('div');
    d.className = 'col-mark';
    d.textContent = 'column ' + (i + 1);
    d.style.cssText = 'position:fixed;z-index:99999;box-sizing:border-box;width:44px;border:3px dashed #d0007a;color:#fff;font:bold 11px sans-serif;text-shadow:0 0 3px #000;display:flex;align-items:flex-end;justify-content:center;pointer-events:none';
    d.style.left = (foot.x - 22) + 'px'; d.style.top = up + 'px'; d.style.height = (foot.y - up) + 'px';
    document.body.appendChild(d);
  });
})()`;
const CLOSE_CARD = `for (const t of [document, window]) t.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true }))`;
const stand = (at, to) => `(() => {
  const S = window.__ww.session, cat = S.cat;
  S.perched = null; window.__ww.player.perchY = 0;
  cat.position.set(${at.x}, S.ground.y(${at.x}, ${at.z}), ${at.z});
  const dx = ${to.x} - ${at.x}, dz = ${to.z} - ${at.z};
  cat.rotation.y = Math.atan2(dx, dz) + Math.PI;
  window.__ww.player.setViewYaw(Math.atan2(-dx, -dz));
})()`;

async function run(w, h) {
  const profile = mkdtempSync(join(tmpdir(), 'jungle-column-'));
  const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, `--window-size=${w},${h}`, '--ignore-gpu-blocklist',
    '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio', '--no-first-run', '--no-default-browser-check', 'about:blank'], { stdio: 'ignore' });
  const browser = trackBrowser(chrome, { profile });
  let cdp = null;
  try {
    const port = await readPort(profile);
    const res = await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' });
    cdp = await connect((await res.json()).webSocketDebuggerUrl);
    await cdp.send('Runtime.enable');
    await cdp.send('Page.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
    await cdp.send('Page.navigate', { url: `${BASE}/` });
    await sleep(2000);
    await evaluate(cdp, START);
    await evaluate(cdp, MEOW);
    await sleep(3000);
    const mossy = { x: -5.8, z: 15.4 }; // where she starts (src/world/junglestory.js)
    const first = await evaluate(cdp, COLUMNS);
    const errand = first.find((c) => Math.hypot(c.x - mossy.x, c.z - mossy.z) > 2);
    if (!errand) throw new Error(`no errand column came up: ${JSON.stringify(first)}`);
    const mid = { x: (mossy.x + errand.x) / 2, z: (mossy.z + errand.z) / 2 };
    const dx = errand.x - mossy.x, dz = errand.z - mossy.z, len = Math.hypot(dx, dz);
    const far = Math.max(22, len * (w < h ? 2.6 : 1.2));
    mkdirSync(OUT, { recursive: true });
    for (const [side, s] of [['a', 1], ['b', -1]]) {
      const at = { x: mid.x - (dz / len) * far * s, z: mid.z + (dx / len) * far * s };
      await evaluate(cdp, stand(at, mid));
      await sleep(4000);
      await evaluate(cdp, stand(at, mid));
      await sleep(1000);
      if (await evaluate(cdp, `document.body.innerText.includes('Press E or Esc to close')`)) await evaluate(cdp, CLOSE_CARD);
      await sleep(1000);
      await evaluate(cdp, OUTLINE);
      const file = join(OUT, `${TAG}-${w}x${h}-${side}.png`);
      const shot = await cdp.send('Page.captureScreenshot', { format: 'png' });
      writeFileSync(file, Buffer.from(shot.data, 'base64'));
      console.log(file, 'columns:', JSON.stringify(await evaluate(cdp, COLUMNS)));
    }
  } finally {
    cdp?.close();
    await browser.close();
  }
}

for (const [w, h] of [[1280, 800], [390, 844]]) await run(w, h);
