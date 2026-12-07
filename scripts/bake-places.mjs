#!/usr/bin/env node
// Bakes the world map's picture of each place: the real area, built through the real loader, from one fixed camera each
// (tools/verify/bake-places-views.js) under the walk's own light, to public/places/thumb/<id>.webp (small, cosy, 400x225).
// Re-run it when a place changes:  node scripts/bake-places.mjs [--only id,id] [--out dir] [--chrome path]
// It starts its own Vite dev server (killed at the end, by its pid) and drives scripts/record-page.mjs, one Chrome per place.
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, statSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { AREA_LOADERS } from '../src/world/areas.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (name, dflt) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : dflt; };
const ids = (opt('--only', '') || Object.keys(AREA_LOADERS).join(',')).split(',').filter(Boolean);
const out = opt('--out', join(root, 'public/places/thumb'));
const chrome = opt('--chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');
const PORT = Number(opt('--port', '5199'));
const SIZE = '640x360'; // rendered at 640x360, written at 400x225 (a card is under 300 px wide)

mkdirSync(out, { recursive: true });
const shots = mkdtempSync(join(tmpdir(), 'bake-places-'));
const vite = spawn('npx', ['vite', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { cwd: root, stdio: 'ignore' });
let failed = 0;
try {
  for (let i = 0; i < 100; i++) { // wait for the server
    try { if ((await fetch(`http://127.0.0.1:${PORT}/`)).ok) break; } catch { /* not yet */ }
    await new Promise((r) => setTimeout(r, 300));
  }
  let total = 0;
  for (const id of ids) {
    const url = `http://127.0.0.1:${PORT}/tools/verify/bake-places.html?area=${id}`;
    const r = spawnSync('node', ['scripts/record-page.mjs', '--url', url, '--out', shots, '--shots', 'view', '--size', SIZE, '--chrome', chrome], { cwd: root, stdio: ['ignore', 'ignore', 'inherit'] });
    if (r.status !== 0) { console.error(`FAILED ${id}`); failed++; continue; }
    const png = join(shots, 'view.png');
    const jpg = join(shots, `${id}.png`);
    spawnSync('sips', ['-z', '225', '400', png, '--out', jpg], { stdio: 'ignore' });
    const file = join(out, `${id}.webp`);
    const w = spawnSync('cwebp', ['-q', '72', '-m', '6', '-quiet', jpg, '-o', file]);
    if (w.status !== 0) { console.error(`cwebp failed for ${id}`); failed++; continue; }
    const kb = statSync(file).size / 1024;
    total += kb;
    console.log(`${id}: ${kb.toFixed(1)} kB`);
  }
  console.log(`total ${total.toFixed(0)} kB for ${ids.length} places`);
} finally {
  vite.kill('SIGTERM');
  rmSync(shots, { recursive: true, force: true });
}
process.exit(failed ? 1 : 0);
