// Photographs and measures tools/verify/verify-phone-card-sentence.html into tools/verify/phone-card-sentence-pics/ (gitignored).
//   node node_modules/vite/bin/vite.js --port 5432 --strictPort      (first)
//   node tools/verify/phone-card-sentence-shot.mjs [--base http://localhost:5432]    (before = ?before=1, then after, per place and size)
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { connect, evaluate, readPort } from '../../scripts/record-page.mjs';

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const BASE = arg('--base', 'http://localhost:5432');
const OUT = resolve('tools/verify/phone-card-sentence-pics');
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME');
mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
for (const place of ['reef', 'farm', 'neighborhood']) {
  for (const [w, h] of [[360, 640], [640, 360], ...(place === 'reef' ? [[390, 844]] : [])]) {
    for (const label of ['before', 'after']) {
      const profile = mkdtempSync(join(tmpdir(), 'cardsentence-'));
      const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profile, '--window-size=' + w + ',' + h, '--mute-audio', '--no-first-run', 'about:blank'], { stdio: 'ignore' });
      try {
        const port = await readPort(profile);
        const url = BASE + '/tools/verify/verify-phone-card-sentence.html?place=' + place + (label === 'before' ? '&before=1' : '');
        const target = await (await fetch('http://127.0.0.1:' + port + '/json/new?' + encodeURIComponent(url), { method: 'PUT' })).json();
        const cdp = await connect(target.webSocketDebuggerUrl);
        await cdp.send('Runtime.enable');
        await cdp.send('Page.enable');
        await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
        while (!(await evaluate(cdp, 'window.__ready === true'))) await sleep(200);
        await sleep(500);
        const m = await evaluate(cdp, 'window.__measure()');
        const shot = await cdp.send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: w, height: h, scale: 1 } });
        writeFileSync(OUT + '/' + place + '-' + label + '-' + w + 'x' + h + '.png', Buffer.from(shot.data, 'base64'));
        console.log(place, label, w + 'x' + h, m.w.toFixed(0) + 'x' + m.h.toFixed(0), (m.share * 100).toFixed(1) + '%', JSON.stringify(m.text.slice(0, 90)));
        cdp.close();
      } finally {
        chrome.kill('SIGKILL');
        await sleep(200);
        rmSync(profile, { recursive: true, force: true });
      }
    }
  }
}
