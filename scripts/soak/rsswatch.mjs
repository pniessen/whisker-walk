// 3 GB device emulation, the Node half (soak plan section 2): every 2 s add up the resident memory of Chrome's
// whole process group; above --rss-limit MB, kill the RENDERER child by its PID (the way iOS kills a page that
// grows too big) and say so. Only PIDs that ps lists inside the group Chrome was started in are ever signalled;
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

// ps rows -> { totalMB, rows }: the sum over every row.
export function sumRss(rows) {
  const kb = rows.reduce((n, r) => n + r.rssKB, 0);
  return { totalMB: Math.round((kb / 1024) * 10) / 10, rows: rows.length };
}
// The renderer to kill: the biggest `--type=renderer` row. Never the browser or GPU process (killing those is
// a different fault). null when there is none.
export function pickRenderer(rows) {
  let best = null;
  for (const r of rows) if (typeOf(r.args) === 'renderer' && (!best || r.rssKB > best.rssKB)) best = r;
  return best;
}
export const overLimit = (totalMB, limitMB) => limitMB > 0 && totalMB > limitMB;

// Rows of Chrome's group: `ps -g <pgid>` where that works, else the descendants of the leader.
export async function groupRows(pgid, exec = run) {
  let rows = parsePs(await exec('ps', ['-o', 'pid,ppid,rss,args', '-g', String(pgid)]));
  if (!rows.length) rows = descendants(parsePs(await exec('ps', ['-axo', 'pid,ppid,rss,args'], 8000)), pgid);
  return rows;
}

// opts: { pgid, limitMB, onKill({ pid, totalMB, limitMB, rssMB }), log, exec, kill(pid), intervalMs }
// skip(): true while the harness is busy (a reopen under way, no walk yet), so nothing is killed then.
// Kills at most once per `cooldownMs` (a reopen needs time to settle). start()/stop() return nothing.
export function createRssWatcher({ pgid, limitMB, onKill, skip = () => false, log = () => {}, exec = run, kill = (pid) => process.kill(pid, 'SIGKILL'), intervalMs = RSS_POLL_MS, cooldownMs = 20e3, now = Date.now }) {
  let timer = null; let busy = false; let lastKill = -Infinity; let peakMB = 0; let last = null;
  async function check() {
    if (busy) return;
    busy = true;
    try {
      const rows = await groupRows(pgid, exec);
      const { totalMB } = sumRss(rows);
      last = { totalMB, ...summarizeProcesses(rows) };
      if (totalMB > peakMB) peakMB = totalMB;
      if (overLimit(totalMB, limitMB) && now() - lastKill >= cooldownMs && !skip()) {
        const r = pickRenderer(rows);
        if (r) {
          lastKill = now();
          try { kill(r.pid); } catch (e) { log(`rss watcher: could not stop renderer ${r.pid}: ${e.message}`); }
          log(`rss watcher: group ${totalMB} MB over ${limitMB} MB; stopped renderer pid ${r.pid} (${Math.round(r.rssKB / 1024)} MB)`);
          try { await onKill?.({ pid: r.pid, totalMB, limitMB, rssMB: Math.round(r.rssKB / 1024) }); } catch (e) { log(`rss watcher: ${e.message}`); }
        }
      }
    } finally { busy = false; }
  }
  return {
    start() { if (!timer) timer = setInterval(() => { check().catch(() => {}); }, intervalMs); },
    stop() { if (timer) clearInterval(timer); timer = null; },
    check,
    get peakMB() { return peakMB; },
    get last() { return last; },
  };
}
