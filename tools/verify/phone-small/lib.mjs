// Helpers for the phone small-screen measurements (docs/superpowers/specs/2026-12-09-phone-small-screen-design.md).
// Same method as docs/phone-hud-proposal.md: the real game in headless Chrome over DevTools (scripts/record-page.mjs helpers), touch emulation on.
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DEFAULT_CHROME, connect, evaluate, readPort } from '../../../scripts/record-page.mjs';

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function openPage(url, w, h) {
  const profile = mkdtempSync(join(tmpdir(), 'phone-small-'));
  const chrome = spawn(DEFAULT_CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, `--window-size=${w},${h}`, '--ignore-gpu-blocklist', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio', '--no-first-run', 'about:blank'], { stdio: 'ignore' });
  const port = await readPort(profile);
  const res = await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' });
  const target = await res.json();
  const cdp = await connect(target.webSocketDebuggerUrl);
  await cdp.send('Runtime.enable');
  await cdp.send('Page.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: true });
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  const close = async () => { cdp.close(); chrome.kill('SIGKILL'); await sleep(200); rmSync(profile, { recursive: true, force: true }); };
  return { cdp, close, url, w, h };
}

export const ev = (p, expr, ms = 240000) => Promise.race([evaluate(p.cdp, expr), sleep(ms).then(() => { throw new Error('evaluate timed out: ' + expr.slice(0, 60)); })]);

export async function shot(p, file) {
  const r = await p.cdp.send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: p.w, height: p.h, scale: 1 } });
  const { writeFileSync } = await import('node:fs');
  writeFileSync(file, Buffer.from(r.data, 'base64'));
}
