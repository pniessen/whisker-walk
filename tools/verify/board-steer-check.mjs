// The Board build's touch steering in the real game: a stand-in Board bridge (window.BoardSDK), a 1920x1080 touch glass, a walk by the
// tour balloon to Canal Lock and one from home, and a finger held beside the cat. Prints how far she walked and any page error; exits 1 when
// she did not move. Runs its own Vite server (mode board) and headless Chrome and closes both.
//   node tools/verify/board-steer-check.mjs [balloon|home]
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'vite';
import { connect, evaluate, readPort } from '../../scripts/record-page.mjs';
import { pickChrome } from '../../scripts/chromepath.mjs';
import { trackBrowser } from '../../scripts/browserclose.mjs';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const server = await createServer({ mode: 'board', server: { port: 5393, strictPort: false }, logLevel: 'error' });
await server.listen();
const base = server.resolvedUrls.local[0];
const profile = mkdtempSync(join(tmpdir(), 'board-steer-'));
const chrome = spawn(pickChrome(), ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--window-size=1920,1080',
  '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--mute-audio', '--no-first-run', '--no-default-browser-check', 'about:blank'], { stdio: 'ignore' });
const browser = trackBrowser(chrome, { profile });
let bad = 0;
try {
  const port = await readPort(profile);
  const pages = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const cdp = await connect(pages.find((p) => p.type === 'page').webSocketDebuggerUrl);
  await cdp.send('Runtime.enable');
  await cdp.send('Page.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 0.5, mobile: true });
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  // Every bridge call answers nothing: the Board's saves and profiles stay off, its touch layer runs.
  await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: `window.BoardSDK = new Proxy({}, { get: () => () => undefined });
    window.__errs = []; addEventListener('error', (e) => window.__errs.push(e.message));` });
  const run = (code) => evaluate(cdp, code);
  const until = async (code, what, ms = 180000) => {
    const end = Date.now() + ms;
    while (Date.now() < end) { if (await run(code).catch(() => false)) return; await sleep(500); }
    throw new Error(`timed out waiting for ${what}`);
  };
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  for (const how of process.argv[2] ? [process.argv[2]] : ['balloon', 'home']) {
    await cdp.send('Page.navigate', { url: base });
    await sleep(1500);
    await until('!!window.__ww && !!document.querySelector(\'[data-dr-sheet="places"]\')', 'the home screen');
    await sleep(2000);
    await run('(() => { for (const b of document.querySelectorAll(".nearby-card-later, #confirm-card-no")) b.click(); return true; })()');
    if (how === 'balloon') {
      await run('import("/src/tourflag.js").then((m) => { window.__seam = m.tourSeam; return true; })');
      await until('!!(window.__seam && window.__seam.open)', 'the tour balloon');
      await run('window.__seam.open(); true');
      await until('!!document.querySelector(\'[data-tour-stop="canallock"]\')', 'the stops', 20000);
      await run('document.querySelector(\'[data-tour-stop="canallock"]\').click(); true');
      await until('!!window.__ww.session?.scene.getObjectByName("tour-balloon") && window.__ww.session.cat.visible && !document.getElementById("tour-flight")', 'the landing');
    } else {
      await run('document.querySelector("#btn-start, [data-start-walk], .hb-start, .dr-start")?.click(); true');
      await until('!!window.__ww.session', 'the walk', 60000);
    }
    await run('document.querySelector("#btn-resume, #btn-ready")?.click(); true'); // (a walk picked up again opens on its card)
    await until('window.__ww.player.engaged', 'the walk to start', 60000);
    await sleep(2000);
    const at = () => run('(() => { const p = window.__ww.session.cat.position; return JSON.stringify([p.x, p.z]); })()').then(JSON.parse);
    const a = await at();
    await touch('touchStart', 1500, 800);
    await sleep(6000);
    await touch('touchEnd');
    const b = await at();
    const m = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const errs = await run('JSON.stringify(window.__errs.slice(0, 3))');
    if (!(m > 0.5)) bad++;
    console.log(`${how}: she walked ${m.toFixed(2)} m under a held finger ${m > 0.5 ? 'ok' : 'WRONG'} errors ${errs}`);
  }
  cdp.close();
} finally {
  await browser.close?.();
  await server.close();
}
process.exit(bad ? 1 : 0);
