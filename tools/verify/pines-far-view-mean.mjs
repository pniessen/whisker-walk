// Mean brightness (0-255) of each picture pair in tools/verify/pines-far-view-pics/before and /after, read back through the headless browser's own decoder.
//   node tools/verify/pines-far-view-mean.mjs
import { spawn } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { readPort, connect, evaluate } from '../../scripts/record-page.mjs';

const DIR = resolve('tools/verify/pines-far-view-pics');
const [BEFORE = 'before', AFTER = 'after'] = process.argv.slice(2);
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME');
const profile = mkdtempSync(join(tmpdir(), 'pinesmean-'));
const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', 'about:blank'], { stdio: 'ignore' });
let cdp = null;
try {
  const port = await readPort(profile);
  const target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
  cdp = await connect(target.webSocketDebuggerUrl);
  await cdp.send('Runtime.enable');
  const mean = (b64) => evaluate(cdp, `(async () => { const img = new Image(); img.src = 'data:image/png;base64,${b64}'; await img.decode(); const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; return s / (d.length / 4); })()`);
  for (const f of readdirSync(join(DIR, AFTER)).filter((n) => n.endsWith('.png'))) {
    let b = null;
    try { b = await mean(readFileSync(join(DIR, BEFORE, f)).toString('base64')); } catch { /* no before picture of this name */ }
    const a = await mean(readFileSync(join(DIR, AFTER, f)).toString('base64'));
    console.log(f.padEnd(36), 'before', b === null ? '  -  ' : b.toFixed(1), 'after', a.toFixed(1), b === null ? '' : `${(((a - b) / b) * 100).toFixed(2)} %`);
  }
} finally {
  cdp?.close();
  chrome.kill('SIGKILL');
  await new Promise((r) => setTimeout(r, 300));
  rmSync(profile, { recursive: true, force: true });
}
