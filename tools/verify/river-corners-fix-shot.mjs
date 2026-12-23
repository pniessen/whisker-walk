// The River's nature corners from the walk camera: before/ = the corners hidden (what main draws), after/ = shown. Same cat spots, same names in both.
// Pictures go to tools/verify/river-corners-fix-pics/<before|after>/ (gitignored).
//   node tools/verify/river-corners-shot.mjs [--port 5434] [--only 1280|390]
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { readPort, connect, evaluate } from '../../scripts/record-page.mjs';

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const PORT = arg('--port', '5434'); const SET = arg('--set', 'after'); const ROOT = arg('--root', '.');
const BASE = `http://localhost:${PORT}`;
const OUT = resolve('tools/verify/river-corners-fix-pics');
const CHROME = pickChrome();
if (CHROME === APP_CHROME || !existsSync(CHROME)) throw new Error(`no headless shell at ${CHROME}: set WW_CHROME`);
for (const s of [SET]) mkdirSync(join(OUT, s), { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SIZES = [{ w: 1280, h: 800, tag: '1280x800', mobile: false }, { w: 390, h: 844, tag: '390x844', mobile: true }];
// [name, cat x, cat z, facing x, facing z]: the arrival spot, the log, the stump, the boulders, and a walk past them
const VIEWS = [
  ['log-corner', 41.6, 37.6, -1, -0.45], ['log-corner-clan', 41.6, 37.6, -1, -0.45, true], ['stump-corner', 41.2, 41.6, -1, 0.5], ['stones-corner', 21.4, 41.4, -1, -0.2],
];

async function run({ w, h, tag, mobile }) {
  const profile = mkdtempSync(join(tmpdir(), 'rivercorners-'));
  const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, `--window-size=${w},${h}`,
    '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--no-first-run', '--no-default-browser-check', 'about:blank'], { stdio: 'ignore' });
  let cdp = null;
  try {
    const port = await readPort(profile);
    const target = await (await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent(`${BASE}/`)}`, { method: 'PUT' })).json();
    cdp = await connect(target.webSocketDebuggerUrl);
    await cdp.send('Runtime.enable');
    await cdp.send('Page.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile, screenWidth: w, screenHeight: h });
    if (mobile) await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    const ev = (e) => evaluate(cdp, e);
    const S = 'window.__ww.session';
    for (let i = 0; i < 720 && !(await ev("!!document.querySelector('#btn-start')")); i++) await sleep(500);
    await ev("(() => { window.__ww.progression.state.area = 'river'; document.querySelector('#btn-start').click(); return 1; })()");
    for (let i = 0; i < 400; i++) {
      if (await ev(`!!(${S} && ${S}.started)`)) break;
      if (mobile) {
        const at = await ev("(() => { const b = document.getElementById('btn-resume'); if (!b) return null; const r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()");
        if (at) for (const type of ['touchStart', 'touchEnd']) await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchStart' ? [{ x: at[0], y: at[1] }] : [] });
      } else await ev('window.__ww.player.setTouchEngaged(true)');
      await sleep(500);
    }
    await sleep(3000);
    console.log(tag, 'area', await ev(`${S}.areaId`), 'corner meshes', await ev("(() => { let n = 0; window.__ww.session.scene.traverse((o) => { if (o.name === 'natureCorners' || o.name === 'natureCornerFerns') n++; }); return n; })()"));
    const stand = (x, z, fx, fz) => ev(`(() => { const s = ${S}; const p = window.__ww.player; const yaw = Math.atan2(-(${fx}), -(${fz})); s.cat.position.set(${x}, s.cat.position.y, ${z}); s.cat.rotation.y = yaw + 2 * Math.PI; p.setViewYaw(yaw); return 1; })()`);
    const settle = (n) => ev(`new Promise((ok) => { let k = 0; const f = () => { if (++k >= ${n}) ok(1); else requestAnimationFrame(f); }; requestAnimationFrame(f); })`);
    const show = (on) => ev(`(() => { window.__ww.session.scene.traverse((o) => { if (o.name === 'natureCorners' || o.name === 'natureCornerFerns') o.visible = ${on}; }); return 1; })()`);
    for (const [name, x, z, fx, fz, clan] of VIEWS) {
      await stand(x, z, fx, fz);
      await settle(10);
      if (clan) {
        // the clan seated round the cat's spot, as the ceremony seats them (campring.js seatClan)
        console.log(tag, 'clan', await ev(`import('/src/placestory/longdry/campring.js').then((m) => { const s = ${S}; const g = s.areaData.ground; const host = { place: 'river', add: (o) => s.scene.add(o), ground: g, areaData: s.areaData }; const r = m.seatClan(host, 'river', { x: 38.5, z: 38.2 }, 'zz:clan'); return r ? r.cats.length : -1; }).catch((e) => String(e))`));
      }
      for (const set of [SET]) {
        await show(set === 'after');
        await settle(3);
        const r = await cdp.send('Page.captureScreenshot', { format: 'png' });
        writeFileSync(join(OUT, set, `${name}-${tag}.png`), Buffer.from(r.data, 'base64'));
      }
      console.log(tag, name, 'done');
    }
  } finally {
    cdp?.close();
    chrome.kill('SIGKILL');
    await sleep(300);
    rmSync(profile, { recursive: true, force: true });
  }
}

if (await fetch(BASE).then(() => true, () => false)) throw new Error(`port ${PORT} is already in use: pass another --port`);
const vite = spawn(process.execPath, [resolve('node_modules/vite/bin/vite.js'), ROOT, '--port', PORT, '--strictPort'], { stdio: 'ignore' });
let viteGone = false;
vite.on('exit', () => { viteGone = true; });
try {
  await sleep(1500);
  if (viteGone) throw new Error(`the dev server did not start on port ${PORT}`);
  for (let i = 0; i < 60; i++) { try { if ((await fetch(BASE)).ok) break; } catch { await sleep(500); } }
  for (const size of SIZES.filter((z) => !arg('--only', '') || z.tag.startsWith(arg('--only', '')))) await run(size);
} finally {
  vite.kill();
}
