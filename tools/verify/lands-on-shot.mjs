// Photographs and measures Change place and Settings in the real game, into tools/verify/lands-on/ (gitignored).
//   node tools/verify/map-screen-shot.mjs <before|after>     (starts its own Vite server and headless Chrome)
//   node tools/verify/map-screen-shot.mjs sheet              (one picture sheet of what the two runs took)
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createServer } from 'vite';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { connect, evaluate, readPort } from '../../scripts/record-page.mjs';

const OUT = resolve('tools/verify/lands-on');
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME');
mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// name, width, height, touch
const SIZES = [['desktop-1440x900', 1440, 900, false], ['desktop-1280x800', 1280, 800, false], ['phone-390x844', 390, 844, true],
  ['phone-side-844x390', 844, 390, true], ['tablet-820x1180', 820, 1180, true]];

async function withPage(w, h, touch, run) {
  const profile = mkdtempSync(join(tmpdir(), 'mapshot-'));
  const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profile, `--window-size=${w},${h}`,
    '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio', '--no-first-run', 'about:blank'], { stdio: 'ignore' });
  try {
    const port = await readPort(profile);
    const target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
    const cdp = await connect(target.webSocketDebuggerUrl);
    await cdp.send('Runtime.enable');
    await cdp.send('Page.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: touch });
    if (touch) await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await run(cdp);
    cdp.close();
  } finally {
    chrome.kill('SIGKILL');
    await sleep(300);
    rmSync(profile, { recursive: true, force: true });
  }
}

async function until(cdp, expr, ms = 90000) {
  const end = Date.now() + ms;
  while (!(await evaluate(cdp, expr))) {
    if (Date.now() > end) throw new Error('timed out: ' + expr);
    await sleep(200);
  }
}
const png = async (cdp, w, h) => Buffer.from((await cdp.send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: w, height: h, scale: 1 } })).data, 'base64');
const click = (cdp, sel) => evaluate(cdp, `(() => { const e = document.querySelector(${JSON.stringify(sel)}); e?.click(); return !!e; })()`);


const server = await createServer({ server: { port: 5442, strictPort: true }, logLevel: 'error' });
await server.listen();
const url = server.resolvedUrls.local[0];
console.log('PID', process.pid);
const info = `(() => { const svg = document.querySelector('.world-map'); const b = [...document.querySelectorAll('.wm-badge')].map((e) => e.getAttribute('data-land') + ':' + getComputedStyle(e.parentElement).display);
  return { tier: svg?.getAttribute('data-tier'), view: svg?.getAttribute('viewBox'), badges: b }; })()`;
const LANDS = (process.argv[2] || 'sunlands,wilds,sky').split(',');
try {
  for (const [name, w, h, touch] of [['1840x1160', 1840, 1160, false], ['390x844', 390, 844, true]].filter((x) => !process.env.SIZE || x[0] === process.env.SIZE)) {
    for (const mode of (process.env.MODES || 'old,new').split(',')) {
      await withPage(w, h, touch, async (cdp) => {
        await cdp.send('Page.navigate', { url: url + '?map=' + mode });
        await until(cdp, `!!window.__ww && !!document.querySelector('#homebase .dr-today-card')`);
        await sleep(1500);
        await evaluate(cdp, `(() => { document.querySelectorAll('.colony-news, .visit-cel').forEach((e) => e.remove()); return true; })()`);
        await click(cdp, '#homebase .dr-today-card');
        await until(cdp, `!!document.querySelector('.hb-sheet-map .wm-frame, .hb-sheet-map [data-wwm]')`);
        await sleep(4000);
        const save = async (n) => writeFileSync(join(OUT, `${mode === 'old' ? '2d' : '3d'}-${n}-${name}.png`), await png(cdp, w, h));
        if (mode === 'old') {
          await save('1-open');
          for (let i = 0; i < 12; i++) { await click(cdp, '[data-wm-zoom="out"]'); await sleep(150); }
          await sleep(1200);
          await save('2-world');
          console.log(name, 'world', JSON.stringify(await evaluate(cdp, info)));
          for (const land of LANDS) {
            await evaluate(cdp, `(() => { const e = document.querySelector('.wm-badge[data-land="${land}"]'); e.dispatchEvent(new MouseEvent('click', { bubbles: true })); return !!e; })()`);
            await sleep(1000);
            await save('3-opened-' + land);
            console.log(name, land, JSON.stringify(await evaluate(cdp, info)).slice(0, 160));
            for (let i = 0; i < 12; i++) { await click(cdp, '[data-wm-zoom="out"]'); await sleep(100); }
            await sleep(600);
          }
        } else {
          await click(cdp, '[data-wwm-whole]');
          await sleep(3500);
          await save('1-whole');
          await click(cdp, '[data-wwm-lands]');
          await sleep(1500);
          await save('2-lands-list');
          await click(cdp, '[data-wwm-land="sunlands"]');
          await sleep(1500);
          await save('3-land-card-sunlands');
        }
      });
    }
  }
} finally { await server.close(); }
process.exit(0);
