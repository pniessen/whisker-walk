// Photographs and measures tools/verify/verify-phone-skill-card.html into tools/verify/phone-skill-card-pics/ (gitignored).
//   node node_modules/vite/bin/vite.js --port 5431 --strictPort      (first)
//   node tools/verify/phone-skill-card-shot.mjs <before|after> [--base http://localhost:5431] [--skill id]
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { connect, evaluate, readPort } from '../../scripts/record-page.mjs';

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const label = process.argv[2] ?? 'after';
const BASE = arg('--base', 'http://localhost:5431');
const skill = arg('--skill', '');
const OUT = resolve('tools/verify/phone-skill-card-pics');
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME');
mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
for (const [w, h, desk] of [[390, 844, 0], [360, 640, 0], [1280, 800, 1]]) {
  const profile = mkdtempSync(join(tmpdir(), 'skillcard-'));
  const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profile, '--window-size=' + w + ',' + h, '--mute-audio', '--no-first-run', 'about:blank'], { stdio: 'ignore' });
  try {
    const port = await readPort(profile);
    const url = BASE + '/tools/verify/verify-phone-skill-card.html?desktop=' + desk + (skill ? '&skill=' + skill : '');
    const target = await (await fetch('http://127.0.0.1:' + port + '/json/new?' + encodeURIComponent(url), { method: 'PUT' })).json();
    const cdp = await connect(target.webSocketDebuggerUrl);
    await cdp.send('Runtime.enable');
    await cdp.send('Page.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
    while (!(await evaluate(cdp, 'window.__ready === true'))) await sleep(200);
    await evaluate(cdp, 'window.__shot("card")');
    await sleep(900); // the pop-in animation
    const m = await evaluate(cdp, 'window.__measure()');
    const shot = await cdp.send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: w, height: h, scale: 1 } });
    writeFileSync(OUT + '/' + label + '-' + w + 'x' + h + '.png', Buffer.from(shot.data, 'base64'));
    console.log(label, w + 'x' + h, m.skill, m.w.toFixed(0) + 'x' + m.h.toFixed(0), (m.share * 100).toFixed(1) + '%', 'min font', m.minFont + 'px');
    cdp.close();
  } finally {
    chrome.kill('SIGKILL');
    await sleep(200);
    rmSync(profile, { recursive: true, force: true });
  }
}
