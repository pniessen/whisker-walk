// Skyreach big-plants pictures (the real game on ?skyreach=1) from the walk camera, into tools/verify/skyreach-water-and-weather-pics/<before|after>/ (gitignored).
//   node tools/verify/skyreach-water-weather-shot.mjs --set before|after [--port 5437] [--only 960|390]
// Headless shell or $WW_CHROME only.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { readPort, connect, evaluate } from '../../scripts/record-page.mjs';

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const PORT = arg('--port', '5437');
const BASE = `http://localhost:${PORT}`;
const SET = arg('--set', 'after');
const OUT = resolve(arg('--out', `tools/verify/skyreach-water-and-weather-r2-pics`), SET);
const CHROME = pickChrome();
if (CHROME === APP_CHROME || !existsSync(CHROME)) throw new Error(`no headless shell at ${CHROME}: set WW_CHROME`);
mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SIZES = [{ w: 960, h: 540, tag: '960x540', mobile: false }, { w: 390, h: 844, tag: '390x844', mobile: true }];
// name, cat spot, look-at spot
const VIEWS = [
  ['1-path-east', -9, 0, 12, 0],
  ['2-north-east', -3, -3, 12, -11],
  ['3-south-east', -3, 3, 12, 11],
  ['4-back-west', 5, 1, -15, -4],
  ['5-close-rim', 4.5, -6.5, 7, -11.7],
  ['6-cat-and-stand', 3.5, 5.5, 9.8, 10.2],
  ['7-ledge-b', 34, 2, 44, 0],
];

async function run({ w, h, tag, mobile }) {
  const profile = mkdtempSync(join(tmpdir(), 'skyreachp-'));
  const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, `--window-size=${w},${h}`,
    '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--no-first-run', '--no-default-browser-check', 'about:blank'], { stdio: 'ignore' });
  let cdp = null;
  try {
    const port = await readPort(profile);
    const target = await (await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent(`${BASE}/?skyreach=1`)}`, { method: 'PUT' })).json();
    cdp = await connect(target.webSocketDebuggerUrl);
    await cdp.send('Runtime.enable');
    await cdp.send('Page.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile, screenWidth: w, screenHeight: h });
    if (mobile) await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    const ev = (e) => evaluate(cdp, e);
    const S = 'window.__ww.session';
    for (let i = 0; i < 240 && !(await ev("!!document.querySelector('#btn-start')")); i++) await sleep(500);
    await ev("document.querySelector('#btn-start').click()");
    for (let i = 0; i < 400; i++) {
      if (await ev(`!!(${S} && ${S}.areaId === 'skyreach' && ${S}.started)`)) break;
      if (mobile) {
        const at = await ev("(() => { const b = document.getElementById('btn-resume'); if (!b) return null; const r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()");
        if (at) for (const type of ['touchStart', 'touchEnd']) await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchStart' ? [{ x: at[0], y: at[1] }] : [] });
      } else await ev('window.__ww.player.setTouchEngaged(true)');
      await sleep(500);
    }
    await sleep(3000);
    console.log(tag, 'tier:', await ev(`JSON.stringify(${S}.tier ?? null)`), 'scene?', await ev(`typeof ${S}.scene`));
    console.log(tag, 'plants in the scene:', await ev(`(() => { const out = []; ${S}.scene.traverse((o) => { if (o.name) out.push(o.name); }); return out.join(' '); })()`));
    const stand = (x, z, tx, tz) => ev(`(() => { const s = ${S}; const p = window.__ww.player; const yaw = Math.atan2(-(${tx} - ${x}), -(${tz} - ${z})); s.cat.position.set(${x}, 0, ${z}); s.cat.rotation.y = yaw + 2 * Math.PI; p.setViewYaw(yaw); return 1; })()`);
    for (const [name, x, z, tx, tz] of VIEWS) {
      await stand(x, z, tx, tz);
      await sleep(2500);
      const r = await cdp.send('Page.captureScreenshot', { format: 'png' });
      writeFileSync(join(OUT, `${name}-${tag}.png`), Buffer.from(r.data, 'base64'));
      console.log(tag, name);
    }
  } finally {
    cdp?.close();
    chrome.kill('SIGKILL');
    await sleep(300);
    rmSync(profile, { recursive: true, force: true });
  }
}

const vite = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--port', PORT, '--strictPort'], { stdio: 'ignore' });
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(BASE)).ok) break; } catch { await sleep(500); } }
  for (const size of SIZES.filter((z) => !arg('--only', '') || z.tag.startsWith(arg('--only', '')))) await run(size);
} finally {
  vite.kill();
}
