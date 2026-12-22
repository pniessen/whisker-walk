// Skyreach wild-animals pass pictures (the REAL renderer, ?skyreach=1): three path views, a close view and one with the cat near an animal,
// into tools/verify/skyreach-wild-animals-pics/<sub>/ (gitignored).
//   node tools/verify/skyreach-wild-animals-shots.mjs --sub before|after --size desktop|phone [--port 5431]
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { readPort, connect, evaluate } from '../../scripts/record-page.mjs';

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const PORT = arg('--port', '5431');
const SUB = arg('--sub', 'after');
const BASE = `http://localhost:${PORT}`;
const OUT = resolve(`tools/verify/skyreach-wild-animals-pics/${SUB}`);
const CHROME = pickChrome();
if (CHROME === APP_CHROME || !existsSync(CHROME)) throw new Error(`no headless shell at ${CHROME}: set WW_CHROME`);
mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ALL = { desktop: { w: 960, h: 540, tag: 'desktop', mobile: false }, phone: { w: 390, h: 844, tag: 'phone', mobile: true } };
const SIZES = [ALL[arg('--size', 'desktop')]];

async function run({ w, h, tag, mobile }) {
  const profile = mkdtempSync(join(tmpdir(), 'skyfauna-'));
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
    for (let i = 0; i < 300; i++) {
      if (await ev(`!!(${S} && ${S}.areaId === 'skyreach' && ${S}.started)`)) break;
      if (mobile) {
        const at = await ev("(() => { const b = document.getElementById('btn-resume'); if (!b) return null; const r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()");
        if (at) for (const type of ['touchStart', 'touchEnd']) await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchStart' ? [{ x: at[0], y: at[1] }] : [] });
      } else await ev('window.__ww.player.setTouchEngaged(true)');
      await sleep(500);
    }
    await sleep(3000);
    const stand = (x, z, tx, tz) => ev(`(() => { const s = ${S}; const p = window.__ww.player; const yaw = Math.atan2(-(${tx} - ${x}), -(${tz} - ${z})); s.cat.position.set(${x}, 0, ${z}); s.cat.rotation.y = yaw + 2 * Math.PI; p.setViewYaw(yaw); return 1; })()`);
    const ONLY = arg('--only', ''); const settle = () => sleep(2500);
    const picture = async (name, wait = 4500) => {
      if (ONLY && !name.startsWith(ONLY)) return;
      await sleep(wait);
      const r = await cdp.send('Page.captureScreenshot', { format: 'png' });
      writeFileSync(join(OUT, `${name}-${tag}.png`), Buffer.from(r.data, 'base64'));
      console.log(tag, name);
    };
    await stand(-10, -1, 0, 3); await settle();
    await picture('1-path-west');
    await stand(-2, 1, 6, 6); await settle();
    await picture('2-path-middle');
    await stand(1, -2, -3, -6); await settle();
    await picture('3-path-north');
    await stand(-1.2, 5.2, -9, 1.2); await settle();
    await picture('4-close-marmot');
    await stand(0.4, 2.2, 5, 4); await settle();
    await picture('5-cat-near-hare');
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
  for (const size of SIZES) await run(size);
} finally {
  vite.kill();
}
