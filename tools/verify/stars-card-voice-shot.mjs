// Photographs tools/verify/verify-stars-card-voice.html into tools/verify/stars-card-voice/ (gitignored) and prints what is visible, with the card up and after it has gone.
//   node node_modules/vite/bin/vite.js --port 5437 --strictPort      (first)
//   node tools/verify/stars-card-voice-shot.mjs <before|after> [--base http://localhost:5437]
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { connect, evaluate, readPort } from '../../scripts/record-page.mjs';

const i = process.argv.indexOf('--base');
const BASE = i > 0 ? process.argv[i + 1] : 'http://localhost:5437';
const label = process.argv[2] ?? 'after';
const OUT = resolve('tools/verify/stars-card-voice');
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME');
mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
for (const [w, h, desk] of [[390, 844, 0], [360, 640, 0], [640, 360, 0], [1280, 800, 1]]) {
  for (const name of ['line', 'chip', 'hint']) {
    const profile = mkdtempSync(join(tmpdir(), 'starsvoice-'));
    const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profile, '--window-size=' + w + ',' + h, '--mute-audio', '--no-first-run', 'about:blank'], { stdio: 'ignore' });
    try {
      const port = await readPort(profile);
      const url = BASE + '/tools/verify/verify-stars-card-voice.html?desktop=' + desk;
      const target = await (await fetch('http://127.0.0.1:' + port + '/json/new?' + encodeURIComponent(url), { method: 'PUT' })).json();
      const cdp = await connect(target.webSocketDebuggerUrl);
      await cdp.send('Runtime.enable');
      await cdp.send('Page.enable');
      await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
      while (!(await evaluate(cdp, 'window.__ready === true'))) await sleep(200);
      await evaluate(cdp, `window.__shot(${JSON.stringify(name)})`);
      await sleep(900); // the pop-in animation
      const up = await evaluate(cdp, 'window.__state()');
      const shot = await cdp.send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: w, height: h, scale: 1 } });
      writeFileSync(`${OUT}/${label}-${w}x${h}-${name}.png`, Buffer.from(shot.data, 'base64'));
      await sleep(2900); // into the fade (3.6 s to 4.3 s)
      const fading = await evaluate(cdp, 'window.__state()');
      await sleep(900); // gone
      const gone = await evaluate(cdp, 'window.__state()');
      const seen = (s) => Object.keys(s).filter((k) => s[k]).join('+') || '-';
      console.log(label, `${w}x${h}`, name, '| up:', seen(up), '| fading:', seen(fading), '| gone:', seen(gone));
      cdp.close();
    } finally {
      chrome.kill('SIGKILL');
      await sleep(200);
      rmSync(profile, { recursive: true, force: true });
    }
  }
}
