// Treehouse Village wild animals: pictures from fixed spots (the REAL game, the real renderer) into tools/verify/treehouse-wild-animals-pics/<before|after>/ (gitignored).
// "before" hides the animals' mesh (treehouse:wild) in the same build, so both sets are the same views of the same tree.
//   node node_modules/vite/bin/vite.js --port 5432 --strictPort      (first; stop it by its own process id afterwards)
//   node tools/verify/treehouse-wild-shots.mjs --tag before|after [--size 1280x720] [--suffix _phone] [--only a,b] [--base http://localhost:5432]
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { readPort, connect, evaluate } from '../../scripts/record-page.mjs';

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const BASE = arg('--base', 'http://localhost:5432');
const TAG = arg('--tag', 'after');
const SIZE = arg('--size', '1280x720').split('x').map(Number);
const SUFFIX = arg('--suffix', '');
const DATE = arg('--date', null); // a fixed date (the season shows: 2026-06-15T12:00:00 is summer, the hedgehogs' time)
const ONLY = arg('--only', null)?.split(',');
const OUT = resolve('tools/verify/treehouse-wild-animals-pics', TAG);
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME');
mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// name: cat [x, y, z], camera [x, y, z], look-at [x, y, z] (a fixed camera: before and after are the same view). The path views stand where the game's follow camera does (about 7 m behind, 3.6 up).
const SHOTS = {
  path1: { cat: [-1.2, 0, 22.2], cam: [-0.4, 3.6, 28.6], look: [-1.8, 0.3, 17] },
  path2: { cat: [-2.4, 0, 17.4], cam: [-1.2, 3.6, 23.6], look: [-1.8, 0.3, 11.5] },
  path3: { cat: [-1.2, 0, 11.6], cam: [-0.4, 3.6, 18], look: [-0.8, 0.3, 5.5] },
  hogclose: { cat: [-1.2, 0, 22.2], cam: [-2.3, 0.8, 22.9], look: [-3.2, 0.15, 20.6] },
  rabclose: { cat: [-1.2, 0, 14], cam: [-1.6, 0.9, 17.8], look: [0.5, 0.2, 15.4] },
  catwith: { cat: [-2.4, 0, 19.0], cam: [-0.4, 1.8, 23.0], look: [-3.2, 0.2, 20.6] },
};

async function run() {
  const profile = mkdtempSync(join(tmpdir(), 'thwild-'));
  const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, `--window-size=${SIZE[0]},${SIZE[1]}`,
    '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--no-first-run', '--no-default-browser-check', 'about:blank'], { stdio: 'ignore' });
  let cdp = null;
  try {
    const port = await readPort(profile);
    const target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
    cdp = await connect(target.webSocketDebuggerUrl);
    await cdp.send('Runtime.enable');
    await cdp.send('Page.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: SIZE[0], height: SIZE[1], deviceScaleFactor: 1, mobile: SIZE[0] < 600 });
    await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: `(() => { ${DATE ? `const D = Date; const off = new D(${JSON.stringify(DATE)}).getTime() - D.now(); window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + off); } static now() { return D.now() + off; } };` : ''} try { localStorage.setItem('whisker-walk-settings', JSON.stringify({ quality: 'high' })); } catch {} })();` });
    await cdp.send('Page.navigate', { url: `${BASE}/` });
    const ev = (e) => evaluate(cdp, e);
    for (let i = 0; i < 240 && !(await ev("!!(window.__ww && document.querySelector('#btn-start'))").catch(() => false)); i++) await sleep(500);
    await ev("window.__ww.progression.state.area = 'treehouse'; document.querySelector('#btn-start').click()");
    for (let i = 0; i < 400; i++) {
      const s = await ev('(() => { const s = window.__ww.session; return s ? [s.areaId, !!s.started, !!s.areaLife] : null; })()');
      if (s && s[0] === 'treehouse' && s[1]) break;
      await ev('window.__ww.player.setTouchEngaged(true)');
      await sleep(500);
    }
    await sleep(6000);
    await ev("[...document.querySelectorAll('button')].filter((b) => b.textContent.trim() === 'OK').forEach((b) => b.click())");
    await sleep(500);
    const hide = TAG === 'before';
    console.log('wild mesh', await ev(`(() => { const o = window.__ww.session.scene.getObjectByName('treehouse:wild'); if (o && ${hide}) o.visible = false; return o ? o.children.length + ' child, visible ' + o.visible : 'none'; })()`));
    for (const [name, s] of Object.entries(SHOTS)) {
      if (ONLY && !ONLY.includes(name)) continue;
      await ev(`(() => { const s = window.__ww.session; s.cat.position.set(${s.cat.join(',')}); s.cat.rotation.y = 0;
        window.__shotCam = ${JSON.stringify({ cam: s.cam, look: s.look })};
        const hook = window.__ww.session.scene; if (!hook.userData.shotHook) { hook.userData.shotHook = true; const prev = hook.onBeforeRender;
          hook.onBeforeRender = (r, sc, camera) => { const c = window.__shotCam; if (c && camera.isPerspectiveCamera) { camera.position.set(...c.cam); camera.lookAt(...c.look); camera.updateMatrixWorld(); } prev?.(r, sc, camera); }; }
        return 1; })()`);
      await sleep(3500);
      const r = await cdp.send('Page.captureScreenshot', { format: 'png' });
      writeFileSync(join(OUT, `${name}${SUFFIX}.png`), Buffer.from(r.data, 'base64'));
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
