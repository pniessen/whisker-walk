// Photographs tools/verify/snowville-people.html into tools/verify/snowville-people-pics/ (gitignored).
//   node node_modules/vite/bin/vite.js --port 5437 --strictPort      (first; stop it by its own process id afterwards)
//   node tools/verify/snowville-people-shot.mjs --label before [--base http://localhost:5437] [--only post,play]
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { readPort, connect, evaluate } from '../../scripts/record-page.mjs';

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const BASE = arg('--base', 'http://localhost:5437');
const LABEL = arg('--label', 'after');
const ONLY = arg('--only', null)?.split(',');
const OUT = resolve('tools/verify/snowville-people-pics');
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME (the installed Google Chrome is not used here)');
mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const PEOPLE = ['post', 'shov', 'kid', 'sled', 'lighter', 'lighterwalk', 'skater', 'angel', 'lying', 'roller', 'lamp2'];
const PLAY = ['lane', 'snowfall', 'tilly'];

const profile = mkdtempSync(join(tmpdir(), 'svpeople-'));
const chrome = spawn(CHROME, ['--headless=new', '--no-sandbox', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--window-size=960,540',
  '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--no-first-run', '--no-default-browser-check', 'about:blank'], { stdio: 'ignore' });
let cdp = null;
try {
  const port = await readPort(profile);
  const target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
  cdp = await connect(target.webSocketDebuggerUrl);
  await cdp.send('Runtime.enable');
  await cdp.send('Page.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 960, height: 540, deviceScaleFactor: 1, mobile: false });
  const open = async () => {
    await cdp.send('Page.navigate', { url: `${BASE}/tools/verify/snowville-people.html` });
    await sleep(1000);
    for (let i = 0; i < 240; i++) { if (await evaluate(cdp, 'window.__ready === true')) return; await sleep(500); }
    throw new Error('the page never got ready');
  };
  const take = async (file, expr) => {
    await open();
    const got = await evaluate(cdp, `(() => { try { return ${expr}; } catch (e) { return 'ERR ' + e.stack; } })()`);
    if (String(got).startsWith('ERR')) throw new Error(got);
    const r = await cdp.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(OUT, `${LABEL}-${file}.png`), Buffer.from(r.data, 'base64'));
    console.log(file, got,JSON.stringify(await evaluate(cdp, 'window.__info()')));
  };
  for (const p of PEOPLE) if (!ONLY || ONLY.includes(p)) for (const v of ['front', 'side', 'back']) await take(`${p}-${v}`, `window.__person('${p}', '${v}')`);
  for (const p of PLAY) if (!ONLY || ONLY.includes(p) || ONLY.includes('play')) await take(`play-${p}`, `window.__play('${p}')`);
} finally {
  cdp?.close?.();
  chrome.kill('SIGKILL');
  await sleep(500);
  rmSync(profile, { recursive: true, force: true });
}
