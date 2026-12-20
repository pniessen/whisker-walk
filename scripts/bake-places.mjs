#!/usr/bin/env node
// Bakes the world map's picture of each place: the real area, built through the real loader, from one fixed camera each
// (tools/verify/bake-places-views.js) under the walk's own light, to public/places/thumb/<id>.webp (small, cosy, 400x225).
// Re-run it when a place changes:  node scripts/bake-places.mjs [--only id,id | --stale] [--out dir] [--chrome path]
// --stale bakes only the places whose world source changed since their picture was baked (hashes in <out>/sources.json,
// scripts/placehash.mjs: code only, so comment and JSDoc edits do not count); --list-stale just prints them.
// test/worldwalk.thumbs.test.js only warns, naming the stale pictures: it never fails over one (it does fail on a missing
// picture or a missing hash).
// It starts its own Vite dev server (killed at the end, by its pid) and drives scripts/record-page.mjs, one Chrome per place.
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync, readFileSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { AREA_LOADERS } from '../src/world/areas.js';
import { registryIds } from './worldcards.mjs';
import { pickChrome } from './chromepath.mjs';
import { runBrowser } from './browserclose.mjs';
import { placeHash, viewOf, readSources, staleIds } from './placehash.mjs';
import { CLOSEUPS } from '../tools/verify/bake-places-closeups.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (name, dflt) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : dflt; };
const out = opt('--out', join(root, 'public/places/thumb'));
const everyId = [...new Set([...Object.keys(AREA_LOADERS), ...registryIds()])].filter((k) => !['garden', 'upstairs', 'playroom', 'hollow', 'skyreach'].includes(k)); // the places with a card (in plain Node the registry's worlds come from its folder)
if (args.includes('--list-stale')) { console.log(staleIds(everyId, out).join('\n')); process.exit(0); }
const ids = args.includes('--stale') ? staleIds(everyId, out) : (opt('--only', '') || everyId.join(',')).split(',').filter(Boolean);
if (!ids.length) { console.log('every picture is up to date'); process.exit(0); }
const chrome = opt('--chrome', pickChrome()); // $WW_CHROME, else the headless shell (no Dock icon), else the app (scripts/chromepath.mjs)
const PORT = Number(opt('--port', '5199'));
const CANDS = args.includes('--candidates'); // three views per place into a labelled contact sheet, nothing written to public/
const SIZE = '640x360'; // rendered at 640x360, written at 400x225 (a card is under 300 px wide)

mkdirSync(out, { recursive: true });
const shots = mkdtempSync(join(tmpdir(), 'bake-places-'));
const vite = spawn('npx', ['vite', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { cwd: root, stdio: 'ignore' });
let failed = 0;
/** @type {Record<string, string>} */
const baked = {};
try {
  for (let i = 0; i < 100; i++) { // wait for the server
    try { if ((await fetch(`http://127.0.0.1:${PORT}/`)).ok) break; } catch { /* not yet */ }
    await new Promise((r) => setTimeout(r, 300));
  }
  let total = 0;
  const cdir = join(root, 'tools/verify/world-map-thumbs/cands');
  if (CANDS) mkdirSync(cdir, { recursive: true });
  const tryViews = opt('--views-json', null) ? JSON.parse(readFileSync(opt('--views-json'), 'utf8')) : {}; // { id: [3 views] } to try instead
  const jobs = ids.flatMap((id) => (CANDS ? (tryViews[id] ?? CLOSEUPS[id]).map((cam, i) => ({ id, cam, label: `${id}-${'abcdef'[i]}` })) : [{ id, cam: '', label: id }]));
  for (const { id, cam, label } of jobs) {
    const url = `http://127.0.0.1:${PORT}/tools/verify/bake-places.html?area=${id}${cam ? `&cam=${encodeURIComponent(cam)}` : ''}`;
    const r = spawnSync('node', ['scripts/record-page.mjs', '--url', url, '--out', shots, '--shots', 'view', '--size', SIZE, '--chrome', chrome], { cwd: root, stdio: ['ignore', 'ignore', 'inherit'] });
    if (r.status !== 0) { console.error(`FAILED ${id}`); failed++; continue; }
    const png = join(shots, 'view.png');
    const jpg = CANDS ? join(cdir, `${label}.png`) : join(shots, `${id}.png`);
    spawnSync('sips', ['-z', '225', '400', png, '--out', jpg], { stdio: 'ignore' });
    if (CANDS) { console.log(label, cam); continue; }
    const file = join(out, `${id}.webp`);
    const keepPng = opt('--png', null) !== null; // --png: keep the png (the build box has no cwebp; convert at home)
    const w = keepPng ? (copyFileSync(jpg, join(out, `${id}.png`)), { status: 0 }) : spawnSync('cwebp', ['-q', '72', '-m', '6', '-quiet', jpg, '-o', file]);
    if (w.status !== 0) { console.error(`cwebp failed for ${id}`); failed++; continue; }
    const kb = statSync(keepPng ? join(out, `${id}.png`) : file).size / 1024;
    total += kb;
    if (!keepPng) baked[id] = placeHash(id, viewOf(id));
    console.log(`${id}: ${kb.toFixed(1)} kB`);
  }
  if (CANDS) { // contact sheets of six places a page (three views each), labelled place/a/b/c
    for (let p = 0; p * 8 < ids.length; p++) {
      const rows = ids.slice(p * 8, p * 8 + 8).map((id) => `<div class=r><b>${id}</b>${'abc'.slice(0, jobs.filter((j) => j.id === id).length).split('').map((l) => `<figure><img src="cands/${id}-${l}.png"><i>${id}/${l}</i></figure>`).join('')}</div>`).join('');
      const html = join(root, `tools/verify/world-map-thumbs/sheet${p + 1}.html`);
      writeFileSync(html, `<!doctype html><meta charset=utf-8><style>body{margin:0;background:#1c2431;color:#f1e0c2;font:16px sans-serif}.r{display:flex;align-items:center;gap:4px;margin:2px}b{width:90px}figure{margin:0;position:relative}i{position:absolute;left:6px;top:4px;background:#000a;padding:1px 6px;font-style:normal}</style>${rows}`);
      await runBrowser(chrome, ['--headless=new', '--hide-scrollbars', `--screenshot=${html.replace('.html', '.png')}`, '--window-size=1300,1900', `file://${html}`]).catch((err) => console.error(err.message));
      console.log(`sheet ${html.replace('.html', '.png')}`);
    }
  } else console.log(`total ${total.toFixed(0)} kB for ${ids.length} places`);
} finally {
  if (Object.keys(baked).length) writeFileSync(join(out, 'sources.json'), JSON.stringify(Object.fromEntries(Object.entries({ ...readSources(out), ...baked }).sort()), null, 1) + '\n');
  vite.kill('SIGTERM');
  rmSync(shots, { recursive: true, force: true });
}
process.exit(failed ? 1 : 0);
