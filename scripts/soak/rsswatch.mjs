// 3 GB device emulation, the Node half (soak plan section 2): every 2 s measure the resident memory of the PAGE'S
// RENDERER process (the biggest `--type=renderer` process of Chrome's group; on macOS that is
// "Google Chrome Helper (Renderer)", whose args carry --type=renderer too); above --rss-limit MB, kill that renderer
// by its PID (the way iOS kills a web-content process that grows too big) and say so.
// Why the renderer alone: iOS judges (jetsam) the web-content process, not the browser or the GPU. A headed desktop
// Chrome holds about 2 GB across browser + GPU + utility processes before the game even starts, so a whole-group sum
// killed every healthy page (2026-11-28, Dell). The default 1200 MB for ipad7 is a stand-in for the iPad 7th gen
// (A10, 3 GB) web-content limit. The GPU process RSS is reported as its own figure and never compared with the limit.
// The page's renderer is the largest one: extension renderers (--extension-process) are ignored, and the other
// renderers (about:blank tabs, a devtools frame) are a few tens of MB. Only PIDs that ps lists inside the group Chrome was started in are ever signalled;
// there is no name matching and no pkill anywhere.
import { execFile } from 'node:child_process';
import { descendants, parsePs, summarizeProcesses } from './sampler.mjs';

const run = (cmd, args, timeout = 5000) => new Promise((res) => {
  execFile(cmd, args, { timeout, maxBuffer: 8 * 1024 * 1024 }, (err, stdout) => res(err ? null : String(stdout)));
});

export const DEFAULT_RSS_LIMIT_MB = Object.freeze({ ipad7: 1200 });
export const RSS_POLL_MS = 2000;

// --rss-limit resolved: an explicit number wins (0 = off), else the profile's default, else off.
export function resolveRssLimit(explicit, profile) {
  if (explicit !== null && explicit !== undefined) return explicit;
  return DEFAULT_RSS_LIMIT_MB[profile] ?? 0;
}

const typeOf = (args) => { const m = /--type=([\w-]+)/.exec(args); return m ? m[1] : 'browser'; };

const mb = (kb) => Math.round((kb / 1024) * 10) / 10;
// The renderer(s) a page can live in: --type=renderer, not an extension process.
export const isPageRenderer = (r) => typeOf(r.args) === 'renderer' && !/--extension-process/.test(r.args);
// ps rows -> { rendererMB, rendererPid, rendererCount, gpuMB, totalMB }. rendererMB is the LARGEST page renderer
// (not the sum); gpuMB the sum of the GPU processes; totalMB the whole group, for information only.
export function measureRss(rows) {
  const r = pickRenderer(rows);
  const gpu = rows.filter((x) => typeOf(x.args) === 'gpu-process').reduce((n, x) => n + x.rssKB, 0);
  return { rendererMB: r ? mb(r.rssKB) : 0, rendererPid: r ? r.pid : null, rendererCount: rows.filter(isPageRenderer).length, gpuMB: mb(gpu), totalMB: sumRss(rows).totalMB };
}
// ps rows -> { totalMB, rows }: the sum over every row.
export function sumRss(rows) {
  const kb = rows.reduce((n, r) => n + r.rssKB, 0);
  return { totalMB: Math.round((kb / 1024) * 10) / 10, rows: rows.length };
}
// The renderer to measure and kill: the biggest page `--type=renderer` row. Never the browser or GPU process
// (killing those is a different fault). null when there is none.
export function pickRenderer(rows) {
  let best = null;
  for (const r of rows) if (isPageRenderer(r) && (!best || r.rssKB > best.rssKB)) best = r;
  return best;
}
export const overLimit = (totalMB, limitMB) => limitMB > 0 && totalMB > limitMB;

// Rows of Chrome's group: `ps -g <pgid>` where that works, else the descendants of the leader.
export async function groupRows(pgid, exec = run) {
  let rows = parsePs(await exec('ps', ['-o', 'pid,ppid,rss,args', '-g', String(pgid)]));
  if (!rows.length) rows = descendants(parsePs(await exec('ps', ['-axo', 'pid,ppid,rss,args'], 8000)), pgid);
  return rows;
}

// opts: { pgid, limitMB, onKill({ pid, rendererMB, gpuMB, totalMB, limitMB, rssMB }), log, exec, kill(pid), intervalMs }
// skip(): true while the harness is busy (a reopen under way, no walk yet), so nothing is killed then.
// Kills at most once per `cooldownMs` (a reopen needs time to settle). start()/stop() return nothing.
export function createRssWatcher({ pgid, limitMB, onKill, skip = () => false, log = () => {}, exec = run, kill = (pid) => process.kill(pid, 'SIGKILL'), intervalMs = RSS_POLL_MS, cooldownMs = 20e3, now = Date.now }) {
  let timer = null; let busy = false; let lastKill = -Infinity; let peakMB = 0; let gpuPeakMB = 0; let last = null;
  async function check() {
    if (busy) return;
    busy = true;
    try {
      const rows = await groupRows(pgid, exec);
      const m = measureRss(rows);
      const { rendererMB, gpuMB, totalMB } = m;
      last = { ...m, ...summarizeProcesses(rows) };
      if (rendererMB > peakMB) peakMB = rendererMB;
      if (gpuMB > gpuPeakMB) gpuPeakMB = gpuMB;
      if (overLimit(rendererMB, limitMB) && now() - lastKill >= cooldownMs && !skip()) {
        const r = pickRenderer(rows);
        if (r) {
          lastKill = now();
          try { kill(r.pid); } catch (e) { log(`rss watcher: could not stop renderer ${r.pid}: ${e.message}`); }
          log(`rss watcher: renderer ${rendererMB} MB over ${limitMB} MB (gpu ${gpuMB} MB, group ${totalMB} MB, for information); stopped renderer pid ${r.pid}`);
          try { await onKill?.({ pid: r.pid, rendererMB, gpuMB, totalMB, limitMB, rssMB: Math.round(rendererMB) }); } catch (e) { log(`rss watcher: ${e.message}`); }
        }
      }
    } finally { busy = false; }
  }
  return {
    start() { if (!timer) timer = setInterval(() => { check().catch(() => {}); }, intervalMs); },
    stop() { if (timer) clearInterval(timer); timer = null; },
    check,
    get peakMB() { return peakMB; },
    get gpuPeakMB() { return gpuPeakMB; },
    get last() { return last; },
  };
}
