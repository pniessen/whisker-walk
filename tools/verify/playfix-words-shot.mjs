#!/usr/bin/env node
// Before/after pictures of the real game for the play-test words fix (2026-12-22): Castle Hill's step words after a step opens close by, and Granite's start line + errands list.
//   node tools/verify/playfix-words-shot.mjs <out-dir> <label> [--root <checkout>] [--size 960x600]
// Dev server of the given checkout (window.__ww is there), headless Chrome (never a desktop shot). Pictures stay out of git.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createServer } from 'vite';
import { pickChrome } from '../../scripts/chromepath.mjs';
import { findChrome, launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';
import { MERLON_AT } from '../../src/placestory/castlehill/spots.js';
import { buildSeedSave, seedSettings, SAVE_KEY, SETTINGS_KEY } from '../../scripts/soak/save.mjs';

const args = process.argv.slice(2);
const flag = (n) => { const i = args.indexOf(n); return i < 0 ? null : args.splice(i, 2)[1]; };
const root = resolve(flag('--root') ?? '.');
const [w, h] = (flag('--size') ?? '960x600').split('x').map(Number);
const only = flag('--only');
const [out, label] = args;
mkdirSync(out, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const server = await createServer({ root, server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const base = server.resolvedUrls.local[0];
const chrome = await launchChrome({ chrome: findChrome(pickChrome()), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, w, h });

async function session(place, shots) {
  const tab = await openTab(chrome.port, 'about:blank');
  await tab.send('Runtime.enable'); await tab.send('Page.enable');
  await tab.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 });
  const save = buildSeedSave({ place, cat: 'tabby' });
  const seed = `if (!sessionStorage.getItem('pt')) { sessionStorage.setItem('pt','1'); localStorage.setItem(${JSON.stringify(SAVE_KEY)}, ${JSON.stringify(JSON.stringify(save))}); localStorage.setItem(${JSON.stringify(SETTINGS_KEY)}, ${JSON.stringify(JSON.stringify({ ...seedSettings({ audio: 'off' }), showTips: true }))}); }`;
  await tab.send('Page.addScriptToEvaluateOnNewDocument', { source: seed });
  await tab.send('Page.navigate', { url: `${base}?${place}=1` });
  const until = async (js, s = 120) => { const end = Date.now() + s * 1000; while (!(await evalIn(tab, js).catch(() => false))) { if (Date.now() > end) throw new Error('timeout ' + js); await sleep(400); } };
  await until('!!document.querySelector("#btn-start")');
  await evalIn(tab, 'document.querySelector("#btn-start").click()');
  await until('!!window.__ww?.session?.cat');
  await until('!!document.querySelector("#btn-resume")');
  const at = await evalIn(tab, '(()=>{const r=document.querySelector("#btn-resume").getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()');
  for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await tab.send('Input.dispatchMouseEvent', { type, x: at.x, y: at.y, button: 'left', clickCount: 1 });
  await sleep(1500);
  await evalIn(tab, 'document.querySelector("#btn-resume")?.click(); window.__ww.player.setTouchEngaged(true)');
  await sleep(2500);
  console.log('dbg', await evalIn(tab, 'JSON.stringify({ov: document.getElementById("overlay")?.className, w: window.__ww.session.walkingOn, hidden: document.hidden, focus: document.hasFocus()})'));
  console.log('card still up:', await evalIn(tab, '!!document.querySelector("#btn-resume")'));
  const snap = async (name) => { const s = await tab.send('Page.captureScreenshot', { format: 'png' }); writeFileSync(join(out, `${name}-${label}-${w}x${h}.png`), Buffer.from(s.data, 'base64')); console.log('shot', name); };
  await shots({ tab, snap, sleep, ev: (js) => evalIn(tab, js) });
  tab.close();
}
const put = (x, z) => `(()=>{const s=window.__ww.session;s.cat.position.set(${x},s.ground.y(${x},${z}),${z});})()`;
if (only !== 'granite') try {
  await session('castlehill', async ({ tab, snap, sleep: nap, ev }) => {
    await nap(12000); await snap('castlehill-1-hello');
    await ev(put(MERLON_AT.x + 1, MERLON_AT.z)); await nap(800);
    for (const type of ['keyDown', 'keyUp']) await tab.send('Input.dispatchKeyEvent', { type, code: 'KeyE', key: 'e', windowsVirtualKeyCode: 69, ...(type === 'keyDown' ? { text: 'e' } : {}) });
    await nap(2500); await snap('castlehill-2-gate-just-opened');
    await nap(12000); await snap('castlehill-3-gate-after-the-look');
  });
} catch (e) { console.log('castlehill:', e.message); }
if (only !== 'castlehill') try {
  await session('granite', async ({ snap, sleep: nap, ev }) => {
    await nap(3000);
    await ev(put(2 + 6, 10)); await nap(1500); await snap('granite-near-flag-line');
    await ev(put(2 + 25, 10)); await nap(1500); await snap('granite-errands-list-far');
  });
} catch (e) { console.log('granite:', e.message); }
await chrome.stop(); await server.close();
process.exit(0);
