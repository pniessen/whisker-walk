// Scent Meadow switch-on (2026-12-23): plays the three scent trails to the picnic in the real built game (default switches, no flag but
// ?scentmeadow=1 to start the solo walk there), and takes pictures. Pictures are gitignored (tools/verify).
// Usage: npm run build, then node tools/verify/switchon-scentmeadow-play.mjs <out-dir> <WxH> [coop]
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';
import { startServer } from '../../scripts/soak/server.mjs';
import { seedSettings, SAVE_KEY, SETTINGS_KEY, buildSeedSave } from '../../scripts/soak/save.mjs';
import { pickChrome } from '../../scripts/chromepath.mjs';
import { TRAILS, END_SPOTS } from '../../src/world/scentmeadowtrailplan.js';

const ROOT = resolve(new URL('../..', import.meta.url).pathname);
const out = resolve(process.argv[2] ?? join(ROOT, 'tools/verify/switchon-scentmeadow-pics'));
const [W, H] = (process.argv[3] ?? '1280x800').split('x').map(Number);
const coop = process.argv[4] === 'coop';
const tag = `${W}x${H}${coop ? '-coop' : ''}`;
mkdirSync(out, { recursive: true });

const server = await startServer(resolve(ROOT, 'dist'), { inject: false });
const chrome = await launchChrome({ chrome: pickChrome(), headed: false, gpu: 'software', w: W, h: H });
let failed = false;
try {
  const tab = await openTab(chrome.port, 'about:blank');
  const errors = /** @type {string[]} */ ([]);
  tab.on('Runtime.exceptionThrown', (/** @type {any} */ p) => errors.push(String(p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text).slice(0, 300)));
  for (const m of ['Runtime.enable', 'Page.enable', 'Network.enable']) await tab.send(m);
  await tab.send('Network.setBlockedURLs', { urls: ['*supabase.co*'] });
  await tab.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: W < 600 });
  if (W < 600) await tab.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  const save = buildSeedSave({ place: 'neighborhood', cat: 'tabby' });
  const settings = { ...seedSettings({}), showTips: false, perfReadout: false, quality: 'auto' };
  const seed = `if (!sessionStorage.getItem('pt')) { sessionStorage.setItem('pt', '1'); localStorage.setItem(${JSON.stringify(SAVE_KEY)}, ${JSON.stringify(JSON.stringify(save))}); localStorage.setItem(${JSON.stringify(SETTINGS_KEY)}, ${JSON.stringify(JSON.stringify(settings))}); }`;
  await tab.send('Page.addScriptToEvaluateOnNewDocument', { source: `${seed}\n${readFileSync(join(ROOT, 'scripts/playtest/clock.js'), 'utf8')}` });
  await tab.send('Page.navigate', { url: `${server.localUrl}?playtest=1&scentmeadow=1${coop ? '&coop=1' : ''}` });

  const run = (/** @type {string} */ js) => evalIn(tab, js);
  const advance = (/** @type {number} */ ms, breath = 2) => run(`window.__ptClock.advance(${Math.round(ms)}, ${breath})`);
  const state = () => run('window.__ptGame.state()');
  const until = async (/** @type {string} */ js, /** @type {string} */ what) => {
    const end = Date.now() + 120e3;
    for (;;) {
      if (await run(js).catch(() => false)) return;
      if (Date.now() > end) throw new Error(`gave up waiting for ${what} ${errors[0] ?? ''}`);
      await run('window.__ptClock && window.__ptClock.advance(100, 30)').catch(() => {});
      await new Promise((r) => setTimeout(r, 100));
    }
  };
  const press = async () => {
    await tab.send('Input.dispatchKeyEvent', { type: 'keyDown', code: 'KeyE', key: 'e', windowsVirtualKeyCode: 69, text: 'e' });
    await advance(150);
    await tab.send('Input.dispatchKeyEvent', { type: 'keyUp', code: 'KeyE', key: 'e', windowsVirtualKeyCode: 69 });
    await advance(600);
  };
  const place = async (/** @type {number} */ x, /** @type {number} */ z, ms = 1200) => { await run(`window.__ptGame.place(${x}, ${z})`); await advance(ms, 3); };
  const face = async (/** @type {number} */ x, /** @type {number} */ z) => {
    const s = await state();
    const want = Math.atan2(-(x - s.cat.x), -(z - s.cat.z));
    await run(`window.__ptGame.turn(${Math.atan2(Math.sin(s.view - want), Math.cos(s.view - want))})`);
    await advance(1200, 3);
  };
  let n = 0;
  const shot = async (/** @type {string} */ label) => {
    n += 1;
    const words = await run('window.__ptClock.screenText()');
    const data = (await tab.send('Page.captureScreenshot', { format: 'png' })).data;
    const file = `${tag}-${String(n).padStart(2, '0')}-${label}.png`;
    writeFileSync(join(out, file), Buffer.from(data, 'base64'));
    console.log(file, JSON.stringify(words.slice(0, 16)));
  };

  await until('!!window.__ptGame', 'the game');
  await advance(1000, 30);
  await run('document.querySelector("#btn-start") && !window.__ptGame.state().walking && document.querySelector("#btn-start").click()');
  await until('window.__ptGame.state().walking', 'the walk');
  await advance(3000, 30);
  for (const word of ['start exploring', 'tap to explore']) {
    const at = await run(`window.__ptClock.buttonAt(${JSON.stringify(word)})`);
    if (at) for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await tab.send('Input.dispatchMouseEvent', { type, x: at.x, y: at.y, button: 'left', clickCount: 1 });
  }
  await advance(2000, 30);
  await shot('start');

  for (const t of TRAILS) {
    // along the trail, a few metres a step; then to the end spot
    const pts = t.pts;
    let first = true;
    for (let i = 0; i < pts.length; i += 2) {
      await place(pts[i].x, pts[i].z, 900);
      if (first) { await shot(`${t.id}-start`); first = false; }
    }
    await place(t.end.x, t.end.z, 1500);
    await shot(`${t.id}-end-prompt`);
    await press();
    await advance(4000, 3);
    await shot(`${t.id}-after-press`);
    await advance(6000, 3);
    await shot(`${t.id}-later`);
    if (t.id === 'basket') { await press(); await advance(6000, 3); await shot('basket-lid'); }
  }
  await advance(15000, 3);
  await shot('picnic-a');
  await advance(15000, 3);
  await shot('picnic-b');
  console.log(tag, 'errors:', JSON.stringify(errors.slice(0, 5)));
  if (errors.length) failed = true;
} finally {
  await chrome.stop();
  await server.close();
}
if (failed) process.exitCode = 1;
