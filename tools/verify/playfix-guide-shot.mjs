#!/usr/bin/env node
// Pictures of the real game for the play-test guide fix (2026-12-22): a place story's open step (its words, the ring or pillar on its goal,
// the errands box folded to its title) and the same box opened by a press, in Lakefen, the Arches and Canal Lock.
//   node tools/verify/playfix-guide-shot.mjs <out-dir> [--size 1280x800] [--only lakefen]
// Dev server of this checkout (window.__ww is there), headless Chrome (never a desktop shot). Pictures stay out of git.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createServer } from 'vite';
import { pickChrome } from '../../scripts/chromepath.mjs';
import { findChrome, launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';
import { buildSeedSave, seedSettings, SAVE_KEY, SETTINGS_KEY } from '../../scripts/soak/save.mjs';

const args = process.argv.slice(2);
const flag = (n) => { const i = args.indexOf(n); return i < 0 ? null : args.splice(i, 2)[1]; };
const [w, h] = (flag('--size') ?? '1280x800').split('x').map(Number);
const only = flag('--only');
const [out] = args;
mkdirSync(out, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const server = await createServer({ root: resolve('.'), server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const base = server.resolvedUrls.local[0];
const chrome = await launchChrome({ chrome: findChrome(pickChrome()), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, w, h });

async function session(place) {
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
  const snap = async (name) => { const s = await tab.send('Page.captureScreenshot', { format: 'png' }); writeFileSync(join(out, `${place}-${name}-${w}x${h}.png`), Buffer.from(s.data, 'base64')); console.log('shot', place, name); };
  await sleep(5000);
  await evalIn(tab, 'document.querySelector("[data-story-card] button")?.click()'); // the story's card read and closed, as a player would
  await sleep(9000);
  const state = () => evalIn(tab, 'JSON.stringify({open: !!window.__ww.session.story?.cueOpen?.(), folded: document.getElementById("hud-goals")?.className, cue: document.getElementById("hud-story-cue")?.textContent ?? null})');
  console.log(place, await state());
  await snap('1-step-open');
  await sleep(22000); // stuck about 20 s: the help ladder's pillar on the goal
  console.log(place, await state());
  await snap('2-stuck');
  await evalIn(tab, 'document.getElementById("hud-goals")?.focus()');
  await sleep(600);
  await snap('3-errands-pressed');
  tab.close();
}
for (const place of ['lakefen', 'arches', 'canallock']) {
  if (only && only !== place) continue;
  try { await session(place); } catch (e) { console.log(place + ':', e.message); }
}
await chrome.stop(); await server.close();
process.exit(0);
