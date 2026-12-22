// Pines far-view pass pictures (the REAL game, a Pines walk): path views, a close view and a view with the cat, desktop and phone,
// into tools/verify/pines-far-view-pics/<label>/ (gitignored). One page load per size, several camera positions.
//   node tools/verify/pines-far-view-shot.mjs --label before [--port 5441] [--only desk]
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
const OUT = resolve(`tools/verify/pines-far-view-pics/${LABEL}`);
const CHROME = pickChrome();
if (CHROME === APP_CHROME || !existsSync(CHROME)) throw new Error(`no headless shell at ${CHROME}: set WW_CHROME`);
mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SIZES = [{ w: 960, h: 540, tag: 'desk', mobile: false }, { w: 390, h: 844, tag: 'phone', mobile: true }];
// [name, from x, from z, look-at x, look-at z]
const VIEWS = [
  ['1-spawn-north', -26, 44, -26, 20],
  ['2-bridge-foot-east', -4, 2, 20, 4],
  ['3-bend-southeast', -10, 18, 30, 40],
  ['4-lake-shore-east', 4, 2.4, 60, 10],
  ['5-pine-path-north', -6, -4, -8, -50],
  ['6-close-shore', -1, 2.2, 14, 6],
];

async function shoot(cdp, file) {
  const r = await cdp.send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(file, Buffer.from(r.data, 'base64'));
}

async function run({ w, h, tag, mobile }) {
  const profile = mkdtempSync(join(tmpdir(), 'pinesfar-'));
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
    for (let i = 0; i < 240 && !(await ev("!!(window.__ww && window.__ww.progression && [...document.querySelectorAll('button')].find((b) => /Explore/.test(b.textContent)))")); i++) await sleep(500);
    await ev(`(() => { const p = window.__ww.progression; if (!p.state.unlocked.areas.includes('pines')) p.state.unlocked.areas.push('pines'); p.state.tutorial = { ...(p.state.tutorial ?? {}), first: 'done' }; p.setArea('pines'); })()`);
    await sleep(800);
    await ev("[...document.querySelectorAll('button')].find((b) => /Explore/.test(b.textContent)).click()");
    for (let i = 0; i < 240; i++) {
      if (await ev(`!!(${S} && ${S}.cat && ${S}.areaId === 'pines')`)) break;
      await sleep(500);
    }
    await sleep(1500);
    if (await ev("!!document.querySelector('#overlay:not(.hidden) .pause-card')")) {
      await ev("(document.getElementById('btn-resume') ?? [...document.querySelectorAll('button')].find((b) => /explore/i.test(b.textContent)))?.click()");
      await sleep(1200);
      await ev('window.__ww.player.setTouchEngaged(true)');
    }
    await sleep(4000);
    for (let i = 0; i < 6; i++) { await ev("(() => { const b = [...document.querySelectorAll('button')].find((x) => /^\\s*(OK|Got it)\\b/i.test(x.textContent) && x.offsetParent); if (b) b.click(); })()"); await sleep(300); }
    console.log(tag, 'weather', await ev(`${S}.weather && ${S}.weather.condition`), 'far meshes', await ev(`${S}.scene.children.filter((c) => /far/.test(c.name)).map((c) => c.name).join(',')`));
    if ((await ev(`${S}.weather && ${S}.weather.condition`)) !== 'clear') throw new Error('weather'); // the weather rolls per walk: only clear days here
    if (arg('--pink', '')) await ev(`${S}.scene.children.filter((c) => /far-ridges/.test(c.name)).forEach((c) => { c.material.vertexColors = ${arg('--pink', '') === 'vc'}; c.material.color.set(0xff00ff); c.material.needsUpdate = true; })`); // debugging: where do the ridges sit
    if (arg('--probe', '')) console.log(await ev(`JSON.stringify(${S}.scene.children.filter((c) => /far-ridges/.test(c.name)).map((c) => ({ vc: c.material.vertexColors, col: Array.from(c.geometry.attributes.color.array.slice(0, 9)), vis: c.visible, ro: c.renderOrder, bg: ${S}.scene.fog && ${S}.scene.fog.color.getHexString(), side: c.material.side, tm: c.material.toneMapped, tr: c.material.transparent })))`));
    const stand = (x, z, tx, tz) => ev(`(() => { const s = ${S}; const p = window.__ww.player; const yaw = Math.atan2(-(${tx} - ${x}), -(${tz} - ${z})); s.perched = null; p.perchY = 0; s.cat.position.set(${x}, s.ground.y(${x}, ${z}), ${z}); s.cat.rotation.y = yaw + 2 * Math.PI; p.setViewYaw(yaw); return 1; })()`);
    const skip = () => ev("(() => { if (!/tap to skip/i.test(document.body.innerText)) return false; const e = [...document.querySelectorAll('*')].filter((x) => /tap to skip/i.test(x.textContent) && x.children.length <= 1).pop(); for (const t of [e, e && e.parentElement, document.elementFromPoint(window.innerWidth / 2, window.innerHeight - 28)]) t && t.click(); return true; })()");
    const picture = async (name, wait = 3000) => { await sleep(wait); for (let i = 0; i < 4 && (await skip()); i++) await sleep(2500); await sleep(1500); await shoot(cdp, join(OUT, `${name}-${tag}.png`)); if (arg('--top', '')) { const r = await cdp.send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: w, height: Math.round(h * 0.28), scale: 2 } }); writeFileSync(join(OUT, `${name}-${tag}-top.png`), Buffer.from(r.data, 'base64')); } console.log(tag, name); };
    for (const [name, x, z, tx, tz] of VIEWS) {
      if (!arg('--views', '') || arg('--views', '').split(',').some((v) => name.startsWith(v))) {
        await stand(x, z, tx, tz);
        await sleep(3000);
        for (let i = 0; i < 4 && (await skip()); i++) await sleep(2500);
        await stand(x, z, tx, tz);
        await picture(name, 2500);
        if (arg('--ab', '')) { await ev(`${S}.scene.children.filter((c) => /far-/.test(c.name)).forEach((c) => { c.visible = false; })`); mkdirSync(join(OUT, '..', 'hidden'), { recursive: true }); await shoot(cdp, join(OUT, '..', 'hidden', `${name}-${tag}.png`)); if (arg('--top', '')) { const r = await cdp.send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: w, height: Math.round(h * 0.28), scale: 2 } }); writeFileSync(join(OUT, '..', 'hidden', `${name}-${tag}-top.png`), Buffer.from(r.data, 'base64')); } await ev(`${S}.scene.children.filter((c) => /far-/.test(c.name)).forEach((c) => { c.visible = true; })`); } // the same moment with the ridges and clouds hidden: a fair brightness comparison
      }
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
  for (const size of SIZES.filter((z) => !arg('--only', '') || z.tag.startsWith(arg('--only', '')))) {
    for (let k = 0; k < 12; k++) { try { await run(size); break; } catch (e) { if (e.message !== 'weather') throw e; } }
  }
} finally {
  vite.kill();
}
