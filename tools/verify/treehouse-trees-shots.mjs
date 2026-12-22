// Treehouse Village pictures from fixed spots (the REAL game, the real renderer): the window glow, the villagers, the tree cats and the figures in front of the huts, on an evening in December
// (winter and the holiday lights), into tools/verify/treehouse-big-plants-r2-pics/<tag>/ (gitignored). Run the same script on two checkouts for before and after.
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
const DATE = arg('--date', '2026-06-20T12:00:00'); const TIER = arg('--tier', 'high'); const W = +arg('--w', 1280), H = +arg('--h', 720);
const QUERY = arg('--query', 'jobs=1&jobdev=treehouse-kite');
const EVAL = arg('--eval', null); // a probe file: an async function body run before each shot (name, session, camera); its answer is printed
const OUT = resolve('tools/verify/treehouse-big-plants-r2-pics', TAG);
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME');
mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// name: [cat x, y, z], camera [x, y, z], look-at [x, y, z] (a fixed camera, so before and after are the same view)
const SHOTS = {
  arrival: { cat: [0, 0, 25.9], yaw: 0 },
  north: { cat: [0, 0, 10], yaw: Math.PI },
  east: { cat: [20, 0, 2], yaw: Math.PI / 2 },
  west: { cat: [-20, 0, 2], yaw: -Math.PI / 2 },
  path_ne: { cat: [14, 0, -14], yaw: Math.PI * 0.75 },
  path_sw: { cat: [-14, 0, 16], yaw: -Math.PI * 0.25 },
  wide: { cat: [0, 0, 10], cam: [0, 14, 31], look: [0, 4, -30] },
  close: { cat: [29, 0, -12], cam: [31.2, 1.6, -8.5], look: [37.5, 3.2, -14] },
  closetop: { cat: [29, 0, -12], cam: [30.5, 1.2, -13], look: [37.2, 7, -14] },
};

async function run() {
  const profile = mkdtempSync(join(tmpdir(), 'thglow-'));
  const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, `--window-size=${W},${H}`,
    '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--no-first-run', '--no-default-browser-check', 'about:blank'], { stdio: 'ignore' });
  let cdp = null;
  try {
    const port = await readPort(profile);
    const target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
    cdp = await connect(target.webSocketDebuggerUrl);
    await cdp.send('Runtime.enable');
    await cdp.send('Page.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
    // the evening of a December day, and the high tier whatever the software renderer manages
    await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: `(() => { const D = Date; const off = new D(${JSON.stringify(DATE)}).getTime() - D.now();
      window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + off); } static now() { return D.now() + off; } };
      try { localStorage.setItem('whisker-walk-settings', JSON.stringify({ quality: '${TIER}' })); } catch {} })();` });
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
