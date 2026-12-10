// Skyreach strays, before/after (the REAL renderer, the real game on ?skyreach=1): the walk from spawn and from pad A after the cats have had time to roam, at
// 390x844 and 1280x800, into tools/verify/skyreach-strays-pics/ (gitignored). It also prints how many strays the walk made and how many are off both islands.
//   node node_modules/vite/bin/vite.js --port 5437 --strictPort      (first; stop it by its own process id afterwards)
//   node tools/verify/skyreach-strays-shots.mjs --tag after [--base http://localhost:5437]
// For "before", take `strays: false` out of src/world/skyreach.js for the run and put it back. Headless shell or $WW_CHROME only.
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { readPort, connect, evaluate } from '../../scripts/record-page.mjs';

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const BASE = arg('--base', 'http://localhost:5437');
const TAG = arg('--tag', 'after');
const OUT = resolve('tools/verify/skyreach-strays-pics');
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME (the installed Google Chrome is not used here)');
mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SIZES = [{ w: 390, h: 844, mobile: true }, { w: 1280, h: 800, mobile: false }];

async function run({ w, h, mobile }) {
  const size = `${w}x${h}`;
  const profile = mkdtempSync(join(tmpdir(), 'skystrays-'));
  const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, `--window-size=${w},${h}`,
    '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--no-first-run', '--no-default-browser-check', 'about:blank'], { stdio: 'ignore' });
  let cdp = null;
  try {
    const port = await readPort(profile);
    const target = await (await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent(`${BASE}/?skyreach=1`)}`, { method: 'PUT' })).json();
    cdp = await connect(target.webSocketDebuggerUrl);
    await cdp.send('Runtime.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile, screenWidth: w, screenHeight: h });
    if (mobile) await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    const ev = (e) => evaluate(cdp, e);
    for (let i = 0; i < 240 && !(await ev("!!document.querySelector('#btn-start')")); i++) await sleep(500);
    await ev("document.querySelector('#btn-start').click()");
    for (let i = 0; i < 400; i++) {
      const s = await ev('(() => { const s = window.__ww.session; return s ? [s.areaId, !!s.started] : null; })()');
      if (s && s[0] === 'skyreach' && s[1]) break;
      if (mobile) await ev("document.getElementById('btn-resume')?.click()");
      await ev('window.__ww.player.setTouchEngaged(true)');
      await sleep(500);
    }
    await ev('window.__ww.player.setTouchEngaged(true)');
    await sleep(30000); // the cats roam
    const count = await ev(`(() => { const inside = (x, z, cx, rx, rz) => ((x - cx) / rx) ** 2 + (z / rz) ** 2 <= 1;
      const cats = window.__ww.session.strayCats.strays.map((c) => c.group.position);
      return [cats.length, cats.filter((p) => !inside(p.x, p.z, 0, 16, 13) && !inside(p.x, p.z, 39, 9, 7)).length]; })()`);
    console.log(TAG, size, `strays ${count[0]}, off both islands ${count[1]}`);
    // from the spawn side and from pad A, both facing the other island
    for (const [name, x] of [['spawn', -6], ['pad-a', 12]]) {
      await ev(`(() => { const s = window.__ww.session; s.cat.position.set(${x}, 0, 0); s.cat.rotation.y = 3 * Math.PI / 2; window.__ww.player.setViewYaw(-Math.PI / 2); return 1; })()`);
      await sleep(4000);
      const r = await cdp.send('Page.captureScreenshot', { format: 'png' });
      writeFileSync(join(OUT, `${TAG}-${name}-${size}.png`), Buffer.from(r.data, 'base64'));
    }
  } finally {
    cdp?.close();
    chrome.kill('SIGKILL');
    await sleep(300);
    rmSync(profile, { recursive: true, force: true });
  }
}

for (const size of SIZES) await run(size);
