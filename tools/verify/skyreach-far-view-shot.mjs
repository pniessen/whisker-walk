// Skyreach far-view pass pictures (the REAL game on ?skyreach=1): path views, a close view and a view with the cat on the rim,
// 960x540 and 390x844, into tools/verify/skyreach-far-view-pics/<label>/ (gitignored).
//   node tools/verify/skyreach-far-view-shot.mjs --label before [--port 5431] [--only 960]
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { readPort, connect, evaluate } from '../../scripts/record-page.mjs';

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const PORT = arg('--port', '5431');
const BASE = `http://localhost:${PORT}`;
const LABEL = arg('--label', 'after');
const OUT = resolve(`tools/verify/skyreach-far-view-pics/${LABEL}`);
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
  const profile = mkdtempSync(join(tmpdir(), 'skyfar-'));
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
    console.log(tag, 'far view built:', await ev(`(() => { const s = ${S}; const sc = s.scene || (s.cat && s.cat.parent); const f = sc && sc.getObjectByName('skyreach:ranges'); return JSON.stringify({ scene: !!sc, ranges: !!f, banks: !!(sc && sc.getObjectByName('skyreach:banks')), keys: Object.keys(s).slice(0, 30) }); })()`));
    console.log(tag, 'grass shader key:', await ev(`(() => { const sc = ${S}.scene; const g = sc.getObjectByName('skyreach:grass'); return g ? g.material.customProgramCacheKey() + ' ' + g.material.type : 'no grass'; })()`));
    const stand = (x, z, tx, tz) => ev(`(() => { const s = ${S}; const p = window.__ww.player; const yaw = Math.atan2(-(${tx} - ${x}), -(${tz} - ${z})); s.cat.position.set(${x}, 0, ${z}); s.cat.rotation.y = yaw + 2 * Math.PI; p.setViewYaw(yaw); return 1; })()`);
    const picture = async (name, wait = 2500) => { await sleep(wait); await shoot(cdp, join(OUT, `${name}-${tag}.png`)); console.log(tag, name); };
    await stand(-9, 0, 10, 0); // the spawn, along the path to the pad
    await picture('1-spawn-east', 3000);
    await stand(0, 4, -30, 14); // island A looking out over the sea to the south-west horizon
    await picture('2-west-horizon');
    await stand(8, -4, 20, -30); // north, past the rim, out to the horizon
    await picture('3-north-horizon');
    await stand(33, 0, 60, 0); // ledge B, looking out east
    await picture('4-ledge-east');
    await stand(-2, -11.5, -2, -30); // close: at the north rim, the cat against the clouds
    await picture('5-rim-close');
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
  for (const size of SIZES.filter((z) => !arg('--only', '') || z.tag.startsWith(arg('--only', '')))) {
    for (let k = 0; k < 12; k++) { try { await run(size); break; } catch (e) { if (e.message !== 'weather') throw e; } } // the weather rolls per walk: only clear days here
  }
} finally {
  vite.kill();
}
