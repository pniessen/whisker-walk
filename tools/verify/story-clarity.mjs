#!/usr/bin/env node
// Photographs every place story and errand through tools/verify/story-clarity.html and lays each one out as a contact sheet,
// the same sheet as the job check (tools/verify/job-clarity.mjs).
//   node node_modules/vite/bin/vite.js --config tools/verify/story-clarity.vite.config.mjs --port 5263 --strictPort   (first)
//   node tools/verify/story-clarity.mjs --base http://localhost:5263 [--only id,id] [--parallel 1] [--out <dir>] [--sheets-only]
// Writes <out>/<id>.png (the sheet), <out>/shots/<id>/*.png + meta.json, and <out>/index.json. At most WW_SLOTS (3) captures
// run at once across every copy of this script. Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { connect, evaluate, readPort } from '../../scripts/record-page.mjs';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { trackBrowser } from '../../scripts/browserclose.mjs';

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const BASE = arg('--base', 'http://localhost:5263');
const OUT = resolve(arg('--out', join(homedir(), 'tripq', 'out', 'story-clarity')));
const ONLY = arg('--only', '')?.split(',').filter(Boolean) ?? [];
const PARALLEL = Number(arg('--parallel', '1'));
const SHEETS_ONLY = process.argv.includes('--sheets-only');
const W = Number(process.env.WW_W ?? 960), H = Number(process.env.WW_H ?? 540), STEP_TIMEOUT = 200e3;
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME (the installed Google Chrome is not used here)');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const DRIVERS = join(dirname(fileURLToPath(import.meta.url)), 'story-clarity', 'drivers');
const ALL = readdirSync(DRIVERS).filter((f) => f.endsWith('.js') && !f.startsWith('_')).map((f) => basename(f, '.js')).sort();

// a slot is a folder: made = taken; one whose owner is gone is cleared
async function slot() {
  const n = Number(process.env.WW_SLOTS ?? 3);
  for (;;) {
    for (let i = 0; i < n; i++) {
      const dir = join(tmpdir(), `story-clarity-slot-${i}`);
      try { mkdirSync(dir); writeFileSync(join(dir, 'pid'), String(process.pid)); return () => rmSync(dir, { recursive: true, force: true }); } catch {
        try { process.kill(Number(readFileSync(join(dir, 'pid'), 'utf8')), 0); } catch (err) { if (err.code === 'ESRCH') rmSync(dir, { recursive: true, force: true }); }
      }
    }
    await sleep(1000);
  }
}

async function withChrome(url, size, fn) {
  const profile = mkdtempSync(join(tmpdir(), 'story-clarity-'));
  const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, `--window-size=${size.w},${size.h}`,
    '--ignore-gpu-blocklist', '--use-angle=metal', '--enable-gpu', // (without these it draws in software at ~3 fps and the game's clock runs several times slow)
    '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--no-first-run', '--no-default-browser-check', '--allow-file-access-from-files', 'about:blank'], { stdio: 'ignore' });
  const browser = trackBrowser(chrome, { profile });
  let cdp = null;
  try {
    const port = await readPort(profile);
    const res = await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' });
    cdp = await connect((await res.json()).webSocketDebuggerUrl);
    await cdp.send('Runtime.enable');
    await cdp.send('Page.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: size.w, height: size.h, deviceScaleFactor: 1, mobile: false });
    await cdp.send('Page.setBypassCSP', { enabled: true }); // the page reads game modules with eval inside the game's frame; the game's CSP forbids that
    await cdp.send('Page.navigate', { url });
    return await fn(cdp);
  } finally {
    cdp?.close();
    await browser.close();
  }
}
const png = async (cdp, file, size) => writeFileSync(file, Buffer.from((await cdp.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: size.w, height: size.h, scale: 1 } })).data, 'base64'));
const within = (p, ms, what) => { let t; return Promise.race([p, new Promise((_, rej) => { t = setTimeout(() => rej(new Error(`timed out: ${what}`)), ms); })]).finally(() => clearTimeout(t)); };

async function capture(id) {
  const dir = join(OUT, 'shots', id);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  let meta = { id, shots: [], steps: [], notes: [], error: null };
  const shots = [];
  const free = await slot();
  try {
    await withChrome(`${BASE}/tools/verify/story-clarity.html?id=${id}${process.env.WW_QUERY ?? ''}`, { w: W, h: H }, async (cdp) => {
      const end = Date.now() + 90e3;
      while (!(await evaluate(cdp, 'window.__ready === true').catch(() => false))) { // (the page may still be navigating)
        if (Date.now() > end) throw new Error('the page never got ready');
        await sleep(200);
      }
      try {
        for (;;) {
          const shot = await within(evaluate(cdp, 'window.__next()'), STEP_TIMEOUT, `the picture after ${shots.at(-1)?.name ?? 'the start'}`);
          if (!shot) break;
          await png(cdp, join(dir, `${shot.name}.png`), { w: W, h: H });
          shots.push(shot);
        }
      } finally {
        const got = await within(evaluate(cdp, 'window.__got()'), 10e3, 'the notes').catch(() => null);
        if (got) meta = { ...meta, ...got.meta, notes: got.notes };
      }
    });
  } catch (err) { meta.error = String(err.message ?? err).slice(0, 600); } finally { free(); }
  meta.id = id;
  meta.shots = shots; // only pictures that were taken
  writeFileSync(join(dir, 'meta.json'), JSON.stringify(meta, null, 1));
  console.log(`${meta.error ? 'FAIL' : 'ok  '} ${id}: ${shots.length} pictures, ${meta.steps.length} steps${meta.error ? ' | ' + meta.error : ''}${meta.notes.length ? ' | ' + meta.notes.join('; ') : ''}`);
  return meta;
}

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const TW = W < H ? 300 : 480, TH = Math.round((TW * H) / W); // (each shot keeps its own aspect)
function sheetHtml(meta) {
  const tile = (s) => {
    if (!s) return '<td class="none"></td>';
    const label = s.col ? `${meta.id} · step ${s.row} · ${s.col}` : `${meta.id} · ${s.name}`;
    return `<td><img src="${esc(s.name)}.png"><div class="l"><b>${esc(label)}</b> — ${esc(s.note)}${s.prompt ? ` · button: “${esc(s.prompt)}”` : ''}</div></td>`;
  };
  const rowsOf = (list) => { const out = []; for (let i = 0; i < list.length; i += 4) out.push(`<tr>${[0, 1, 2, 3].map((k) => tile(list[i + k])).join('')}</tr>`); return out; };
  const info = `<tr><td colspan="4" class="info"><h2>${esc(meta.id)} · ${esc(meta.title)}</h2><p>${esc(meta.premise)}</p><p>${esc((meta.notes ?? []).join(' ; '))}</p><p class="err">${esc(meta.error)}</p></td></tr>`;
  const rows = [info];
  // the pictures in the order taken; a step's four stand on one row under its header
  let loose = [];
  const flush = () => { rows.push(...rowsOf(loose)); loose = []; };
  const done = new Set();
  for (const s of meta.shots) {
    if (!Number.isInteger(s.step)) { loose.push(s); continue; }
    if (done.has(s.step)) continue;
    done.add(s.step);
    flush();
    const step = meta.steps[s.step] ?? {};
    rows.push(`<tr><th colspan="4">STEP ${s.step + 1} of ${meta.steps.length} · ${esc(step.kind)} · ${esc(step.title)} · intended: “${esc(step.intent)}”${step.credited === false ? ' · <span class="no">NOT COUNTED by the game as driven</span>' : ''}</th></tr>`);
    rows.push(`<tr>${['hand', 'pre', 'post', 'post2'].map((c) => tile(meta.shots.find((x) => x.step === s.step && x.col === c))).join('')}</tr>`);
  }
  flush();
  return `<!doctype html><meta charset="utf-8"><style>
body{margin:0;background:#111;color:#fff;font:12px -apple-system,sans-serif;width:${TW * 4}px}table{border-collapse:collapse;table-layout:fixed;width:${TW * 4}px}
td{width:${TW}px;padding:0;vertical-align:top;border:0}img{display:block;width:${TW - 4}px;height:${TH}px;border:2px solid #111}.l{padding:2px 6px 6px;line-height:1.3;height:30px;overflow:hidden}
th{background:#ffd23d;color:#111;text-align:left;font-size:15px;padding:5px 8px}.info{padding:8px 12px}.err{color:#ff8080}.no{color:#b00020}</style><table>${rows.join('')}</table>`;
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

const ids = ALL.filter((id) => !ONLY.length || ONLY.includes(id));
for (const id of ONLY) if (!ALL.includes(id)) console.log(`no driver called ${id}`);
mkdirSync(join(OUT, 'shots'), { recursive: true });
const queue = [...ids];
await Promise.all(Array.from({ length: PARALLEL }, async () => {
  for (let id = queue.shift(); id; id = queue.shift()) {
    const saved = join(OUT, 'shots', id, 'meta.json');
    const meta = SHEETS_ONLY && existsSync(saved) ? JSON.parse(readFileSync(saved, 'utf8')) : await capture(id);
    await sheet(meta).catch((err) => console.log(`no sheet for ${id}: ${err.message}`));
  }
}));
const index = ALL.flatMap((id) => {
  const saved = join(OUT, 'shots', id, 'meta.json');
  if (!existsSync(saved)) return [];
  const m = JSON.parse(readFileSync(saved, 'utf8'));
  return [{ id, place: m.place, title: m.title, premise: m.premise, steps: m.steps, sheet: join(OUT, `${id}.png`), pictures: m.shots.length, notes: m.notes, error: m.error }];
});
writeFileSync(join(OUT, 'index.json'), JSON.stringify(index, null, 1));
console.log(`index: ${index.length} of ${ALL.length} drivers, ${index.filter((j) => j.error).length} with an error`);
