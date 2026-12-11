// Skyreach slice 4 pictures (the REAL renderer, the real game on ?skyreach=1): the story's beam over what is next, the help line, the rainbow and the finale,
// at 960x540 and 390x844, into tools/verify/skyreach-4-pics/ (gitignored), and one contact sheet per size.
//   node tools/verify/skyreach-4-shots.mjs [--port 5421]        (starts its own dev server and stops it)
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { readPort, connect, evaluate } from '../../scripts/record-page.mjs';

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const PORT = arg('--port', '5421');
const BASE = `http://localhost:${PORT}`;
const OUT = resolve('tools/verify/skyreach-4-pics');
const CHROME = pickChrome();
if (CHROME === APP_CHROME || !existsSync(CHROME)) throw new Error(`no headless shell at ${CHROME}: set WW_CHROME`);
mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SIZES = [{ w: 960, h: 540, tag: '960x540', mobile: false }, { w: 390, h: 844, tag: '390x844', mobile: true }];

async function shoot(cdp, file) {
  const r = await cdp.send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(file, Buffer.from(r.data, 'base64'));
}

async function run({ w, h, tag, mobile }) {
  const profile = mkdtempSync(join(tmpdir(), 'skyreach4-'));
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
    for (let i = 0; i < 120 && !(await ev("!!document.querySelector('#btn-start')")); i++) await sleep(500);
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
    // stand her at (x, z) looking toward (tx, tz); the camera sits behind her
    const stand = (x, z, tx, tz) => ev(`(() => { const s = ${S}; const p = window.__ww.player; const yaw = Math.atan2(-(${tx} - ${x}), -(${tz} - ${z})); s.cat.position.set(${x}, 0, ${z}); s.cat.rotation.y = yaw + 2 * Math.PI; p.setViewYaw(yaw); return 1; })()`);
    const prompt = () => ev("(() => { const e = document.getElementById('hud-prompt'); return e && !e.classList.contains('hidden') ? e.textContent : ''; })()");
    const waitFor = async (expr) => { for (let i = 0; i < 600; i++) { if (await ev(expr)) return; await sleep(200); } console.log(tag, 'gave up waiting for', expr); };
    const press = async () => {
      await waitFor("(() => { const e = document.getElementById('hud-prompt'); return !!e && !e.classList.contains('hidden'); })()");
      if (mobile) await ev("(() => { const b = document.querySelector('#hud-prompt .hud-prompt-btn'); if (b) b.click(); return !!b; })()");
      else for (const type of ['keyDown', 'keyUp']) await cdp.send('Input.dispatchKeyEvent', { type, key: 'e', code: 'KeyE', windowsVirtualKeyCode: 69, text: type === 'keyDown' ? 'e' : undefined });
    };
    const names = [];
    const picture = async (name, wait = 2500) => {
      await sleep(wait);
      console.log(tag, name, 'prompt:', JSON.stringify(await prompt()));
      await shoot(cdp, join(OUT, `${name}-${tag}.png`));
      names.push(name);
    };

    const gather = async (x, z, fx, fz) => { await stand(x, z, fx, fz); await sleep(1200); await press(); await waitFor(`${S}.areaLife.story.flights.length === 0`); };
    await stand(-9, 0, -4, -3.2);
    await picture('1-the-beam-over-wisp', 3500); // the want: her first line, and the path
    await stand(-5.6, -3.2, -4, -3.2);
    await press();
    await picture('2-wisp-says-what-she-wants', 1200);
    await stand(-7, -4, -9.5, -6);
    await picture('3-the-beam-over-a-flower', 1500);
    await waitFor("document.body.innerText.includes('A sky-flower is waiting')"); // the help comes after a quiet spell (the headless sim runs slowly, so wait for the line itself)
    await picture('4-the-help-after-a-quiet-spell', 300);
    await gather(-8, -5, -9.5, -6);
    await gather(-3, 6, -3, 7.5);
    await gather(3.5, -6.5, 3.5, -8);
    await stand(8.5, 0.4, 30, 0);
    await picture('5-all-three-the-beam-over-the-pad', 2000);
    await stand(37.4, -1.8, 39.5, -1.8);
    await picture('6-across-the-beam-over-the-bell', 2000);
    await press();
    await sleep(1500);
    await stand(34.6, 0.5, 12, 0);
    await waitFor(`${S}.areaLife.story.rainT > 5`);
    await picture('7-the-rainbow', 1500);
    await stand(34.6, 0, 12, 0);
    await picture('8-home-is-next-the-beam-over-the-pad', 5000);
    await stand(-1.5, -2.5, -4, -3.2);
    await waitFor(`${S}.areaLife.goal && ${S}.areaLife.goal.kind === 'finish'`);
    await picture('9-the-beam-over-wisp-again', 1500);
    await stand(-5.6, -3.2, -4, -3.2);
    await press();
    await picture('10-the-finale', 900);

    // the contact sheet: every picture in a grid, drawn by the same headless page
    const cells = names.map((n) => `<figure><img src="data:image/png;base64,${readFileSync(join(OUT, `${n}-${tag}.png`)).toString('base64')}"><figcaption>${n}</figcaption></figure>`).join('');
    const cols = mobile ? 5 : 2;
    const cw = mobile ? 300 : 640;
    const sheet = join(OUT, `sheet-${tag}.html`);
    writeFileSync(sheet, `<!doctype html><style>body{margin:0;background:#222;color:#fff;font:14px sans-serif;display:grid;grid-template-columns:repeat(${cols},${cw}px);gap:8px;padding:8px}figure{margin:0}img{width:100%}</style>${cells}`);
    const sw = cols * cw + (cols + 1) * 8;
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: sw, height: 800, deviceScaleFactor: 1, mobile: false });
    await cdp.send('Page.navigate', { url: `file://${sheet}` });
    await sleep(1500);
    const tall = await ev('document.documentElement.scrollHeight');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: sw, height: tall, deviceScaleFactor: 1, mobile: false });
    await sleep(500);
    await shoot(cdp, join(OUT, `sheet-${tag}.png`));
    rmSync(sheet);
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
  for (const size of SIZES.filter((z) => !arg('--only', '') || z.tag === arg('--only', ''))) await run(size); // --only 390x844 runs one size
} finally {
  vite.kill();
}
