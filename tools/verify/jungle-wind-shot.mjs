#!/usr/bin/env node
// Pictures of the Jungle Lodge's vine swing and its leaves, from the real game (the cat is PLACED, not walked).
//   node tools/verify/jungle-wind-shot.mjs --out <dir> --shots <file.json>
//   add --reduced for prefers-reduced-motion, --q '&nowind' to switch this pass off (the before pictures)
// <file.json> is [{ name, x, z, toward: [x, z], y?, keys?: ['e'], wait?: ms, eval?: 'js', strip?: n (n frames, 1000 ms apart, named name-1..n), with --size WxH (default 960x540) }].
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { connect, evaluate, readPort } from '../../scripts/record-page.mjs';
import { pickChrome } from '../../scripts/chromepath.mjs';
import { trackBrowser } from '../../scripts/browserclose.mjs';

const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const server = await (await import('vite')).createServer({ root: ROOT, configFile: join(ROOT, 'vite.config.js'), server: { port: 5283, hmr: false } });
await server.listen();
const BASE = server.resolvedUrls.local[0].replace(/\/$/, '');
const OUT = arg('--out', join(tmpdir(), 'jungle-swing'));
const [VW, VH] = arg('--size', '960x540').split('x').map(Number);
const SHOTS = JSON.parse(readFileSync(arg('--shots'), 'utf8'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(OUT, { recursive: true });

const profile = mkdtempSync(join(tmpdir(), 'jungle-swing-'));
const chrome = spawn(pickChrome(), ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, `--window-size=${VW},${VH}`,
  '--ignore-gpu-blocklist', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio', '--no-first-run', 'about:blank'], { stdio: 'ignore' });
const browser = trackBrowser(chrome, { profile });
const port = await readPort(profile);
const page = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
const cdp = await connect(page.webSocketDebuggerUrl);
await cdp.send('Runtime.enable');
await cdp.send('Page.enable');
await cdp.send('Emulation.setDeviceMetricsOverride', { width: VW, height: VH, deviceScaleFactor: 1, mobile: VW < 600 });
if (process.argv.includes('--reduced')) await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
await cdp.send('Page.navigate', { url: `${BASE}/?jungle=1${arg('--q', '')}` });
const until = async (js, ms = 150000) => {
  const end = Date.now() + ms;
  while (!(await evaluate(cdp, js).catch(() => false))) {
    if (Date.now() > end) throw new Error('timed out: ' + js);
    await sleep(300);
  }
};
const button = `[...document.querySelectorAll('button')].find((b) => /Explore/.test(b.textContent) && b.getClientRects().length)`;
await until(`!!(window.__ww?.progression && ${button})`);
await evaluate(cdp, `(() => { const p = window.__ww.progression; p.state.unlocked.areas.push('jungle'); p.state.tutorial = { ...(p.state.tutorial ?? {}), first: 'done' }; p.setArea('jungle'); })()`);
await sleep(800);
await evaluate(cdp, `${button}.click()`);
await until('!!window.__ww.session?.cat || !!document.querySelector("#overlay:not(.hidden) .pause-card")');
await sleep(2000);
await evaluate(cdp, `(() => { document.getElementById('btn-resume')?.click(); window.__ww.player.setTouchEngaged(true); })()`);
await until('!!window.__ww.session?.cat');
await sleep(3000);

for (const s of SHOTS) {
  const [tx, tz] = s.toward;
  const place = `(() => { const W = window.__ww, S = W.session, c = S.cat;
    for (const b of document.querySelectorAll('button')) if (b.textContent.trim() === 'OK' && b.getClientRects().length) b.click();
    S.perched = ${s.y ? `{ x: ${s.x}, z: ${s.z}, y: ${s.y}, kind: 'tree' }` : 'null'}; W.player.perchY = ${s.y ?? 0};
    c.position.set(${s.x}, S.ground.y(${s.x}, ${s.z}) + ${s.y ?? 0}, ${s.z});
    const dx = ${tx} - ${s.x}, dz = ${tz} - ${s.z}; c.rotation.y = Math.atan2(dx, dz) + Math.PI; W.player.setViewYaw(Math.atan2(-dx, -dz)); })()`;
  if (!s.stay) { await evaluate(cdp, place); await sleep(1500); await evaluate(cdp, place); }
  await sleep(1500);
  for (const k of s.keys ?? []) {
    const code = k === ' ' ? 'Space' : `Key${k.toUpperCase()}`;
    await evaluate(cdp, `document.body.dispatchEvent(new KeyboardEvent('keydown', { key: '${k}', code: '${code}', bubbles: true }))`);
    await sleep(120);
    await evaluate(cdp, `document.body.dispatchEvent(new KeyboardEvent('keyup', { key: '${k}', code: '${code}', bubbles: true }))`);
    await sleep(s.wait ?? 1500);
  }
  if (s.eval) console.log(s.name, JSON.stringify(await evaluate(cdp, s.eval)));
  const frames = s.strip ?? 0;
  for (let f = 0; f < Math.max(1, frames); f++) {
    const t0 = Date.now();
    const shot = await cdp.send('Page.captureScreenshot', { format: 'png' });
    const nm = frames ? `${s.name}-${f + 1}` : s.name;
    writeFileSync(join(OUT, `${nm}.png`), Buffer.from(shot.data, 'base64'));
    console.log('shot', nm);
    if (frames) await sleep(Math.max(0, 1000 - (Date.now() - t0)));
  }
}
cdp.close();
await browser.close();
await server.close();
process.exit(0);
