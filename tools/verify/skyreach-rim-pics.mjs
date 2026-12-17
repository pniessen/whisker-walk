// Skyreach: the rim puffs must not push a gliding cat (review finding 1, job skyreach-glide-rim-puffs). The REAL game on ?skyreach=1, one glide from pad A to pad B
// (keyboard E), in virtual time: every game frame, the cat's real position is compared with the arc (with no steering the arc is a closed form of the glide's clock:
// x = x0 + (landing - x0) * progressAt(t), the same for z). Writes every frame as a JPEG, the per-frame log, and the take-off and peak-gap stills into
// tools/verify/skyreach-rim-pics/ (gitignored).
//   node node_modules/vite/bin/vite.js --port 5421 --strictPort      (first; stop it by its own process id afterwards)
//   node tools/verify/skyreach-rim-pics.mjs --label after [--base http://localhost:5421]
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { readPort, connect, evaluate, ffmpegArgs } from '../../scripts/record-page.mjs';
import * as P from '../../src/world/skyreachplan.js';
import * as G from '../../src/world/skyglide.js';

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const BASE = arg('--base', 'http://localhost:5421');
const LABEL = arg('--label', 'after');
if (!/^[\w-]+$/.test(LABEL)) throw new Error('--label is a word, such as before or after');
const OUT = resolve('tools/verify/skyreach-rim-pics');
const FRAMES = join(OUT, `frames-${LABEL}`);
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME (the installed Google Chrome is not used here)');
mkdirSync(FRAMES, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const STEP_MS = 50; // the walk clamps a frame to 0.05 s, so each virtual step is one frame of the glide's clock at most
const W = 960;
const H = 540;

async function shot(cdp, file, format = 'jpeg') {
  const r = await cdp.send('Page.captureScreenshot', format === 'jpeg' ? { format, quality: 85 } : { format });
  writeFileSync(file, Buffer.from(r.data, 'base64'));
}

const profile = mkdtempSync(join(tmpdir(), 'skyreach-rim-'));
const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, `--window-size=${W},${H}`,
  '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--no-first-run', '--no-default-browser-check', 'about:blank'], { stdio: 'ignore' });
let cdp = null;
try {
  const port = await readPort(profile);
  const target = await (await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent(`${BASE}/?skyreach=1`)}`, { method: 'PUT' })).json();
  cdp = await connect(target.webSocketDebuggerUrl);
  await cdp.send('Runtime.enable');
  await cdp.send('Page.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false, screenWidth: W, screenHeight: H });
  const ev = (e) => evaluate(cdp, e);
  const SESSION = 'window.__ww.session';
  // into the walk: Start, then the Ready card's button (a headless page gets no pointer lock: the engage the card would ask for)
  for (let i = 0; i < 120 && !(await ev("!!document.querySelector('#btn-start')")); i++) await sleep(500);
  await ev("document.querySelector('#btn-start').click()");
  for (let i = 0; i < 200; i++) {
    const s = await ev(`(() => { const s = ${SESSION}; return s ? [s.areaId, !!s.started] : null; })()`);
    if (s && s[0] === 'skyreach' && s[1]) break;
    await ev('window.__ww.player.setTouchEngaged(true)');
    await sleep(500);
  }
  await sleep(1500);
  // on pad A, facing pad B (the camera behind her): the take-off view
  const pad = P.PAD_A;
  await ev(`(() => { const s = ${SESSION}; const p = window.__ww.player; s.cat.position.set(${pad.x}, 0, ${pad.z}); s.cat.rotation.y = 3 * Math.PI / 2; p.setViewYaw(-Math.PI / 2); return 1; })()`);
  const prompt = () => ev("(() => { const e = document.getElementById('hud-prompt'); return e && !e.classList.contains('hidden') ? e.textContent : ''; })()");
  let offered = false;
  for (let i = 0; i < 60 && !offered; i++) { offered = /glide/i.test(await prompt()); if (!offered) await sleep(100); }
  if (!offered) throw new Error('the Glide prompt never showed on pad A');
  await sleep(900);
  await cdp.send('Emulation.setVirtualTimePolicy', { policy: 'pause' });
  const life = (what) => ev(`(() => { const l = ${SESSION}.areaLife; const g = l && l.glide; return g ? g.${what} : null; })()`); // the glide live (skyreachlife.js hands it out as `glide`)
  const advance = async (ms) => { // let the page run ms of game time, then wait until its glide clock has moved (the frame has been drawn)
    const before = await life('t');
    await cdp.send('Emulation.setVirtualTimePolicy', { policy: 'advance', budget: ms });
    for (let i = 0; i < 400; i++) { const t = await life('t'); const ph = await life('phase'); if (t >= before + ms / 1000 - 0.03 || (ph === null && before > 0)) return; await sleep(20); }
  };
  // Glide: the E key, a real press
  for (const type of ['keyDown', 'keyUp']) await cdp.send('Input.dispatchKeyEvent', { type, key: 'e', code: 'KeyE', windowsVirtualKeyCode: 69, text: type === 'keyDown' ? 'e' : undefined });
  for (let i = 0; i < 12 && !(await life('phase')); i++) await advance(STEP_MS);
  const landing = await life('landing');
  if (!landing) throw new Error(`the glide did not start (prompt "${await prompt()}", phase ${await life('phase')}, engaged ${await ev('window.__ww.player.engaged')}, cat ${await ev(`${SESSION}.cat.position.x`)})`);
  const x0 = pad.x;
  const z0 = pad.z;
  const samples = [];
  for (let n = 0; n < 400; n++) {
    const phase = await life('phase');
    if (!phase) break;
    const t = await life('t');
    const [cx, cz] = await ev(`(() => { const c = ${SESSION}.cat.position; return [c.x, c.z]; })()`);
    const s = G.progressAt(t);
    const ex = x0 + (landing.x - x0) * s;
    const ez = z0 + (landing.z - z0) * s;
    const dev = Math.hypot(cx - ex, cz - ez);
    await shot(cdp, join(FRAMES, `f${String(samples.length + 1).padStart(4, '0')}.jpg`));
    samples.push({ t: +t.toFixed(3), phase, x: +cx.toFixed(3), z: +cz.toFixed(3), ex: +ex.toFixed(3), ez: +ez.toFixed(3), dev: +dev.toFixed(3) });
    await advance(STEP_MS);
  }
  await advance(STEP_MS * 2);
  const end = await ev(`(() => { const c = ${SESSION}.cat.position; return [c.x, c.y, c.z]; })()`);
  // the stills: the first frame of the lift, the frame of the largest gap, and the frame before it
  let peak = 0;
  for (let i = 1; i < samples.length; i++) if (samples[i].dev > samples[peak].dev) peak = i;
  const pick = { takeoff: samples.findIndex((s) => s.t >= 0.5), before: Math.max(0, peak - 1), peak };
  const stills = [];
  for (const [name, i] of Object.entries(pick)) {
    if (i < 0 || i >= samples.length) continue;
    const src = join(FRAMES, `f${String(i + 1).padStart(4, '0')}.jpg`);
    const dst = join(OUT, `takeoff-${name}-${LABEL}.jpg`);
    copyFileSync(src, dst);
    stills.push(`${name}=frame ${i + 1} (t=${samples[i].t}, gap ${samples[i].dev} m)`);
  }
  const log = { label: LABEL, pad: pad.id, landing, landedAt: end.map((v) => Math.round(v * 1000) / 1000), frames: samples.length, maxGap: samples[peak].dev, maxGapAtT: samples[peak].t, samples };
  writeFileSync(join(OUT, `log-${LABEL}.json`), JSON.stringify(log, null, 1));
  const film = spawnSync('/opt/homebrew/bin/ffmpeg', ffmpegArgs(FRAMES, 15, join(OUT, `glide-${LABEL}.mp4`)), { stdio: ['ignore', 'ignore', 'pipe'] });
  console.log(`${LABEL}: ${samples.length} frames; the largest gap from the arc ${samples[peak].dev} m at t=${samples[peak].t}; landed at ${end.map((v) => Math.round(v * 100) / 100).join(', ')} (plan ${landing.x}, 0, ${landing.z})`);
  console.log(`${LABEL}: stills ${stills.join(' | ')}`);
  console.log(`${LABEL}: film ${film.error ? 'not made (no ffmpeg here; the frames are in frames-' + LABEL + '/)' : film.status === 0 ? 'written' : 'failed'}`);
  await cdp.send('Emulation.setVirtualTimePolicy', { policy: 'advance', budget: 0 }).catch(() => {});
} finally {
  cdp?.close();
  chrome.kill('SIGKILL');
  await sleep(300);
  rmSync(profile, { recursive: true, force: true });
}
