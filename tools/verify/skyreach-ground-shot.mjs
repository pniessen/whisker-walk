// Skyreach ground-texture pass pictures (the REAL game on ?skyreach=1): path views, a close view and one with the cat, 960x540 and 390x844,
// into tools/verify/skyreach-ground-texture-r2-pics/<label>/ (gitignored). Run it from each checkout's own folder with --root (the 'before' one is main's):
//   node tools/verify/skyreach-ground-shot.mjs --label before --root <main checkout> [--port 5441] [--only desk]
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { readPort, connect, evaluate } from '../../scripts/record-page.mjs';

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const PORT = arg('--port', '5441');
const BASE = `http://localhost:${PORT}`;
const LABEL = arg('--label', 'after');
const ROOT = resolve(arg('--root', '.'));
const OUT = resolve(`tools/verify/skyreach-ground-texture-r2-pics/${LABEL}`);
const CHROME = pickChrome();
if (CHROME === APP_CHROME || !existsSync(CHROME)) throw new Error(`no headless shell at ${CHROME}: set WW_CHROME`);
mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SIZES = [{ w: 960, h: 540, tag: 'desk', mobile: false }, { w: 390, h: 844, tag: 'phone', mobile: true }];

async function shoot(cdp, file) {
  const r = await cdp.send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(file, Buffer.from(r.data, 'base64'));
}

async function run({ w, h, tag, mobile }) {
  const profile = mkdtempSync(join(tmpdir(), 'skyground-'));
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
    for (let i = 0; i < 200; i++) {
      if (await ev(`!!(${S} && ${S}.areaId === 'skyreach' && ${S}.started)`)) break;
      if (mobile) {
        const at = await ev("(() => { const b = document.getElementById('btn-resume'); if (!b) return null; const r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()");
        if (at) for (const type of ['touchStart', 'touchEnd']) await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchStart' ? [{ x: at[0], y: at[1] }] : [] });
      } else await ev('window.__ww.player.setTouchEngaged(true)');
      await sleep(500);
    }
    await sleep(2500);
    const cond = await ev(`${S}.weather && ${S}.weather.condition`);
    if (cond !== 'clear') { console.log(tag, 'weather was', cond, '- trying again'); throw new Error('weather'); }
    console.log(tag, 'grass material:', await ev(`(() => { const g = ${S}.scene.getObjectByName('skyreach:grass'); return g ? g.material.name || g.material.type : 'none'; })()`));
    const stand = (x, z, tx, tz) => ev(`(() => { const s = ${S}; const p = window.__ww.player; const yaw = Math.atan2(-(${tx} - ${x}), -(${tz} - ${z})); s.cat.position.set(${x}, 0, ${z}); s.cat.rotation.y = yaw + 2 * Math.PI; p.setViewYaw(yaw); return 1; })()`);
    const picture = async (name, wait = 2500) => { await sleep(wait); await shoot(cdp, join(OUT, `${name}-${tag}.png`)); console.log(tag, name); };
    await stand(-9, 0, 10, 0); // the spawn, along the path to the pad
    await picture('1-path-east', 3000);
    await stand(-4, 5, -4, -20); // island A, across the meadow to the north
    await picture('2-meadow-north');
    await stand(6, 4, -20, 10); // island A, back west over the grass
    await picture('3-meadow-west');
    await stand(33, 0, 60, 0); // ledge B, looking east
    await picture('4-ledge-east');
    await stand(-1.5, 0.3, 12, 0); // close: the cat on the path, the ground at her feet
    await picture('5-close-cat-path');
  } finally {
    cdp?.close();
    chrome.kill('SIGKILL');
    await sleep(300);
    rmSync(profile, { recursive: true, force: true });
  }
}

const vite = spawn(process.execPath, [join(ROOT, 'node_modules/vite/bin/vite.js'), '--port', PORT, '--strictPort'], { stdio: 'ignore', cwd: ROOT });
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(BASE)).ok) break; } catch { await sleep(500); } }
  for (const size of SIZES.filter((z) => !arg('--only', '') || z.tag.startsWith(arg('--only', '')))) {
    for (let k = 0; k < 12; k++) { try { await run(size); break; } catch (e) { if (e.message !== 'weather') throw e; } }
  }
} finally {
  vite.kill();
}
