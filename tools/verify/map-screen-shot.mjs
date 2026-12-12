// Photographs and measures Change place and Settings in the real game, into tools/verify/map-screen-pics/ (gitignored).
//   node tools/verify/map-screen-shot.mjs <before|after>     (starts its own Vite server and headless Chrome)
//   node tools/verify/map-screen-shot.mjs sheet              (one picture sheet of what the two runs took)
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createServer } from 'vite';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { connect, evaluate, readPort } from '../../scripts/record-page.mjs';

const label = process.argv[2] ?? 'after';
const OUT = resolve('tools/verify/map-screen-pics');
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

async function takeSheet() {
  const sizes = ['desktop-1440x900', 'desktop-1280x800', 'phone-390x844', 'phone-side-844x390', 'tablet-820x1180'];
  const img = (f, w) => `<figure><img width="${w}" src="data:image/png;base64,${readFileSync(join(OUT, f)).toString('base64')}"><figcaption>${f}</figcaption></figure>`;
  const rows = sizes.map((s) => {
    const w = s.startsWith('desktop') ? 560 : s.includes('side') ? 480 : 260;
    return ['places', 'settings'].map((what) => `<div>${img(`before-${what}-${s}.png`, w)}${img(`after-${what}-${s}.png`, w)}</div>`).join('');
  }).join('');
  const page = join(OUT, 'sheet.html');
  writeFileSync(page, `<!doctype html><style>body{margin:12px;background:#fff;font:13px sans-serif}div{display:flex;gap:16px;margin-bottom:14px;align-items:flex-start}figure{margin:0}img{display:block;border:1px solid #999}</style>${rows}`);
  await withPage(1160, 900, false, async (cdp) => {
    await cdp.send('Page.navigate', { url: 'file://' + page });
    await sleep(2000);
    const h = await evaluate(cdp, 'document.documentElement.scrollHeight');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1160, height: h, deviceScaleFactor: 1, mobile: false });
    await sleep(1000);
    writeFileSync(join(OUT, 'sheet.png'), await png(cdp, 1160, h));
  });
}

if (label === 'sheet') {
  await takeSheet();
} else {
  const server = await createServer({ server: { port: 5437, strictPort: false }, logLevel: 'error' });
  await server.listen();
  const url = server.resolvedUrls.local[0];
  try {
    // `after tv`: only the TV layout (?tv=1).
    const tv = process.argv[3] === 'tv';
    for (const [name, w, h, touch] of tv ? [['tv-1920x1080', 1920, 1080, false]] : SIZES) {
      await withPage(w, h, touch, async (cdp) => {
        await cdp.send('Page.navigate', { url: url + (tv ? '?tv=1' : '') });
        await until(cdp, `!!window.__ww && !!document.querySelector('#homebase .dr-today-card')`);
        // a save with a picked clan and the Glow Collar, so both rows show
        await evaluate(cdp, `(() => { const p = window.__ww.progression; const s = p.state;
          s.clanPick = { mine: 'river', partner: null, partnerId: null };
          if (!s.unlocked.accessories.includes('glow')) s.unlocked.accessories.push('glow');
          s.equipped.collar = 'glow'; p.setMapMode(s.mapMode === 'turn' ? 'north' : 'turn'); p.setMapMode('north'); return true; })()`);
        await sleep(300);
        await cdp.send('Page.reload');
        await sleep(500);
        await until(cdp, `!!window.__ww && !!document.querySelector('#homebase .dr-today-card')`);
        await sleep(1500);
        await evaluate(cdp, `(() => { document.querySelectorAll('.colony-news, .visit-cel').forEach((e) => e.remove()); return true; })()`);
        if (!(await click(cdp, '#homebase .dr-today-card'))) throw new Error('no today card');
        await until(cdp, `!!document.querySelector('.hb-sheet-map .world-map')`);
        await sleep(2500);
        const m = await evaluate(cdp, `(() => { const r = (s) => document.querySelector(s)?.getBoundingClientRect(); const hb = document.getElementById('homebase');
          return { map: Math.round(r('.wm-frame').height), width: Math.round(r('.wm-frame').width), top: Math.round(r('.wm-frame').top), below: Math.round(innerHeight - r('.wm-frame').bottom),
            scroll: hb.scrollHeight - hb.clientHeight, view: document.querySelector('.world-map').getAttribute('viewBox') }; })()`);
        console.log(label, name, JSON.stringify(m));
        writeFileSync(join(OUT, `${label}-places-${name}.png`), await png(cdp, w, h));
        await click(cdp, '#hb-back');
        await sleep(500);
        await click(cdp, '[data-dr-sheet="menu"]');
        await sleep(500);
        await click(cdp, '[data-dr-sheet="controls"]');
        await until(cdp, `!!document.querySelector('.settings-section')`);
        await sleep(800);
        writeFileSync(join(OUT, `${label}-settings-${name}.png`), await png(cdp, w, h));
      });
    }
  } finally {
    await server.close();
  }
}
process.exit(0);
