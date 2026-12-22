#!/usr/bin/env node
// Lists the leaves (where each lets go and lies) and takes two close pictures of the first one, in the air and lying on the grass:
//   node tools/verify/lakefen-wind-leaves.mjs <out-dir> [?query]
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { findChrome, launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const out = process.argv[2] ?? 'tools/verify/lakefen-wind-and-motion-pics/after';
mkdirSync(out, { recursive: true });
const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const chrome = await launchChrome({ chrome: findChrome(process.env.WW_CHROME), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, w: 1280, h: 800 });
try {
  const tab = await openTab(chrome.port, `${server.resolvedUrls?.local[0]}tools/verify/verify-lakefen-wind.html${process.argv[3] ?? ''}`);
  await tab.send('Runtime.enable');
  await tab.send('Page.enable');
  await tab.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await tab.send('Page.reload');
  while (!(await evalIn(tab, 'window.__ready === true').catch(() => false))) await new Promise((r) => setTimeout(r, 500));
  const leaves = await evalIn(tab, 'window.__leaves');
  console.log(JSON.stringify(leaves));
  const L = leaves[0];
  if (L) {
    for (const [name, u] of [['leaf-air', 0.25], ['leaf-lying', 0.8], ['leaf-top', 0.8]]) { // the leaf's phase u in its round: fract(t / 17 + ph)
      const t = ((u - L.ph + 1) % 1) * 17 + 17 - 3; // (the wind clock starts at 3)
      const fe = Math.min(1, u / 0.55), f = fe * fe * (3 - 2 * fe) * 0.35 + fe * 0.65;
      const px = L.x + (L.lx - L.x) * f, pz = L.z + (L.lz - L.z) * f, py = fe >= 1 ? 0.03 : L.y + (0.03 - L.y) * fe;
      await evalIn(tab, `window.__catAt(${L.lx + 0.45}, ${L.lz - 0.15}, 200)`); // the cat sits by where it lies, for the size
      if (name === 'leaf-top') { await evalIn(tab, `window.__cam(${L.lx}, 0.8, ${L.lz + 0.3}, ${L.lx}, 0, ${L.lz}, ${t})`); } else
      await evalIn(tab, `window.__cam(${L.lx - 0.5}, 0.7, ${L.lz + 1.5}, ${(px + L.lx) / 2 + 0.2}, 0.1, ${(pz + L.lz) / 2}, ${t})`);
      const shot = await tab.send('Page.captureScreenshot', { format: 'png' });
      writeFileSync(join(out, `${name}-1280x800.png`), Buffer.from(shot.data, 'base64'));
      console.log(name, t);
    }
  }
  tab.close();
} finally {
  await chrome.stop();
  await server.close();
}
process.exit(0);
