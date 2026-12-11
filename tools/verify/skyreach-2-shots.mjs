// Skyreach slice 2 pictures (the REAL renderer, the real game on ?skyreach=1): a still of each pad with the Glide button showing, five stills along one glide
// (lift, top, mid-glide, late glide, land) and a film of one full glide (frames every 1/15 s of game time), at 960x540 and 390x844, into
// tools/verify/skyreach-2-pics/ (gitignored).
//   node node_modules/vite/bin/vite.js --port 5421 --strictPort      (first; stop it by its own process id afterwards)
//   node tools/verify/skyreach-2-shots.mjs [--base http://localhost:5421] [--only 960x540]
// Headless shell or $WW_CHROME only: never the installed Google Chrome. Drives the game over the DevTools protocol (scripts/record-page.mjs helpers); the dev
// server's window.__ww hands the cat and the camera, the glide life's phase and t say where the glide is. Keyboard: a real E key; phone: a tap on the yellow pill.
// The glide itself runs in VIRTUAL TIME, advanced 1/15 s at a time, so every frame is a true game frame whatever the speed of the software renderer.
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { readPort, connect, evaluate, ffmpegArgs } from '../../scripts/record-page.mjs';

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const BASE = arg('--base', 'http://localhost:5421');
const ONLY = arg('--only', null);
const OUT = resolve('tools/verify/skyreach-2-pics');
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME (the installed Google Chrome is not used here)');
mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SIZES = [{ w: 960, h: 540, tag: '960x540', mobile: false }, { w: 390, h: 844, tag: '390x844', mobile: true }].filter((s) => !ONLY || s.tag === ONLY);
const STILLS = [['1-lift', 1.2], ['2-top', 2.5], ['3-mid-glide', 4.2], ['4-late-glide', 5.6], ['5-land', 6.3]]; // seconds into the glide
const STEP_MS = 1000 / 15;

async function shot(cdp, file, format = 'png') {
  const r = await cdp.send('Page.captureScreenshot', format === 'jpeg' ? { format, quality: 82 } : { format });
  writeFileSync(file, Buffer.from(r.data, 'base64'));
}

async function run({ w, h, tag, mobile }) {
  const profile = mkdtempSync(join(tmpdir(), 'skyreach2-'));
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
    const SESSION = 'window.__ww.session';
    // into the walk: Start (the home screen), then the Ready card's one button
    for (let i = 0; i < 120 && !(await ev("!!document.querySelector('#btn-start')")); i++) await sleep(500);
    await ev("document.querySelector('#btn-start').click()");
    for (let i = 0; i < 200; i++) {
      const s = await ev(`(() => { const s = ${SESSION}; return s ? [s.areaId, !!s.started] : null; })()`);
      if (s && s[0] === 'skyreach' && s[1]) break;
      if (mobile) { // a real tap on the card's button (the first touch also puts the game in touch mode)
        const at = await ev("(() => { const b = document.getElementById('btn-resume'); if (!b) return null; const r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()");
        if (at) for (const type of ['touchStart', 'touchEnd']) await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchStart' ? [{ x: at[0], y: at[1] }] : [] });
      } else await ev('window.__ww.player.setTouchEngaged(true)'); // (a headless page gets no pointer lock: the engage the card would ask for)
      await sleep(500);
    }
    await sleep(1500);
    // put her on a pad facing the other island (the camera behind her): the take-off view
    const stand = (x, facing) => ev(`(() => { const s = ${SESSION}; const p = window.__ww.player; s.cat.position.set(${x}, 0, 0); s.cat.rotation.y = ${facing > 0 ? '3 * Math.PI / 2' : 'Math.PI / 2'}; p.setViewYaw(${facing > 0 ? '-Math.PI / 2' : 'Math.PI / 2'}); return 1; })()`);
    const prompt = () => ev("(() => { const e = document.getElementById('hud-prompt'); return e && !e.classList.contains('hidden') ? e.textContent : ''; })()");
    const waitPrompt = async () => { for (let i = 0; i < 60; i++) { if (/glide/i.test(await prompt())) return true; await sleep(100); } return false; };
    const box = () => ev("(() => { const b = document.querySelector('#hud-prompt .hud-prompt-btn') || document.getElementById('hud-prompt'); const r = b.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), right: Math.round(r.right), bottom: Math.round(r.bottom), tappable: !!document.querySelector('#hud-prompt .hud-prompt-btn') }; })()");
    const press = async () => {
      if (mobile) await ev("document.querySelector('#hud-prompt .hud-prompt-btn').click()");
      else for (const type of ['keyDown', 'keyUp']) await cdp.send('Input.dispatchKeyEvent', { type, key: 'e', code: 'KeyE', windowsVirtualKeyCode: 69, text: type === 'keyDown' ? 'e' : undefined });
    };
    const life = (what) => ev(`(() => { const l = ${SESSION}.areaLife; return l ? l.${what} : null; })()`);
    const info = async () => ({ phase: await life('phase'), t: await life('t'), lift: await life('lift') });

    // 1. a still of each pad with the Glide button showing
    await stand(12.0, 1);
    console.log(tag, 'pad A prompt:', (await waitPrompt()) ? 'Glide shown' : 'NOT shown');
    await sleep(900);
    await shot(cdp, join(OUT, `pad-a-${tag}.png`));
    console.log(tag, 'the Glide button box:', JSON.stringify(await box()));
    await stand(31.0, -1);
    console.log(tag, 'pad B prompt:', (await waitPrompt()) ? 'Glide shown' : 'NOT shown');
    await sleep(900);
    await shot(cdp, join(OUT, `pad-b-${tag}.png`));

    // 2. one glide, A to B, in virtual time: five stills and every frame for the film
    await stand(12.0, 1);
    await waitPrompt();
    await sleep(700);
    await cdp.send('Emulation.setVirtualTimePolicy', { policy: 'pause' });
    const advance = async (ms) => { // let the page run ms of game time, then wait until its glide clock has moved (the frames have been drawn)
      const before = await life('t');
      await cdp.send('Emulation.setVirtualTimePolicy', { policy: 'advance', budget: ms });
      for (let i = 0; i < 400; i++) { const g = await info(); if (g.t >= before + ms / 1000 - 0.03 || (g.phase === null && before > 0)) return g; await sleep(20); }
      return info();
    };
    await press();
    for (let i = 0; i < 12 && !(await life('phase')); i++) await advance(STEP_MS);
    const frames = join(OUT, `glide-film-${tag}-frames`);
    rmSync(frames, { recursive: true, force: true });
    mkdirSync(frames, { recursive: true });
    let n = 0;
    let k = 0;
    const log = [];
    let g = await info();
    for (let i = 0; i < 160 && g.phase; i++) {
      n++;
      await shot(cdp, join(frames, `f${String(n).padStart(5, '0')}.jpg`), 'jpeg');
      if (k < STILLS.length && g.t >= STILLS[k][1]) {
        await shot(cdp, join(OUT, `glide-${STILLS[k][0]}-${tag}.png`));
        log.push(`${STILLS[k][0]}@t=${g.t.toFixed(2)} lift=${g.lift.toFixed(2)}`);
        k++;
      }
      g = await advance(STEP_MS);
    }
    await advance(STEP_MS * 3);
    const end = await ev(`(() => { const c = ${SESSION}.cat.position; return [c.x, c.y, c.z, ${SESSION}.hopLift]; })()`);
    await shot(cdp, join(OUT, `glide-6-landed-${tag}.png`));
    console.log(tag, 'stills:', log.join(' | '));
    console.log(tag, 'landed at', end.map((v) => Math.round(v * 100) / 100).join(', '), '(the plan: 34.6, 0, 0, and no lift)');
    const out = join(OUT, `glide-film-${tag}.mp4`);
    const ff = spawnSync('/opt/homebrew/bin/ffmpeg', ffmpegArgs(frames, 15, out), { stdio: ['ignore', 'ignore', 'pipe'] });
    console.log(tag, ff.status === 0 ? `film ${out}: ${n} frames, ${(n / 15).toFixed(1)} s` : `ffmpeg failed: ${ff.stderr?.toString().slice(-300)}`);
    await cdp.send('Emulation.setVirtualTimePolicy', { policy: 'advance', budget: 0 }).catch(() => {});
  } finally {
    cdp?.close();
    chrome.kill('SIGKILL');
    await sleep(300);
    rmSync(profile, { recursive: true, force: true });
  }
}

for (const size of SIZES) await run(size);
