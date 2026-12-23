#!/usr/bin/env node
// Geyser Basin look pass: pictures of the REAL game (dev server, ?kettle=1, the start button, the walk), the cat stood on the boards and the camera settled behind her.
//   node tools/verify/kettle-look-shot.mjs <out-dir> <tag> [1280x800|390x844] [spot,spot]
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';
import { pickChrome } from '../../scripts/chromepath.mjs';
import { buildSeedSave, seedSettings, SAVE_KEY, SETTINGS_KEY } from '../../scripts/soak/save.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const [out = 'tools/verify/kettle-look-pics', tag = 'now', dims = '1280x800', only = ''] = process.argv.slice(2);
const [w, h] = dims.split('x').map(Number);
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(out, { recursive: true });
// name: where she stands and which way she faces (x, z, fx, fz)
const SPOTS = /** @type {Record<string, number[]>} */ ({
  spawn: [-38, 30, 0.35, -1], // the first view: the loop, the rainbow pool and the steam
  north: [-42, -10, 1, 0], // the loop's north run: the mud pots, the plates, the vents
  spur: [-6, -10, 1, -0.15], // the east spur: the gold and green pools, the geyser ahead
  deck: [27, -24.5, 0, 1], // the deck: the big geyser
  rainbow: [-26, 11.4, 0.2, 1], // the rainbow pool from its look spot
  outward: [-8, 8, 1, -0.2], // the loop's east run looking out over the open south-east
});

const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const chrome = await launchChrome({ chrome: pickChrome(), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, w, h });
try {
  const tab = await openTab(chrome.port, 'about:blank');
  await tab.send('Runtime.enable'); await tab.send('Page.enable');
  await tab.send('Network.enable'); await tab.send('Network.setBlockedURLs', { urls: ['*supabase.co*'] });
  await tab.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 500 });
  const save = buildSeedSave({ place: 'kettle', cat: 'tabby' });
  const settings = { ...seedSettings({}), showTips: false, perfReadout: false };
  await tab.send('Page.addScriptToEvaluateOnNewDocument', { source: `if (!sessionStorage.getItem('kl')) { sessionStorage.setItem('kl','1'); localStorage.setItem(${JSON.stringify(SAVE_KEY)}, ${JSON.stringify(JSON.stringify(save))}); localStorage.setItem(${JSON.stringify(SETTINGS_KEY)}, ${JSON.stringify(JSON.stringify(settings))}); }` });
  await tab.send('Page.navigate', { url: `${server.resolvedUrls?.local[0]}?kettle=1` });
  const until = async (/** @type {string} */ js, /** @type {string} */ what, s = 240) => { const end = Date.now() + s * 1000; while (!(await evalIn(tab, js).catch(() => false))) { if (Date.now() > end) throw new Error(`gave up: ${what}`); await sleep(400); } };
  await until('!!document.querySelector("#btn-start")', 'home');
  // a clear day for every shot: the walk seed comes from Math.random, and the weather is the seed's first roll
  await evalIn(tab, `(() => { const m = (a) => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; let v = 0.1; for (let i = 1; i < 500; i++) { v = i / 997; if (m(Math.floor(v * 2 ** 31) >>> 0) < 0.4) break; } window.__realRandom = Math.random; Math.random = () => v; return v; })()`);
  await evalIn(tab, 'document.querySelector("#btn-start").click()');
  await until('!!window.__ww?.session?.cat', 'the walk');
  await evalIn(tab, 'Math.random = window.__realRandom; 1');
  await sleep(4000);
  await evalIn(tab, 'document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); 1');
  await evalIn(tab, 'window.__ww.player.setTouchEngaged?.(true)');
  await evalIn(tab, '[...document.querySelectorAll("button")].find((b) => b.textContent.trim() === "OK")?.click()');
  console.log('area', await evalIn(tab, 'window.__ww.session.areaId'));
  const settle = (/** @type {number} */ n) => evalIn(tab, `new Promise((ok) => { let k = 0; const f = () => { if (++k >= ${n}) ok(1); else requestAnimationFrame(f); }; requestAnimationFrame(f); })`);
  for (const name of only ? only.split(',') : Object.keys(SPOTS)) {
    const [x, z, fx, fz] = SPOTS[name];
    await evalIn(tab, `(() => { const s = window.__ww.session, p = window.__ww.player, yaw = Math.atan2(-(${fx}), -(${fz})); s.cat.position.set(${x}, s.ground?.y?.(${x}, ${z}) ?? s.cat.position.y, ${z}); s.cat.rotation.y = yaw + 2 * Math.PI; p.setViewYaw?.(yaw); return 1; })()`);
    for (let k = 0; k < 3; k++) { await evalIn(tab, '[...document.querySelectorAll("button")].filter((b) => b.offsetParent && /^(OK|Got it|Close|×)$/i.test(b.textContent.trim())).forEach((b) => b.click())'); await sleep(300); }
    await settle(30); await sleep(800);
    const r = await tab.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(out, `${name}-${tag}-${dims}.png`), Buffer.from(r.data, 'base64'));
    console.log('shot', name);
  }
  tab.close();
} finally { await chrome.stop(); await server.close(); }
process.exit(0);
