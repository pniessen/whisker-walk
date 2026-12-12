#!/usr/bin/env node
// Renders the music-demo WAV files (theme, one per area, effects) to tools/verify/music-demo/ by driving
// tools/verify/music-demo.html in headless Chrome (OfflineAudioContext). Serves the repo over a throwaway
// local http server; Chrome is always closed. Usage: node scripts/music-demo-render.mjs [outDir]
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, extname, resolve } from 'node:path';
import { DEFAULT_CHROME, readPort, connect } from './record-page.mjs';
import { trackBrowser } from './browserclose.mjs';

const root = resolve(new URL('..', import.meta.url).pathname);
const out = resolve(process.argv[2] ?? join(root, 'tools/verify/music-demo'));
mkdirSync(out, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const server = createServer((req, res) => {
  const p = resolve(join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
  if (!p.startsWith(root) || !existsSync(p)) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'content-type': MIME[extname(p)] ?? 'application/octet-stream' }).end(readFileSync(p));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;
const profile = mkdtempSync(join(tmpdir(), 'music-demo-'));
const chrome = spawn(DEFAULT_CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--no-first-run', 'about:blank'], { stdio: 'ignore' });
const browser = trackBrowser(chrome, { profile });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
try {
  const dp = await readPort(profile);
  const target = await (await fetch(`http://127.0.0.1:${dp}/json/new?${encodeURIComponent(`http://127.0.0.1:${port}/tools/verify/music-demo.html`)}`, { method: 'PUT' })).json();
  const cdp = await connect(target.webSocketDebuggerUrl);
  await cdp.send('Runtime.enable');
  const ev = async (expression) => {
    const r = await cdp.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  };
  let ready = false;
  for (let i = 0; i < 100 && !ready; i++) { ready = await ev('window.__ready === true'); if (!ready) await sleep(200); }
  if (!ready) throw new Error('the demo page never became ready');
  const jobs = [['theme', 'theme-song.wav'], ['area-neighborhood', 'area-neighborhood.wav'], ['area-woods', 'area-woods.wav'], ['area-seaside', 'area-seaside.wav'], ['area-house', 'area-old-house.wav'], ['area-park', 'area-park.wav'], ['area-docks', 'area-docks.wav'], ['area-farm', 'area-farm.wav'], ['area-reef', 'area-reef.wav'], ['effects', 'effects-before-after.wav']];
  const report = {};
  for (const [job, file] of jobs) {
    const r = await ev(`window.renderJob(${JSON.stringify(job)})`);
    writeFileSync(join(out, file), Buffer.from(r.wav, 'base64'));
    report[file] = { seconds: +r.seconds.toFixed(1), peak: +r.peak.toFixed(3), rms: +r.rms.toFixed(4), marks: r.marks.map(([t, l]) => [+t.toFixed(1), l]) };
    console.log(file, JSON.stringify({ ...report[file], marks: undefined }));
  }
  writeFileSync(join(out, 'marks.json'), JSON.stringify(report, null, 1));
} finally {
  await browser.close();
  server.close();
}
