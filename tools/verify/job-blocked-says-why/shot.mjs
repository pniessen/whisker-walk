// Before/after pictures: the Lighthouse, the kitten job holding the gate, the cat standing at the glasses trouble. "before" is served with
// src/jobs/notice.js as it is at the git ref given (default origin/main). Run from the repo root: node tools/verify/job-blocked-says-why/shot.mjs
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createServer } from 'vite';
import { connect, evaluate, readPort } from '../../../scripts/record-page.mjs';
import { pickChrome } from '../../../scripts/chromepath.mjs';
import { trackBrowser } from '../../../scripts/browserclose.mjs';

const OUT = resolve('tools/verify/job-blocked-says-why');
const REF = process.argv[2] ?? 'origin/main';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const old = execFileSync('git', ['show', `${REF}:src/jobs/notice.js`], { encoding: 'utf8' });
const asBefore = { name: 'as-before', enforce: 'pre', load: (id) => (id.split('?')[0].endsWith('/src/jobs/notice.js') ? old : null) };

async function until(cdp, expr, what, ms = 180e3) {
  const end = Date.now() + ms;
  for (;;) {
    const v = await evaluate(cdp, expr).catch(() => null);
    if (v) return v;
    if (Date.now() > end) throw new Error(`timed out: ${what}`);
    await sleep(300);
  }
}

async function shoot(base, name, w, h, mobile) {
  const profile = mkdtempSync(join(tmpdir(), 'blocked-'));
  const chrome = spawn(pickChrome(), ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, `--window-size=${w},${h}`,
    '--ignore-gpu-blocklist', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio', '--no-first-run', '--no-default-browser-check', 'about:blank'], { stdio: 'ignore' });
  const browser = trackBrowser(chrome, { profile });
  let cdp = null;
  try {
    const port = await readPort(profile);
    const res = await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' });
    cdp = await connect((await res.json()).webSocketDebuggerUrl);
    await cdp.send('Runtime.enable');
    await cdp.send('Page.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile });
    if (mobile) await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    await cdp.send('Page.navigate', { url: `${base}/?jobs=1` });
    const button = (re) => `[...document.querySelectorAll('button')].find((b) => ${re}.test(b.textContent))`;
    await until(cdp, `!!(window.__ww?.progression && ${button('/Explore/')})`, 'the home screen');
    await evaluate(cdp, `(() => { const p = window.__ww.progression; p.state.unlocked.areas.push('lighthouse'); p.state.tutorial = { ...(p.state.tutorial ?? {}), first: 'done' }; p.setArea('lighthouse'); })()`);
    await sleep(800);
    await evaluate(cdp, `${button('/Explore/')}.click()`);
    await until(cdp, `!!(window.__ww.session?.cat || document.querySelector('#overlay:not(.hidden) .pause-card'))`, 'the walk');
    await sleep(1500);
    await evaluate(cdp, `(() => { (document.getElementById('btn-resume') ?? ${button('/explore/i')})?.click(); setTimeout(() => window.__ww.player.setTouchEngaged(true), 800); })()`);
    await until(cdp, `!!(window.__ww.session?.job?.claim && !document.querySelector('#overlay:not(.hidden) .pause-card'))`, 'a walk with a job set');
    await sleep(6000); // (the arrival toasts go)
    // the welcome and story cards are over before she walks up (they hold toasts)
    await until(cdp, '(() => { for (let i = 0; i < 300; i++) window.__ww.session.storyCard?.update(0.1); return !document.body.innerText.includes("A lighthouse by the sea"); })()', 'the welcome card to close', 450e3);
    await sleep(8000);
    // a story or hello card's OK is pressed, the kitten job takes the gate, and she walks up to the glasses trouble and stops
    await evaluate(cdp, `(async () => {
      const ok = () => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'OK' && b.getClientRects().length)?.click();
      ok();
      const m = await import('/src/jobs/places/registry.js');
      const r = m.RECIPES_BY_PLACE.lighthouse.find((x) => x.id === 'lighthouse-glasses');
      const s = r.steps[0], anchor = s.handoff?.at ?? s.where, from = r.noticeAt ?? anchor;
      const S = window.__ww.session, cat = S.cat;
      S.job.claim('lighthouse-kitten');
      setInterval(() => S.job.claim('lighthouse-kitten'), 1000);
      const dx = cat.position.x - from.x, dz = cat.position.z - from.z, L = Math.hypot(dx, dz) || 1, d = Math.min(1.2, (r.noticeR ?? 6) * 0.8);
      const x = from.x + dx / L * d, z = from.z + dz / L * d;
      cat.position.set(x, S.ground.y(x, z), z);
      cat.rotation.y = Math.atan2(anchor.x - x, anchor.z - z) + Math.PI;
      window.__ww.player.setViewYaw(Math.atan2(x - anchor.x, z - anchor.z));
    })()`);
    // software rendering runs the game's clock far slower than a device, so her two seconds of standing are given to the real job set here, the same for both
    console.log(await evaluate(cdp, `(() => { const S = window.__ww.session, seen = [], st = window.setTimeout; window.setTimeout = () => 0; const css = document.createElement("style"); css.textContent = ".toast{animation:none!important;transition:none!important;opacity:1!important}"; document.head.append(css); const ob = new MutationObserver(() => {}); ob.observe(document.querySelector('#hud-toasts'), { childList: true, subtree: true }); let err = null; try { for (let i = 0; i < 20; i++) S.job.update(0.1, S.walkTime, S.cat.position, null, S); } catch (e) { err = String(e.stack ?? e); } window.setTimeout = st; for (const r of ob.takeRecords()) for (const n of r.addedNodes) seen.push(n.textContent); return JSON.stringify({ seen, err, busy: S.job.busyOwn, troubles: S.job.troubles }); })()`));
    await sleep(600);
    const toasts = await evaluate(cdp, `[...document.querySelectorAll('.toast')].map((t) => t.textContent)`);
    const shot = await cdp.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(OUT, `${name}-${w}x${h}.png`), Buffer.from(shot.data, 'base64'));
    console.log(`${name} ${w}x${h}: toasts ${JSON.stringify(toasts)}`);
  } finally {
    cdp?.close();
    await browser.close();
  }
}

for (const [name, plugins, port] of [['before', [asBefore], 5261], ['after', [], 5262]]) {
  const server = await createServer({ plugins, server: { port, strictPort: true, hmr: false }, cacheDir: join(tmpdir(), `vite-blocked-${name}`), logLevel: 'error' });
  await server.listen();
  try {
    await shoot(`http://localhost:${port}`, name, 390, 844, true);
    if (!process.argv[3]) await shoot(`http://localhost:${port}`, name, 1280, 800, false);
  } finally {
    await server.close();
  }
}
process.exit(0);
