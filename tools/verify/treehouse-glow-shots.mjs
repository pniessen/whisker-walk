// Treehouse Village pictures from fixed spots (the REAL game, the real renderer): the window glow, the villagers, the tree cats and the figures in front of the huts, on an evening in December
// (winter and the holiday lights), into tools/verify/treehouse-glow-pics/<tag>/ (gitignored). Run the same script on two checkouts for before and after.
//   node node_modules/vite/bin/vite.js --port 5431 --strictPort      (first; stop it by its own process id afterwards)
//   node tools/verify/treehouse-glow-shots.mjs --tag after [--base http://localhost:5431] [--only name,name] [--date 2026-12-10T19:30:00]
// Headless shell or $WW_CHROME only. Drives the game over the DevTools protocol (scripts/record-page.mjs helpers) through the dev server's window.__ww.
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { readPort, connect, evaluate } from '../../scripts/record-page.mjs';

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const BASE = arg('--base', 'http://localhost:5431');
const TAG = arg('--tag', 'after');
const ONLY = arg('--only', null)?.split(',');
const DATE = arg('--date', '2026-12-10T19:30:00');
const QUERY = arg('--query', 'jobs=1&jobdev=treehouse-kite');
const EVAL = arg('--eval', null); // a probe file: an async function body run before each shot (name, session, camera); its answer is printed
const OUT = resolve('tools/verify/treehouse-glow-pics', TAG);
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME');
mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// name: [cat x, y, z], camera [x, y, z], look-at [x, y, z] (a fixed camera, so before and after are the same view)
const SHOTS = {
  bakery: { cat: [-8.2, 1.4, 10.6], cam: [-6.5, 4.4, 16.5], look: [-9.6, 2.4, 8] },
  bakeryclose: { cat: [-8.6, 1.4, 10.4], cam: [-9.4, 3.2, 13.6], look: [-9.8, 2.4, 8.5] },
  bakeryside: { cat: [-6.6, 1.4, 9], cam: [-3.2, 3.8, 11.5], look: [-9.6, 2.4, 8.4] },
  bakeryback: { cat: [-8, 1.4, 7], cam: [-9, 4.4, 1.5], look: [-9.5, 2.4, 8.5] },
  bakeryfar: { cat: [-6, 1.4, 10], cam: [3, 6, 20], look: [-9.6, 2.6, 8] },
  books: { cat: [8.6, 2.8, 2.6], cam: [7, 5.4, 8], look: [10, 3.6, 0] },
  crown: { cat: [1.5, 5.6, -14], cam: [2, 8.8, -8.5], look: [0, 7.4, -17] },
  roofs: { cat: [-5, 1.4, 9], cam: [-1, 7, 17], look: [-9, 5, 4] },
  swings: { cat: [8, 0, 7], cam: [9, 2.2, 10], look: [8, 1.4, 3.5] },
  baker: { cat: [-10, 1.4, 11], cam: [-9.4, 2.9, 12.6], look: [-10.4, 2, 9.6] },
  railcat: { cat: [7, 4.2, -6.4], cam: [8.2, 5.8, -4.2], look: [7.6, 5.2, -8.2] },
  railcatside: { cat: [7, 4.2, -6.4], cam: [10.2, 5.8, -8.2], look: [7.6, 5.4, -8.2] },
  railcattop: { cat: [7, 4.2, -6.4], cam: [7.8, 7.6, -7.4], look: [7.6, 5.2, -8.2] },
  // the game's own follow camera (the walls fade as they do in play): the cat and the way the view faces
  f_north: { cat: [-9.6, 1.4, 5.9], yaw: Math.PI },
  f_east: { cat: [-6.6, 1.4, 7.5], yaw: Math.PI / 2 },
  f_south: { cat: [-8.6, 1.4, 11], yaw: 0 },
  f_walk: { cat: [-2.4, 2.1, 6.6], yaw: 2.2 },
  f_walkback: { cat: [2.5, 2.8, 3.6], yaw: -0.9 },
  hammock: { cat: [7, 4.2, -6.4], cam: [8, 6, -3.6], look: [5.6, 4.7, -5.4] },
  bats: { cat: [1, 0, 14], cam: [0, 2, 20], look: [0, 8.5, -6] },
  // close-ups: each cat and villager from the front, the side and above
  rail_front: { cat: [6.4, 4.2, -6.4], cam: [7.6, 5.7, -6.6], look: [7.6, 5.4, -8.2] },
  rail_side: { cat: [6.4, 4.2, -6.4], cam: [9.2, 5.6, -8.15], look: [7.6, 5.4, -8.2] },
  rail_top: { cat: [6.4, 4.2, -6.4], cam: [7.65, 6.9, -7.6], look: [7.6, 5.3, -8.2] },
  cushion_front: { cat: [-9.2, 1.4, 12], cam: [-10.1, 2.4, 11.1], look: [-11.5, 1.8, 10.5] },
  cushion_top: { cat: [-9.2, 1.4, 12], cam: [-10.9, 3.2, 11], look: [-11.5, 1.7, 10.5] },
  baker_front: { cat: [-8, 1.4, 11], cam: [-10.35, 2.4, 11.7], look: [-10.35, 2, 9.9] },
  baker_side: { cat: [-8, 1.4, 11], cam: [-8.6, 2.4, 9.9], look: [-10.35, 2, 9.9] },
  baker_top: { cat: [-8, 1.4, 11], cam: [-10, 3.7, 10.8], look: [-10.35, 2, 9.9] },
  kids_front: { cat: [8, 0, 7], cam: [7.95, 1.8, 6], look: [7.95, 1.3, 3.55] },
  kids_side: { cat: [8, 0, 7], cam: [10.6, 1.8, 4.4], look: [8.6, 1.3, 3.55] },
  f_crown: { cat: [-0.5, 5.6, -14], yaw: 0 },
  f_window: { cat: [-10.8, 1.4, 10.4], yaw: Math.PI },
};

async function run() {
  const profile = mkdtempSync(join(tmpdir(), 'thglow-'));
  const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--window-size=1280,720',
    '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--no-first-run', '--no-default-browser-check', 'about:blank'], { stdio: 'ignore' });
  let cdp = null;
  try {
    const port = await readPort(profile);
    const target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
    cdp = await connect(target.webSocketDebuggerUrl);
    await cdp.send('Runtime.enable');
    await cdp.send('Page.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
    // the evening of a December day, and the high tier whatever the software renderer manages
    await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: `(() => { const D = Date; const off = new D(${JSON.stringify(DATE)}).getTime() - D.now();
      window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + off); } static now() { return D.now() + off; } };
      try { localStorage.setItem('whisker-walk-settings', JSON.stringify({ quality: 'high' })); } catch {} })();` });
    await cdp.send('Page.navigate', { url: `${BASE}/?${QUERY}` });
    const ev = (e) => evaluate(cdp, e);
    for (let i = 0; i < 240 && !(await ev("!!(window.__ww && document.querySelector('#btn-start'))").catch(() => false)); i++) await sleep(500);
    await ev("window.__ww.progression.state.area = 'treehouse'; document.querySelector('#btn-start').click()");
    for (let i = 0; i < 400; i++) {
      const s = await ev('(() => { const s = window.__ww.session; return s ? [s.areaId, !!s.started, !!s.areaLife] : null; })()');
      if (s && s[0] === 'treehouse' && s[1]) break;
      await ev('window.__ww.player.setTouchEngaged(true)');
      await sleep(500);
    }
    await sleep(6000); // the lazy stages and the life
    await ev("[...document.querySelectorAll('button')].filter((b) => b.textContent.trim() === 'OK').forEach((b) => b.click())"); // close the story's opening card, so the pictures are the walk
    await sleep(500);
    for (const [name, s] of Object.entries(SHOTS)) {
      if (ONLY && !ONLY.includes(name)) continue;
      await ev(`(() => { const s = window.__ww.session; s.cat.position.set(${s.cat.join(',')}); s.cat.rotation.y = 0;
        window.__cam = null; window.__shotCam = ${s.cam ? JSON.stringify({ cam: s.cam, look: s.look }) : 'null'};
        if (${s.yaw !== undefined}) window.__ww.player.setViewYaw(${s.yaw ?? 0});
        const hook = window.__ww.session.scene; if (!hook.userData.shotHook) { hook.userData.shotHook = true; const prev = hook.onBeforeRender;
          hook.onBeforeRender = (r, sc, camera) => { const c = window.__shotCam; if (camera.isPerspectiveCamera) window.__cam = camera; if (c && camera.isPerspectiveCamera) { camera.position.set(...c.cam); camera.lookAt(...c.look); camera.updateMatrixWorld(); } prev?.(r, sc, camera); }; }
        return 1; })()`);
      if (s.pre) console.log(name, JSON.stringify(await ev(`((s) => { ${s.pre} })(window.__ww.session)`)));
      await sleep(3500);
      if (EVAL) {
        const out = await ev(`(async (name, s, cam) => { ${readFileSync(EVAL, 'utf8')} })(${JSON.stringify(name)}, window.__ww.session, window.__cam)`);
        console.log(name, JSON.stringify(out));
        await sleep(2500);
      }
      const r = await cdp.send('Page.captureScreenshot', { format: 'png' });
      writeFileSync(join(OUT, `${name}.png`), Buffer.from(r.data, 'base64'));
      console.log('shot', name);
    }
  } finally {
    try { cdp?.close?.(); } catch { /* closing */ }
    chrome.kill();
    await sleep(500);
    try { rmSync(profile, { recursive: true, force: true }); } catch { /* the browser may still hold it */ }
  }
}
await run();
process.exit(0);
