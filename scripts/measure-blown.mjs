#!/usr/bin/env node
// Blown-highlight meter for the Jungle Lodge arrival shot.
//
//   node scripts/measure-blown.mjs [--ref <git ref>]... [--sizes 1280x720,1920x1080]
//     [--phases noon,golden] [--rain clear,raw] [--season wet|dry] [--vista arrival]
//     [--out <dir>] [--chrome <path>] [--json]
//
// DEFINITION (one number, so every pass quotes the same thing): "blown" is the share of
// pixels whose red, green AND blue are all >= 250 (of 255) in the top-left 15% x 15% of the
// canvas (ceil of 0.15 * width and height), in a PNG of the page at the stated size.
//
// SETUP: tools/verify/verify-jungle-highlight.html (the real jungle, high tier, the walk's
// own follow camera, 80 settled frames at 1/30 s) shows one pass-7 vista ('arrival' by
// default) at a day phase: noon = hr 0.3, golden hour = hr 0.54 (t = 420 * hr seconds into
// the jungle's 420 s day). Rain changes the numbers a lot (it cuts the shafts), so it is
// named: 'clear' moves to the next day where the rain schedule has nothing within 20 s (what
// the pass 13 and 14 pages do), 'raw' uses t = 420 * hr as it falls (what pass 12 did, so its
// frame may have been in a shower or its tail). Season defaults to the date; pass --season
// wet|dry to pin it.
//
// Without --ref it measures this checkout. With --ref it extracts that commit's src/ (git
// archive) into <repo>/.measure-tmp/<n>/ (inside the repo so node_modules resolves; no
// symlink), serves it with this checkout's vite, and removes the folder afterwards. The page
// itself always comes from this checkout, so old commits are measured with the same page.
// Screens come from scripts/record-page.mjs (--shots), decoded here with zlib alone.
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync, readFileSync, cpSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { inflateSync } from 'node:zlib';

export const PHASES = { noon: 0.3, golden: 0.54 };
export const REGION = 0.15;
export const THRESHOLD = 250;
const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '..');

/** Decodes an 8-bit, non-interlaced RGB or RGBA PNG to { w, h, bpp, data } (unfiltered rows). */
export function decodePng(buf) {
  if (buf.readUInt32BE(0) !== 0x89504e47) throw new Error('not a PNG');
  let off = 8, w = 0, h = 0, depth = 0, type = 0, interlace = 0; const idat = [];
  while (off < buf.length) {
    const len = buf.readUInt32BE(off); const kind = buf.toString('ascii', off + 4, off + 8); const body = buf.subarray(off + 8, off + 8 + len);
    if (kind === 'IHDR') { w = body.readUInt32BE(0); h = body.readUInt32BE(4); depth = body[8]; type = body[9]; interlace = body[12]; }
    else if (kind === 'IDAT') idat.push(body);
    else if (kind === 'IEND') break;
    off += 12 + len;
  }
  if (depth !== 8 || interlace !== 0 || (type !== 2 && type !== 6)) throw new Error(`unsupported PNG (depth ${depth}, type ${type}, interlace ${interlace})`);
  const bpp = type === 6 ? 4 : 3; const stride = w * bpp; const raw = inflateSync(Buffer.concat(idat)); const data = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)]; const src = y * (stride + 1) + 1; const dst = y * stride;
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? data[dst + x - bpp] : 0; const b = y ? data[dst - stride + x] : 0; const c = x >= bpp && y ? data[dst - stride + x - bpp] : 0;
      let v = raw[src + x];
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      data[dst + x] = v & 255;
    }
  }
  return { w, h, bpp, data };
}

/** Share (0..1) of pixels with all three channels >= threshold in the top-left region x region. */
export function blownShare({ w, h, bpp, data }, region = REGION, threshold = THRESHOLD) {
  const rw = Math.ceil(w * region), rh = Math.ceil(h * region); let n = 0;
  for (let y = 0; y < rh; y++) for (let x = 0; x < rw; x++) { const i = (y * w + x) * bpp; if (data[i] >= threshold && data[i + 1] >= threshold && data[i + 2] >= threshold) n++; }
  return n / (rw * rh);
}

function parse(argv) {
  const o = { refs: [], sizes: ['1280x720', '1920x1080'], phases: ['noon', 'golden'], rain: ['clear', 'raw'], season: null, hide: null, vista: 'arrival', out: null, chrome: null, json: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]; const v = () => { if (argv[i + 1] === undefined) throw new Error(`${a} needs a value`); return argv[++i]; };
    if (a === '--ref') o.refs.push(v()); else if (a === '--sizes') o.sizes = v().split(','); else if (a === '--phases') o.phases = v().split(',');
    else if (a === '--rain') o.rain = v().split(','); else if (a === '--season') o.season = v(); else if (a === '--vista') o.vista = v(); else if (a === '--hide') o.hide = v();
    else if (a === '--out') o.out = v(); else if (a === '--chrome') o.chrome = v(); else if (a === '--json') o.json = true;
    else throw new Error(`unexpected argument ${a}`);
  }
  for (const p of o.phases) if (!(p in PHASES)) throw new Error(`phase is noon or golden, not ${p}`);
  for (const r of o.rain) if (r !== 'clear' && r !== 'raw') throw new Error(`rain is clear or raw, not ${r}`);
  if (!o.refs.length) o.refs.push('.');
  return o;
}

async function freePort() {
  const { createServer } = await import('node:net');
  return new Promise((res) => { const s = createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); });
}

async function waitUp(url, ms = 30000) {
  const end = Date.now() + ms;
  while (Date.now() < end) { try { const r = await fetch(url); if (r.ok) return; } catch { /* not yet */ } await new Promise((r) => setTimeout(r, 250)); }
  throw new Error(`vite did not come up at ${url}`);
}

function prepare(ref, n) {
  if (ref === '.') return { dir: REPO, cleanup() {} };
  const dir = join(REPO, '.measure-tmp', String(n));
  rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  const tar = spawnSync('sh', ['-c', `git -C "${REPO}" archive "${ref}" src public index.html | tar -x -C "${dir}"`], { stdio: ['ignore', 'ignore', 'pipe'] });
  if (tar.status !== 0) throw new Error(`git archive ${ref} failed: ${tar.stderr}`);
  mkdirSync(join(dir, 'tools', 'verify'), { recursive: true });
  cpSync(join(REPO, 'tools', 'verify', 'verify-jungle-highlight.html'), join(dir, 'tools', 'verify', 'verify-jungle-highlight.html'));
  return { dir, cleanup() { rmSync(dir, { recursive: true, force: true }); } };
}

/** Measures one ref; returns [{ ref, size, phase, rain, blown }]. */
export async function measureRef(ref, n, o) {
  const prep = prepare(ref, n); const port = await freePort(); const rows = [];
  const vite = spawn(join(REPO, 'node_modules', '.bin', 'vite'), [prep.dir, '--config', join(REPO, 'vite.config.js'), '--host', '127.0.0.1', '--port', String(port), '--strictPort'], { cwd: REPO, stdio: 'ignore' });
  const shots = o.out ?? mkdtempSync(join(tmpdir(), 'measure-blown-'));
  try {
    await waitUp(`http://127.0.0.1:${port}/tools/verify/verify-jungle-highlight.html`);
    for (const size of o.sizes) for (const phase of o.phases) for (const rain of o.rain) {
      const dir = join(shots, `${String(n)}-${size}-${phase}-${rain}`);
      const q = new URLSearchParams({ size, hr: String(PHASES[phase]), rain, ...(o.season ? { season: o.season } : {}), ...(o.hide ? { hide: o.hide } : {}) });
      const args = [join(HERE, 'record-page.mjs'), '--url', `http://127.0.0.1:${port}/tools/verify/verify-jungle-highlight.html?${q}`, '--out', dir, '--shots', o.vista, '--size', size];
      if (o.chrome) args.push('--chrome', o.chrome);
      const r = spawnSync('node', args, { encoding: 'utf8' });
      if (r.status !== 0) throw new Error(`record-page failed for ${ref} ${size} ${phase} ${rain}: ${r.stderr.slice(-600)}`);
      rows.push({ ref, size, phase, rain, blown: blownShare(decodePng(readFileSync(join(dir, `${o.vista}.png`)))) });
    }
  } finally { vite.kill(); prep.cleanup(); if (!o.out) rmSync(shots, { recursive: true, force: true }); }
  return rows;
}

async function main() {
  const o = parse(process.argv.slice(2)); const rows = [];
  for (let n = 0; n < o.refs.length; n++) rows.push(...await measureRef(o.refs[n], n, o));
  rmSync(join(REPO, '.measure-tmp'), { recursive: true, force: true });
  if (o.json) { console.log(JSON.stringify(rows, null, 1)); return; }
  console.log('blown = share of pixels with R,G,B all >= 250 in the top-left 15% x 15%');
  console.log('ref\tsize\tphase\train\tblown%');
  for (const r of rows) console.log(`${r.ref}\t${r.size}\t${r.phase}\t${r.rain}\t${(r.blown * 100).toFixed(2)}`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) main().catch((e) => { console.error(e.message); process.exit(1); });
