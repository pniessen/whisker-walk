#!/usr/bin/env node
// Photographs every place job through tools/verify/job-clarity.html and lays each one out as a contact sheet (see that page's header for what the pictures are).
//   node node_modules/vite/bin/vite.js --port 5247 --strictPort        (first, in another shell)
//   node tools/verify/job-clarity.mjs --base http://localhost:5247 [--only id,id] [--parallel 2] [--out <dir>] [--sheets-only]
// Writes <out>/<job>.png (the sheet), <out>/shots/<job>/*.png + meta.json, and <out>/index.json. Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { connect, evaluate, readPort } from '../../scripts/record-page.mjs';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { trackBrowser } from '../../scripts/browserclose.mjs';
import { JOB_SET } from '../../src/jobs/jobset.js'; import { loadAllRows } from '../../src/jobs/allrows.js';

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const BASE = arg('--base', 'http://localhost:5247');
const OUT = resolve(arg('--out', join(homedir(), 'tripq', 'out', 'job-clarity')));
const ONLY = arg('--only', '')?.split(',').filter(Boolean) ?? [];
const PARALLEL = Number(arg('--parallel', '2'));
const SHEETS_ONLY = process.argv.includes('--sheets-only');
const W = 960, H = 540, STEP_TIMEOUT = 150e3;
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME (the installed Google Chrome is not used here)');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ALL = (await loadAllRows(), JOB_SET).filter((r) => r.source === 'recipe').map((r) => ({ id: r.id, place: r.place }));

async function withChrome(url, size, fn) {
  const profile = mkdtempSync(join(tmpdir(), 'job-clarity-'));
  const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, `--window-size=${size.w},${size.h}`,
    '--ignore-gpu-blocklist', '--use-angle=metal', '--enable-gpu', // (without these it draws in software at ~3 fps and the game's clock runs several times slow)
    '--mute-audio', '--no-first-run', '--no-default-browser-check', '--allow-file-access-from-files', 'about:blank'], { stdio: 'ignore' });
  const browser = trackBrowser(chrome, { profile });
  let cdp = null;
  try {
    const port = await readPort(profile);
    const res = await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' });
    cdp = await connect((await res.json()).webSocketDebuggerUrl);
    await cdp.send('Runtime.enable');
    await cdp.send('Page.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: size.w, height: size.h, deviceScaleFactor: 1, mobile: false });
    await cdp.send('Page.setBypassCSP', { enabled: true }); // the page reads the place's recipes with eval inside the game's frame; the game's CSP forbids that
    await cdp.send('Page.navigate', { url });
    return await fn(cdp);
  } finally {
    cdp?.close();
    await browser.close();
  }
}
const png = async (cdp, file, size) => writeFileSync(file, Buffer.from((await cdp.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: size.w, height: size.h, scale: 1 } })).data, 'base64'));
const within = (p, ms, what) => { let t; return Promise.race([p, new Promise((_, rej) => { t = setTimeout(() => rej(new Error(`timed out: ${what}`)), ms); })]).finally(() => clearTimeout(t)); };

async function capture({ id, place }) {
  const dir = join(OUT, 'shots', id);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const meta = { id, place, shots: [], steps: [], notes: [], error: null };
  try {
    await withChrome(`${BASE}/tools/verify/job-clarity.html?place=${place}&job=${id}`, { w: W, h: H }, async (cdp) => {
      const end = Date.now() + 60e3;
      while (!(await evaluate(cdp, 'window.__ready === true').catch(() => false))) { // (the page may still be navigating)
        if (Date.now() > end) throw new Error('the page never got ready');
        await sleep(200);
      }
      try {
        for (;;) {
          const shot = await within(evaluate(cdp, 'window.__next()'), STEP_TIMEOUT, `the picture after ${meta.shots.at(-1)?.name ?? 'the start'}`);
          if (!shot) break;
          await png(cdp, join(dir, `${shot.name}.png`), { w: W, h: H });
          meta.shots.push(shot);
        }
      } finally {
        const got = await within(evaluate(cdp, '({ meta: window.__meta ?? null, notes: window.__notes() })'), 10e3, 'the notes').catch(() => null);
        if (got) Object.assign(meta, got.meta ?? {}, { notes: got.notes });
      }
    });
  } catch (err) { meta.error = String(err.message ?? err).slice(0, 600); }
  writeFileSync(join(dir, 'meta.json'), JSON.stringify(meta, null, 1));
  console.log(`${meta.error ? 'FAIL' : 'ok  '} ${id}: ${meta.shots.length} pictures${meta.error ? ' | ' + meta.error : ''}${meta.notes.length ? ' | ' + meta.notes.join('; ') : ''}`);
  return meta;
}

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const TW = 480, TH = 270;
function sheetHtml(meta) {
  const tile = (s) => {
    if (!s) return '<td class="none"></td>';
    const step = Number.isInteger(s.step) ? meta.steps[s.step] : null;
    const label = step ? `${meta.id} · step ${s.row} · ${step.kind} · ${s.col}` : `${meta.id} · ${s.name}`;
    return `<td><img src="${esc(s.name)}.png"><div class="l"><b>${esc(label)}</b> — ${esc(s.note)}</div></td>`;
  };
  const rows = [];
  rows.push(`<tr>${['arrive', 'near', 'glimpse'].map((n) => tile(meta.shots.find((s) => s.name === n))).join('')}<td class="info"><h2>${esc(meta.id)}</h2><p>${esc(meta.premise)}</p><p>${esc(meta.notes.join('; '))}</p><p class="err">${esc(meta.error)}</p></td></tr>`);
  const keys = [...new Set(meta.shots.filter((s) => Number.isInteger(s.step)).map((s) => s.row))];
  let seen = -1;
  for (const key of keys) {
    const mine = meta.shots.filter((s) => s.row === key);
    const i = mine[0].step, step = meta.steps[i];
    if (i !== seen && step) { seen = i; rows.push(`<tr><th colspan="4">STEP ${i + 1} of ${meta.steps.length} · ${esc(step.kind)} · ${esc(step.stamp)} · kidSays: “${esc(step.kidSays)}”</th></tr>`); }
    rows.push(`<tr>${['hand', 'pre', 'post', 'post2'].map((c) => tile(mine.find((s) => s.col === c))).join('')}</tr>`);
  }
  rows.push(`<tr><th colspan="4">FINISH</th></tr><tr>${tile(meta.shots.find((s) => s.name === 'finish'))}</tr>`);
  return `<!doctype html><meta charset="utf-8"><style>
body{margin:0;background:#111;color:#fff;font:12px -apple-system,sans-serif;width:${TW * 4}px}table{border-collapse:collapse;table-layout:fixed;width:${TW * 4}px}
td{width:${TW}px;padding:0;vertical-align:top;border:0}img{display:block;width:${TW - 4}px;height:${TH}px;border:2px solid #111}.l{padding:2px 6px 6px;line-height:1.3;height:30px;overflow:hidden}
th{background:#ffd23d;color:#111;text-align:left;font-size:15px;padding:5px 8px}.info{padding:8px 12px}.err{color:#ff8080}</style><table>${rows.join('')}</table>`;
}
async function sheet(meta) {
  const dir = join(OUT, 'shots', meta.id);
  const file = join(dir, 'sheet.html');
  writeFileSync(file, sheetHtml(meta));
  await withChrome(pathToFileURL(file).href, { w: TW * 4, h: 900 }, async (cdp) => {
    await within(evaluate(cdp, `new Promise((r) => { const go = () => Promise.all([...document.images].map((i) => i.decode().catch(() => {}))).then(r); document.readyState === 'complete' ? go() : addEventListener('load', go); })`), 30e3, 'the sheet images');
    const h = await evaluate(cdp, 'Math.ceil(document.querySelector("table").getBoundingClientRect().height)');
    await png(cdp, join(OUT, `${meta.id}.png`), { w: TW * 4, h });
  });
}

const jobs = ALL.filter((j) => !ONLY.length || ONLY.includes(j.id));
mkdirSync(join(OUT, 'shots'), { recursive: true });
const queue = [...jobs];
await Promise.all(Array.from({ length: PARALLEL }, async () => {
  for (let j = queue.shift(); j; j = queue.shift()) {
    const saved = join(OUT, 'shots', j.id, 'meta.json');
    const meta = SHEETS_ONLY && existsSync(saved) ? JSON.parse(readFileSync(saved, 'utf8')) : await capture(j);
    await sheet(meta).catch((err) => console.log(`no sheet for ${j.id}: ${err.message}`));
  }
}));
const index = ALL.flatMap((j) => {
  const saved = join(OUT, 'shots', j.id, 'meta.json');
  if (!existsSync(saved)) return [];
  const m = JSON.parse(readFileSync(saved, 'utf8'));
  return [{ job: j.id, place: j.place, premise: m.premise, steps: m.steps.map((s) => ({ kind: s.kind, kidSays: s.kidSays, state: s.state })), sheet: join(OUT, `${j.id}.png`), pictures: m.shots.length, notes: m.notes, error: m.error }];
});
writeFileSync(join(OUT, 'index.json'), JSON.stringify(index, null, 1));
console.log(`index: ${index.length} of ${ALL.length} jobs, ${index.filter((j) => j.error).length} with an error`);
