#!/usr/bin/env node
// Throwaway: serves the repo with vite and renders mockup.html at two sizes. Uses record-page.mjs's helpers (readPort, connect, evaluate)
// but starts Chrome itself, with software GL (SwiftShader), because the plain record-page start has no WebGL on this machine.
//   node tools/verify/tanabata-design/shoot.mjs
import { createServer } from 'vite';
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DEFAULT_CHROME, readPort, connect, evaluate } from '../../../scripts/record-page.mjs';
import { trackBrowser } from '../../../scripts/browserclose.mjs';

const SHOTS = ['tree-before', 'tree-after', 'strip', 'settings'];
const server = await createServer({ root: process.cwd(), server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const url = `${server.resolvedUrls?.local[0]}tools/verify/tanabata-design/mockup.html`;
for (const [w, h, dir] of [[1280, 800, 'png-1280'], [390, 844, 'png-390']]) {
  const out = join('tools/verify/tanabata-design-pics', dir);
  mkdirSync(out, { recursive: true });
  const profile = mkdtempSync(join(tmpdir(), 'tanabata-'));
  const chrome = spawn(DEFAULT_CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, `--window-size=${w},${h}`,
    '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--no-first-run', 'about:blank'], { stdio: 'ignore' });
  const browser = trackBrowser(chrome, { profile });
  let cdp = null;
  try {
    const port = await readPort(profile);
    const target = await (await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent(url)}`, { method: 'PUT' })).json();
    cdp = await connect(target.webSocketDebuggerUrl);
    await cdp.send('Runtime.enable');
    await cdp.send('Page.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
    const end = Date.now() + 90e3;
    while (!(await evaluate(cdp, 'window.__ready === true'))) {
      if (Date.now() > end) throw new Error('the page never set window.__ready');
      await new Promise((r) => setTimeout(r, 300));
    }
    for (const name of SHOTS) {
      await evaluate(cdp, `window.__shot(${JSON.stringify(name)})`);
      const shot = await cdp.send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: w, height: h, scale: 1 } });
      writeFileSync(join(out, `${name}.png`), Buffer.from(shot.data, 'base64'));
      console.log(`shot ${out}/${name}.png`);
    }
  } finally {
    cdp?.close();
    await browser.close?.();
  }
}
await server.close();
process.exit(0);
