#!/usr/bin/env node
// Granite play-fix pictures of the REAL game (dev server, ?granite=1): the latch prompt, then the hay run into stage 3 and the pool's rings.
//   node tools/verify/granite-playfix-shot.mjs <out-dir> <tag> [960x600|390x844]
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';
import { pickChrome } from '../../scripts/chromepath.mjs';
import { buildSeedSave, seedSettings, SAVE_KEY, SETTINGS_KEY } from '../../scripts/soak/save.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const [out = 'tools/verify/granite-playfix-pics', tag = 'now', dims = '960x600'] = process.argv.slice(2);
const [w, h] = dims.split('x').map(Number);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(out, { recursive: true });
const HAY = [[-30.2, 11.5], [-29.5, 8.2], [-26, 7.6]], BOX = [-17.2, 15.2], LATCH = [-20.4, 11.2];

const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const chrome = await launchChrome({ chrome: pickChrome(), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, w, h });
try {
  const tab = await openTab(chrome.port, 'about:blank');
  await tab.send('Runtime.enable'); await tab.send('Page.enable');
  await tab.send('Network.enable'); await tab.send('Network.setBlockedURLs', { urls: ['*supabase.co*'] });
  await tab.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 500 });
  const save = buildSeedSave({ place: 'granite', cat: 'tabby' });
  const settings = { ...seedSettings({}), showTips: true, perfReadout: false };
  await tab.send('Page.addScriptToEvaluateOnNewDocument', { source: `if (!sessionStorage.getItem('pf')) { sessionStorage.setItem('pf','1'); localStorage.setItem(${JSON.stringify(SAVE_KEY)}, ${JSON.stringify(JSON.stringify(save))}); localStorage.setItem(${JSON.stringify(SETTINGS_KEY)}, ${JSON.stringify(JSON.stringify(settings))}); }` });
  await tab.send('Page.navigate', { url: `${server.resolvedUrls.local[0]}?granite=1` });
  const until = async (js, what, s = 120) => { const end = Date.now() + s * 1000; while (!(await evalIn(tab, js).catch(() => false))) { if (Date.now() > end) throw new Error(`gave up: ${what}`); await sleep(300); } };
  await until('!!document.querySelector("#btn-start")', 'home');
  await evalIn(tab, 'document.querySelector("#btn-start").click()');
  await until('!!window.__ww?.session?.cat', 'the walk');
  await sleep(4000);
  const at = (x, z) => evalIn(tab, `(() => { const s = window.__ww.session; s.cat.position.set(${x}, s.ground.y(${x}, ${z}), ${z}); })()`);
  const shot = async (name) => { await sleep(1500); const r = await tab.send('Page.captureScreenshot', { format: 'png' }); writeFileSync(join(out, `${name}-${tag}-${dims}.png`), Buffer.from(r.data, 'base64')); console.log('shot', name, await evalIn(tab, 'document.querySelector("#prompt, .prompt, [id*=prompt]")?.textContent ?? ""')); };
  const key = async (type) => tab.send('Input.dispatchKeyEvent', { type, code: 'KeyE', key: 'e', windowsVirtualKeyCode: 69, ...(type === 'keyDown' ? { text: 'e' } : {}) });
  const pressE = async () => { await key('keyDown'); await sleep(150); await key('keyUp'); await sleep(500); };
  await evalIn(tab, 'window.__ww.player.setTouchEngaged?.(true)');
  await evalIn(tab, '[...document.querySelectorAll("button")].find((b) => b.textContent.trim() === "OK")?.click()'); await sleep(800);
  await at(...LATCH); await shot('1-latch-prompt');
  await pressE(); await until('window.__ww.session.carry.items.list.length >= 3', 'the hay', 90); console.log('step', await evalIn(tab, 'JSON.stringify([window.__ww.session.story?.state?.step, window.__ww.session.prompt?.kind])'));
  console.log('rec', await evalIn(tab, 'JSON.stringify(window.__ww.progression.state.placeStories?.granite)'), await evalIn(tab, 'window.__ww.session.carry.items.list.length'));
  console.log('items', await evalIn(tab, 'JSON.stringify(window.__ww.session.carry.items.list.map((i) => [i.id, i.onGround, +i.mesh.position.x.toFixed(1), +i.mesh.position.z.toFixed(1)]))'));
  for (const p of HAY) { await at(...p); await sleep(700); console.log('prompt', await evalIn(tab, 'JSON.stringify([window.__ww.session.prompt?.kind, document.body.innerText.match(/E — [^\\n]*/)?.[0]])')); await pressE(); await at(...BOX); await sleep(400); await pressE(); console.log('hay', await evalIn(tab, 'JSON.stringify([window.__ww.session.story?.state?.step, window.__ww.session.carry.mouth.held?.id])')); }
  await at(12, -24); await shot('2-ripples-after-hay');
  console.log('story', JSON.stringify(await evalIn(tab, 'window.__ww.progression.state.placeStories ?? null')));
  tab.close();
} finally { await chrome.stop(); await server.close(); }
process.exit(0);
