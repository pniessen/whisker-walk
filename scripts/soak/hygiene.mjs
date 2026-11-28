// Housekeeping for the overnight soak: disk and log limits, old Chrome profile folders, the heartbeat,
// the night key. No pattern matching on processes anywhere: Chrome is stopped by its process group
// (scripts/soak/chrome.mjs); this file only deletes folders of our own, in our own tmpdir.
import { existsSync, lstatSync, readdirSync, renameSync, rmSync, statSync, statfsSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const MIN_FREE_BYTES = 5 * 1024 ** 3;
export const OUT_CAP_BYTES = 4 * 1024 ** 3;
export const LOG_MAX_BYTES = 50 * 1024 ** 2;
export const LOG_KEEP = 3;
export const END_PNG_DAYS = 3;
export const HEARTBEAT_STALE_MS = 10 * 60e3;

export function freeBytes(path) {
  const s = statfsSync(path);
  return Number(s.bavail) * Number(s.bsize);
}

// The night a moment belongs to: a night starts about 21:30 and ends before 08:30, so shift 12 h back and take the local date.
export function nightKey(now = new Date()) {
  const d = new Date(now.getTime() - 12 * 3600e3);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function dirSize(dir) {
  let n = 0;
  let list = [];
  try { list = readdirSync(dir, { withFileTypes: true }); } catch { return 0; }
  for (const e of list) {
    const p = join(dir, e.name);
    try { n += e.isDirectory() ? dirSize(p) : lstatSync(p).size; } catch { /* gone */ }
  }
  return n;
}

// The run folders in an out dir: { name, dir, crashed, mtime, size }, oldest first (names start with a timestamp).
export function runFolders(out) {
  if (!existsSync(out)) return [];
  const list = [];
  for (const name of readdirSync(out).sort()) {
    const dir = join(out, name);
    try {
      if (!statSync(dir).isDirectory() || !existsSync(join(dir, 'run.json'))) continue;
      list.push({ name, dir, crashed: existsSync(join(dir, 'crash.json')), mtime: statSync(join(dir, 'run.json')).mtimeMs, size: dirSize(dir) });
    } catch { /* gone */ }
  }
  return list;
}

// Keep the out dir under the cap: delete the oldest clean-run folders first, never a folder with a crash.
export function enforceCap(out, capBytes = OUT_CAP_BYTES) {
  const total = dirSize(out);
  const result = { before: total, after: total, deleted: [] };
  if (total <= capBytes) return result;
  let now = total;
  for (const f of runFolders(out)) {
    if (now <= capBytes) break;
    if (f.crashed) continue;
    rmSync(f.dir, { recursive: true, force: true });
    now -= f.size;
    result.deleted.push(f.name);
  }
  result.after = now;
  return result;
}

// end.png of clean runs is dropped once the run is older than `days` nights.
export function dropEndPngs(out, now = Date.now(), days = END_PNG_DAYS) {
  let n = 0;
  for (const f of runFolders(out)) {
    if (f.crashed || now - f.mtime < days * 24 * 3600e3) continue;
    const png = join(f.dir, 'end.png');
    if (existsSync(png)) { try { unlinkSync(png); n += 1; } catch { /* gone */ } }
  }
  return n;
}

// soak-night.log -> .1 -> .2 -> .3 (the oldest goes). Returns true if it rotated.
export function rotateLog(file, maxBytes = LOG_MAX_BYTES, keep = LOG_KEEP) {
  let size = 0;
  try { size = statSync(file).size; } catch { return false; }
  if (size <= maxBytes) return false;
  rmSync(`${file}.${keep}`, { force: true });
  for (let i = keep - 1; i >= 1; i--) if (existsSync(`${file}.${i}`)) renameSync(`${file}.${i}`, `${file}.${i + 1}`);
  renameSync(file, `${file}.1`);
  return true;
}

// Our own Chrome profile folders (soak-chrome-*) in the tmpdir that are older than 24 h. Nothing else is touched.
export function cleanChromeTmp(tmp, now = Date.now(), hours = 24) {
  const removed = [];
  let list = [];
  try { list = readdirSync(tmp); } catch { return removed; }
  for (const name of list) {
    if (!name.startsWith('soak-chrome-')) continue;
    const p = join(tmp, name);
    try {
      const st = lstatSync(p);
      if (!st.isDirectory() || st.isSymbolicLink() || now - st.mtimeMs < hours * 3600e3) continue;
      rmSync(p, { recursive: true, force: true });
      removed.push(name);
    } catch { /* gone */ }
  }
  return removed;
}

// heartbeat.json is rewritten every minute by soak-night. Stale = a running night whose file is older than 10 min
// (and which should still be going: not long past its end).
export function writeHeartbeat(file, data) {
  const tmp = `${file}.tmp`;
  writeFileSync(tmp, `${JSON.stringify({ ...data, ts: new Date().toISOString() })}\n`);
  renameSync(tmp, file);
}

export function heartbeatStale({ hb, mtimeMs, now = Date.now(), maxMs = HEARTBEAT_STALE_MS }) {
  if (!hb) return { stale: false, why: 'no heartbeat yet' };
  if (hb.state !== 'running') return { stale: false, why: `night is ${hb.state}` };
  if (hb.endAt && now > Date.parse(hb.endAt) + 30 * 60e3) return { stale: false, why: 'long past the night end' };
  const age = now - mtimeMs;
  return age > maxMs ? { stale: true, why: `heartbeat is ${Math.round(age / 60e3)} min old` } : { stale: false, why: 'fresh' };
}
