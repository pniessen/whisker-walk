// Pictures of Juniper's tour balloon (?tour=1) from the real game: the 3-D map, the 2-D map, the stop card, the flight and the
// landing, into tools/verify/tour-balloon-pics/ (gitignored). It runs its own Vite server and headless Chrome and closes both.
//   node tools/verify/tour-balloon-shot.mjs [--size 1280x800]
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createServer } from 'vite';
import { connect, evaluate, readPort } from '../../scripts/record-page.mjs';
import { pickChrome } from '../../scripts/chromepath.mjs';
import { trackBrowser } from '../../scripts/browserclose.mjs';

const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const [w, h] = arg('--size', '1280x800').split('x').map(Number);
const OUT = resolve('tools/verify/tour-balloon-pics');
mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const server = await createServer({ server: { port: 5391, strictPort: false }, logLevel: 'error' });
await server.listen();
const base = server.resolvedUrls.local[0];
const profile = mkdtempSync(join(tmpdir(), 'tour-shot-'));
const chrome = spawn(pickChrome(), ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, `--window-size=${w},${h}`,
  '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--mute-audio', '--no-first-run', '--no-default-browser-check', 'about:blank'], { stdio: 'ignore' });
chrome.on('error', (err) => { console.error(`no Chrome: ${err.message}`); process.exit(2); });
const browser = trackBrowser(chrome, { profile });
try {
  const port = await readPort(profile);
  const pages = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const cdp = await connect(pages.find((p) => p.type === 'page').webSocketDebuggerUrl);
  await cdp.send('Runtime.enable');
  await cdp.send('Page.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
  const run = (code) => evaluate(cdp, code);
  const until = async (code, what, ms = 180000) => {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      if (await run(code).catch(() => false)) return;
      await sleep(500);
    }
    throw new Error(`timed out waiting for ${what}`);
  };
  const shot = async (name) => {
    const r = await cdp.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(OUT, `${name}.png`), Buffer.from(r.data, 'base64'));
    console.log('shot', name);
  };
  const click = (sel) => run(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; if (e.click) e.click(); else e.dispatchEvent(new MouseEvent('click', { bubbles: true })); return true; })()`);

  for (const [map, name] of [['new', 'map3d'], ['old', 'map2d']]) {
    await cdp.send('Page.navigate', { url: `${base}?tour=1&map=${map}` });
    await until('!!window.__ww && !!document.querySelector(\'[data-dr-sheet="places"]\')', 'the home screen');
    await sleep(2000);
    // the home screen's first cards ("Not now"), then Change place
    await run('(() => { for (const b of document.querySelectorAll(".nearby-card-later, #confirm-card-no")) b.click(); return true; })()');
    await click('[data-dr-sheet="places"]');
    if (map === 'new') {
      await until('!!document.querySelector("button[data-tour-balloon]")', 'the 3-D balloon');
      await sleep(3000);
      await click('[data-wwm-whole]');
      await sleep(5000);
      await shot('map3d-whole');
      await click('[data-wwm-whole]');
      await sleep(3000);
    } else await until('!!document.querySelector("svg [data-tour-balloon]")', 'the 2-D balloon');
    await sleep(1500);
    await shot(name);
  }
  await click('svg [data-tour-balloon]');
  await until('!!document.getElementById("tour-card")', 'the card', 20000);
  await sleep(500);
  await shot('card');
  await click('[data-tour-stop]');
  await sleep(1800);
  await shot('flight');
  await until('!!window.__ww.session && !!window.__ww.session.scene.getObjectByName("tour-balloon")', 'the landing');
  await run('(() => { const b = document.querySelector("#btn-resume, #btn-ready"); if (b) b.click(); window.__ww.player.setTouchEngaged(true); return true; })()');
  await until('window.__ww.session.cat.visible', 'the cat to step out');
  await sleep(2500);
  await shot('landing');
  await run('(() => { const s = window.__ww.session; s.cat.position.z -= 4; return true; })()');
  await sleep(2500);
  await shot('landing-home');
  cdp.close();
} finally {
  await browser.close?.();
  await server.close();
}
process.exit(0);
