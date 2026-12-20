// Pictures of Granite Valley on both maps with ?granite=1: node tools/verify/granite-map-shot.mjs  (pictures go to tools/verify/granite-map-pics/, gitignored)
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createServer } from 'vite';
import { pickChrome } from '../../scripts/chromepath.mjs';
import { connect, evaluate, readPort } from '../../scripts/record-page.mjs';

const OUT = resolve('tools/verify/granite-map-pics');
mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const server = await createServer({ server: { port: 5441, strictPort: false }, logLevel: 'error' });
await server.listen();
const url = server.resolvedUrls.local[0];
for (const [name, q] of [['2d', '?map=old&granite=1'], ['3d', '?map=new&granite=1'], ['2d-off', '?map=old'], ['3d-off', '?map=new']]) {
  const profile = mkdtempSync(join(tmpdir(), 'granshot-'));
  const chrome = spawn(pickChrome(), ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profile, '--window-size=1440,900',
    '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio', '--no-first-run', 'about:blank'], { stdio: 'ignore' });
  try {
    const port = await readPort(profile);
    const target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
    const cdp = await connect(target.webSocketDebuggerUrl);
    await cdp.send('Runtime.enable'); await cdp.send('Page.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    await cdp.send('Page.navigate', { url: url + q });
    const until = async (e, ms = 90000) => { const end = Date.now() + ms; while (!(await evaluate(cdp, e))) { if (Date.now() > end) throw new Error('timed out: ' + e); await sleep(250); } };
    await until(`!!window.__ww && !!document.querySelector('#homebase .dr-today-card')`);
    await evaluate(cdp, `(() => { const s = window.__ww.progression.state; for (const id of ['river', 'granite']) { if (!s.unlocked.areas.includes(id)) s.unlocked.areas.push(id); } s.walks.river = 3; return true; })()`);
    await evaluate(cdp, `(() => { document.querySelectorAll('.colony-news, .visit-cel').forEach((e) => e.remove()); document.querySelector('#homebase .dr-today-card')?.click(); return true; })()`);
    await sleep(6000);
    if (name.startsWith('3d')) { await evaluate(cdp, `(() => { [...document.querySelectorAll('button')].find((b) => /Whole map/.test(b.textContent))?.click(); return true; })()`); await sleep(5000); }
    const seen = await evaluate(cdp, `document.body.innerText.includes('Granite Valley') || !!document.querySelector('[data-area="granite"], [data-id="granite"]')`);
    console.log(name, 'granite on screen:', seen);
    writeFileSync(join(OUT, `${name}.png`), Buffer.from((await cdp.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
    cdp.close();
  } finally { chrome.kill('SIGKILL'); await sleep(300); rmSync(profile, { recursive: true, force: true }); }
}
await server.close();
process.exit(0);
