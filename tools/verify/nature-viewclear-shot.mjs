// The nature kit's view hole (src/world/natureplantclear.js) in the real game, from the walk camera: for each world, the kit trees nearest the cat's start, each seen
// behind its trunk, with the camera standing in its crown, and three steps of the cat walking past. Every spot is taken twice with the same camera: before/ with the
// hole held off (strength 0 after each tree-fade update: what main draws) and after/ with it on. Also times 90 frames each way in the first wooded view.
// Pictures go to tools/verify/nature-viewclear-pics/<before|after>/ (gitignored).
//   node tools/verify/nature-viewclear-shot.mjs [--port 5433] [--worlds skyreach,lakefen,fjord,canallock] [--only 1280|390] [--trees 2]
// Headless shell or $WW_CHROME only.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { readPort, connect, evaluate } from '../../scripts/record-page.mjs';

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const PORT = arg('--port', '5433');
const BASE = `http://localhost:${PORT}`;
const WORLDS = arg('--worlds', 'skyreach,lakefen,fjord,canallock').split(',');
const TREES = Number(arg('--trees', '2'));
const OUT = resolve('tools/verify/nature-viewclear-pics');
const CHROME = pickChrome();
if (CHROME === APP_CHROME || !existsSync(CHROME)) throw new Error(`no headless shell at ${CHROME}: set WW_CHROME`);
for (const s of ['before', 'after']) mkdirSync(join(OUT, s), { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SIZES = [{ w: 1280, h: 800, tag: '1280x800', mobile: false }, { w: 390, h: 844, tag: '390x844', mobile: true }];

// In the page: hook the tree fade (capture its camera; hold the hole off while window.__clearOff), and list the kit trees.
const HOOK = `(async () => {
  const s = window.__ww.session, C = await import('/src/world/natureplantclear.js');
  window.__clear = C;
  if (!s.treeFade.__hooked) {
    const up = s.treeFade.update.bind(s.treeFade);
    s.treeFade.update = (dt, cam, look) => { up(dt, cam, look); window.__cam = cam; if (window.__clearOff) C.clearUniforms.uClearLook.value.w = 0; };
    s.treeFade.__hooked = true;
  }
  const trees = [];
  s.scene.traverse((o) => {
    if (!o.isInstancedMesh || !/^natureplant:crown-/.test(o.name) || o.name.endsWith(':shadow')) return;
    const a = o.instanceMatrix.array;
    for (let i = 0; i < o.count; i++) trees.push({ kind: o.name.slice(18), x: a[i * 16 + 12], z: a[i * 16 + 14], s: Math.hypot(a[i * 16], a[i * 16 + 2]) });
  });
  return JSON.stringify({ area: s.areaId, cat: [s.cat.position.x, s.cat.position.z], trees });
})()`;

async function run(world, { w, h, tag, mobile }) {
  const profile = mkdtempSync(join(tmpdir(), 'viewclear-'));
  const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, `--window-size=${w},${h}`,
    '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--no-first-run', '--no-default-browser-check', 'about:blank'], { stdio: 'ignore' });
  let cdp = null;
  try {
    const port = await readPort(profile);
    const target = await (await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent(`${BASE}/?${world}=1`)}`, { method: 'PUT' })).json();
    cdp = await connect(target.webSocketDebuggerUrl);
    await cdp.send('Runtime.enable');
    await cdp.send('Page.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile, screenWidth: w, screenHeight: h });
    if (mobile) await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    const ev = (e) => evaluate(cdp, e);
    const S = 'window.__ww.session';
    for (let i = 0; i < 720 && !(await ev("!!document.querySelector('#btn-start')")); i++) await sleep(500);
    await ev("document.querySelector('#btn-start').click()");
    for (let i = 0; i < 400; i++) {
      if (await ev(`!!(${S} && ${S}.started && ${S}.treeFade)`)) break;
      if (mobile) {
        const at = await ev("(() => { const b = document.getElementById('btn-resume'); if (!b) return null; const r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()");
        if (at) for (const type of ['touchStart', 'touchEnd']) await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchStart' ? [{ x: at[0], y: at[1] }] : [] });
      } else await ev('window.__ww.player.setTouchEngaged(true)');
      await sleep(500);
    }
    await sleep(3000);
    const info = JSON.parse(await ev(HOOK));
    console.log(world, tag, 'area', info.area, 'kit trees', info.trees.length, 'tier', await ev(`JSON.stringify(${S}.tier?.name ?? null)`));
    const [cx, cz] = info.cat;
    const picks = info.trees.map((t) => ({ ...t, d: Math.hypot(t.x - cx, t.z - cz) })).filter((t) => t.d > 3).sort((a, b) => a.d - b.d).slice(0, TREES);
    // the cat at (x, z) facing (fx, fz): the camera settles behind her
    const stand = (x, z, fx, fz) => ev(`(() => { const s = ${S}; const p = window.__ww.player; const yaw = Math.atan2(-(${fx}), -(${fz})); s.cat.position.set(${x}, s.cat.position.y, ${z}); s.cat.rotation.y = yaw + 2 * Math.PI; p.setViewYaw(yaw); return 1; })()`);
    // wait n drawn frames (software GL is slow: waiting by the clock would shoot a camera still easing in)
    const settle = (n) => ev(`new Promise((ok) => { let k = 0; const f = () => { if (++k >= ${n}) ok(1); else requestAnimationFrame(f); }; requestAnimationFrame(f); })`);
    const camAt = async () => JSON.parse(await ev(`JSON.stringify(window.__cam ? [window.__cam.position.x, window.__cam.position.y, window.__cam.position.z, ${S}.cat.position.x, ${S}.cat.position.z] : null)`));
    const shoot = async (name) => {
      for (const set of ['before', 'after']) {
        await ev(`window.__clearOff = ${set === 'before'}`);
        await settle(3);
        const r = await cdp.send('Page.captureScreenshot', { format: 'png' });
        writeFileSync(join(OUT, set, `${world}-${name}-${tag}.png`), Buffer.from(r.data, 'base64'));
      }
      console.log(world, tag, name, 'cam/cat', (await camAt())?.map((v) => v.toFixed(2)).join(' '));
    };
    // ms a frame over an 8 s window (headless frames are slow and few: software GL)
    const frames = () => ev('new Promise((ok) => { let n = 0, t0 = 0, last = 0, stop = false; const f = (now) => { if (stop) return; if (!t0) t0 = now; else { n++; last = now; } requestAnimationFrame(f); }; requestAnimationFrame(f); setTimeout(() => { stop = true; ok(n ? (last - t0) / n : -1); }, 8000); })');
    let timed = false;
    for (let k = 0; k < picks.length; k++) {
      const t = picks[k];
      const ux = (cx - t.x) / t.d, uz = (cz - t.z) / t.d, vx = -uz, vz = ux; // u: from the tree toward the start; v: across
      await stand(t.x + ux * 1.3, t.z + uz * 1.3, ux, uz);
      await settle(8);
      await shoot(`tree${k + 1}-behind-${t.kind}`);
      if (!timed) { // three rounds each way, alternating (the machine is shared: one pair is noise), in this wooded view and then with the start's open view
        timed = true;
        const med = (/** @type {number[]} */ a) => [...a].sort((p, q) => p - q)[1].toFixed(0);
        for (const view of ['wooded', 'open']) {
          if (view === 'open') { await stand(cx, cz, -ux, -uz); await settle(6); }
          const off = [], on = [];
          for (let r = 0; r < 3; r++) { await ev('window.__clearOff = true'); off.push(await frames()); await ev('window.__clearOff = false'); on.push(await frames()); }
          console.log(world, tag, `frame time, ${view} view (median of 3): hole off ${med(off)} ms, on ${med(on)} ms  [off ${off.map((v) => v.toFixed(0))} | on ${on.map((v) => v.toFixed(0))}]`);
        }
        await stand(t.x + ux * 1.3, t.z + uz * 1.3, ux, uz); await settle(8);
      }
      const c = await camAt();
      const back = c ? Math.hypot(c[0] - c[3], c[2] - c[4]) : 5;
      await stand(t.x + ux * back, t.z + uz * back, ux, uz);
      await settle(8);
      await shoot(`tree${k + 1}-cam-in-crown`);
      for (const [i, side] of [-1.4, 0, 1.4].entries()) {
        await stand(t.x + ux * 1.3 + vx * side, t.z + uz * 1.3 + vz * side, ux, uz);
        await settle(5);
        await shoot(`tree${k + 1}-walk-past-${i + 1}`);
      }
    }
  } finally {
    cdp?.close();
    chrome.kill('SIGKILL');
    await sleep(300);
    rmSync(profile, { recursive: true, force: true });
  }
}

// A port another checkout's dev server already holds would show THAT checkout's game: refuse it.
if (await fetch(BASE).then(() => true, () => false)) throw new Error(`port ${PORT} is already in use: pass another --port`);
const vite = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--port', PORT, '--strictPort'], { stdio: 'ignore' });
let viteGone = false;
vite.on('exit', () => { viteGone = true; });
try {
  await sleep(1500);
  if (viteGone) throw new Error(`the dev server did not start on port ${PORT}`);
  for (let i = 0; i < 60; i++) { try { if ((await fetch(BASE)).ok) break; } catch { await sleep(500); } }
  for (const world of WORLDS) for (const size of SIZES.filter((z) => !arg('--only', '') || z.tag.startsWith(arg('--only', '')))) await run(world, size);
} finally {
  vite.kill();
}
