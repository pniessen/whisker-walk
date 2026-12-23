#!/usr/bin/env node
// Lavender Valley look pictures of the REAL game (dev server, ?lavender=1): the cat stands on the paths a player walks and looks along them.
//   node tools/verify/lavender-look-shot.mjs <out-dir> <tag> [1280x800|390x844]
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';
import { pickChrome } from '../../scripts/chromepath.mjs';
import { buildSeedSave, seedSettings, SAVE_KEY, SETTINGS_KEY } from '../../scripts/soak/save.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const [out = 'tools/verify/lavender-look-pics', tag = 'now', dims = '1280x800'] = process.argv.slice(2);
const [w, h] = dims.split('x').map(Number);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(out, { recursive: true });
// [name, x, z, toward x, toward z]: the spawn, the track's climb, the bridge, the valley-floor lane, the barn leg, the bench.
const SHOTS = [
  ['spawn', 42, 38.5, 0, 10],
  ['track', 20, 26, 1, 10],
  ['bridge', 4, 11, 32, -4],
  ['lane', 10, 42, -40, 40],
  ['barnleg', 12, -7.6, -25, -24],
  ['bench', 20, -36, 10, 60],
];

const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const chrome = await launchChrome({ chrome: pickChrome(), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, w, h });
try {
  const tab = await openTab(chrome.port, 'about:blank');
  await tab.send('Runtime.enable'); await tab.send('Page.enable');
  await tab.send('Network.enable'); await tab.send('Network.setBlockedURLs', { urls: ['*supabase.co*'] });
  await tab.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 500 });
  const save = buildSeedSave({ place: 'lavender', cat: 'tabby' });
  const settings = { ...seedSettings({}), showTips: false, perfReadout: false };
  await tab.send('Page.addScriptToEvaluateOnNewDocument', { source: `if (!sessionStorage.getItem('lv')) { sessionStorage.setItem('lv','1'); localStorage.setItem(${JSON.stringify(SAVE_KEY)}, ${JSON.stringify(JSON.stringify(save))}); localStorage.setItem(${JSON.stringify(SETTINGS_KEY)}, ${JSON.stringify(JSON.stringify(settings))}); }` });
  await tab.send('Page.navigate', { url: `${server.resolvedUrls.local[0]}?lavender=1` });
  const until = async (js, what, s = 120) => { const end = Date.now() + s * 1000; while (!(await evalIn(tab, js).catch(() => false))) { if (Date.now() > end) throw new Error(`gave up: ${what}`); await sleep(300); } };
  await until('!!document.querySelector("#btn-start")', 'home');
  await evalIn(tab, 'document.querySelector("#btn-start").click()');
  await until('!!window.__ww?.session?.cat', 'the walk');
  await sleep(6000);
  await evalIn(tab, 'window.__ww.player.setTouchEngaged?.(true)');
  for (const [name, x, z, tx, tz] of SHOTS) {
    const place = `(() => { const W = window.__ww, S = W.session, c = S.cat;
      for (const b of document.querySelectorAll('button')) if (b.textContent.trim() === 'OK' && b.getClientRects().length) b.click();
      c.position.set(${x}, S.ground.y(${x}, ${z}), ${z});
      const dx = ${tx} - ${x}, dz = ${tz} - ${z}; c.rotation.y = Math.atan2(dx, dz) + Math.PI; W.player.setViewYaw(Math.atan2(-dx, -dz)); })()`;
    await evalIn(tab, place); await sleep(1500); await evalIn(tab, place); await sleep(2500);
    const r = await tab.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(out, `${name}-${tag}-${dims}.png`), Buffer.from(r.data, 'base64'));
    console.log('shot', name);
  }
  const info = await evalIn(tab, `(() => { const S = window.__ww.session; let m = 0, t = 0; S.scene?.traverse?.((o) => { if (o.isMesh && o.visible) { m++; const g = o.geometry; t += ((g.index ? g.index.count : g.attributes.position?.count) || 0) / 3 * (o.isInstancedMesh ? o.count : 1); } }); return JSON.stringify({ meshes: m, tris: Math.round(t) }); })()`).catch((e) => String(e));
  console.log('scene', info);
} finally {
  await chrome.stop();
  await server.close();
}
process.exit(0);
