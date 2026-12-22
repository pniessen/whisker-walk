#!/usr/bin/env node
// Venice play-test fixes (2026-12-22): pictures of the real walk at the story's first step, the parcel's paw trail and the pigeons' sitting spot.
//   node tools/verify/venice-playfix-game.mjs <out-dir> <width> <height>
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { findChrome, launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const out = process.argv[2] ?? 'tools/verify/venice-playfix-pics', W = Number(process.argv[3] ?? 960), H = Number(process.argv[4] ?? 600);
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(out, { recursive: true });
const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const chrome = await launchChrome({ chrome: findChrome(process.env.WW_CHROME), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, w: W, h: H });
let failed = false;
try {
  const tab = await openTab(chrome.port, `${server.resolvedUrls?.local[0]}?venice=1&cues=1`);
  const errors = /** @type {string[]} */ ([]);
  tab.on('Runtime.exceptionThrown', (/** @type {any} */ p) => errors.push(p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text));
  await tab.send('Runtime.enable');
  await tab.send('Page.enable');
  await tab.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: W < 600 });
  const shot = async (/** @type {string} */ name) => {
    const s = await tab.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(out, `${name}.png`), Buffer.from(s.data, 'base64'));
    console.log('shot', name, await evalIn(tab, 'JSON.stringify({ story: window.__ww.session.story?.state ?? null, pin: window.__ww.session.cuePin ?? null, job: window.__ww.session.job?.recipe?.id ?? null })'));
  };
  const end = Date.now() + 240e3;
  while (!(await evalIn(tab, 'window.__ww?.session ? true : (document.getElementById("btn-start")?.click(), false)').catch(() => false))) {
    if (Date.now() > end) throw new Error(`the walk never started\n${errors.join('\n')}`);
    await sleep(1000);
  }
  await sleep(6000);
  for (let i = 0; i < 10; i++) { // the "Ready?" card
    const at = await evalIn(tab, '(() => { const b = [...document.querySelectorAll("button")].find((e) => /Start exploring/.test(e.textContent) && e.getBoundingClientRect().width > 0); if (!b) return null; const r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()');
    if (at) for (const type of ['mousePressed', 'mouseReleased']) await tab.send('Input.dispatchMouseEvent', { type, x: at[0], y: at[1], button: 'left', clickCount: 1 });
    await sleep(1200);
  }
  const phase = process.env.PHASE ?? 'all';
  const esc = async () => { for (const type of ['keyDown', 'keyUp']) await tab.send('Input.dispatchKeyEvent', { type, key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 }); await sleep(800); };
  // 1. the story, new save, a few seconds after arriving
  await sleep(6000);
  await shot('1-story-arrival');
  await evalIn(tab, 'window.__ww.session.cueAsk?.()'); await sleep(1500);
  await shot('1b-story-asked');
  await esc();
  await shot('1c-story-card-closed');
  const press = async () => { for (const type of ['keyDown', 'keyUp']) await tab.send('Input.dispatchKeyEvent', { type, key: 'e', code: 'KeyE', windowsVirtualKeyCode: 69, ...(type === 'keyDown' ? { text: 'e' } : {}) }); await sleep(800); };
  const put = (/** @type {number} */ x, /** @type {number} */ z) => evalIn(tab, `window.__ww.session.cat.position.set(${x}, 0, ${z}), window.__ww.player.setViewYaw(0)`);
  const stepIndex = () => evalIn(tab, 'window.__ww.session.job?.run?.index ?? -1');
  const wait = async (/** @type {string} */ expr, ms = 60e3) => { const t0 = Date.now(); while (!(await evalIn(tab, expr).catch(() => false)) && Date.now() - t0 < ms) await sleep(500); };
  if (phase === 'all' || phase === 'parcel') {
    await put(-20, 18.5); await wait('window.__ww.session.job?.recipe?.id === "venice-parcel"');
    await sleep(3500); // the baker, then step 1 (pick up); a step she stands in waits for her first metre of walking
    await put(-20, 16.5); await sleep(1500); await put(-20, 18.3); await wait('window.__ww.session.job?.run?.index >= 1'); await sleep(800);
    await press(); await sleep(1200);
    await wait('window.__ww.session.job?.run?.index === 2', 15e3);
    for (let i = 0; i < 2; i++) { await evalIn(tab, 'window.__ww.session.cueAsk?.()'); await sleep(1500); }
    await esc(); await put(-20, 18.3); await sleep(1500);
    await shot("2-parcel-trail"); await put(-20, 14.5); await sleep(1200); await shot("2b-parcel-trail-nearer");
    await evalIn(tab, 'window.__ww.player.setViewYaw(0.0)');
  }
  if (phase === 'pigeons') {
    await put(8.5, -3.6); await wait('window.__ww.session.job?.recipe?.id === "venice-pigeons"');
    await sleep(3000); await put(8.5, -1.2); await sleep(1500); await put(8.5, -3.6); await sleep(3000);
    const at = (/** @type {number} */ i) => evalIn(tab, `JSON.stringify(window.__ww.session.job.recipe.steps[${i}].where)`).then(JSON.parse);
    const last = await at(1); await put(last.x, last.z); await sleep(1500); await evalIn(tab, 'window.__ww.session.job.credit({ job: "venice-pigeons", step: 1 })'); await wait('window.__ww.session.job?.run?.index === 2', 30e3);
    const well = await at(2);
    await put(well.x, well.z + 5); await sleep(1500); await esc();
    await shot('3-pigeons-sit-spot-far');
    await put(well.x, well.z + 2.6); await sleep(1500);
    await shot('3-pigeons-sit-spot');
  }
  console.log(errors.length ? `page errors:\n${errors.slice(0, 8).join('\n')}` : 'no page errors');
  tab.close();
} catch (err) {
  failed = true;
  console.error(err);
} finally {
  await chrome.stop();
  await server.close();
}
process.exit(failed ? 1 : 0);
