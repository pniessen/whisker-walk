// "Needs attention": what on the production line is broken or stuck right now, as a short list for the line page and the terminal panel.
//   problems(input, now)            pure: plain readings in, [{ id, level, site, what, fix, since? }] out, worst first
//   readProblemInputs(env, ctx)     reads the files and processes the rules need (read-only, no ssh)
// Each rule is a failure the runbook (~/tripq-hq/RUNBOOK.md) records: the merge halt, a signed-out machine, a held runner, stranded pull requests.
// Levels: red = work has stopped or will not move until someone acts; amber = degrading or odd; info = worth knowing.
// Only this Mac's queue, the HQ folder, launchd and the GCP mirrors are read. The mini and the cloud are seen through their line snapshot
// (reachable or not, how old the mirror is), not through their own files yet.
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { homedir } from 'node:os';
import { join } from 'node:path';

const MIN = 60000;
export const STUCK_MIN = 45;      // a running job with no session activity for this long is stuck
const RECENT_MS = 6 * 36e5;       // failures older than this are history, not news
const SYNC_STALE_MIN = 30;        // gcp-sync.sh runs every 5 minutes
const AUTH = /OAuth session expired|Credit balance is too low/i;
const KEY = /Invalid API key/i;
const KILLED = new Set(['130', '137', '143']); // stopped by hand or a signal: not a failure of the job
const SITE = { laptop: 'Laptop', mini: 'Mac mini', gcp: 'Google cloud', cloud: 'Claude cloud' };
const LEVEL = { red: 0, amber: 1, info: 2 };

const names = (list, n = 4) => list.slice(0, n).join(', ') + (list.length > n ? ` +${list.length - n} more` : '');
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** An agent folder's facts to "did it fail": non-zero exit that was not a kill. */
const failedJob = (a) => a.exited && a.exitCode != null && String(a.exitCode) !== '0' && !KILLED.has(String(a.exitCode));

/**
 * @param {{
 *   laptop?: { runnerAlive?: boolean|null, stop?: number|null, hold?: number|null },
 *   hq?: { mergeHalt?: number|null, heldPrs?: number[], gcpStopped?: boolean },
 *   services?: Record<string, number|null>|null,
 *   sites?: { name: string, agents: { name: string, alive?: boolean, exited?: boolean, exitCode?: string|null, startedMs?: number, finishedMs?: number, activityMs?: number|null, error?: string }[] }[],
 *   macs?: { machine: string, source?: string, syncAgeMin?: number }[],
 *   prs?: { number: number, state: string }[], prsUnknown?: boolean, done?: number[],
 * }} inp  mtimes are ms since 1970; `services` maps a launchd label's last part to its pid (null: loaded but not running; absent: not loaded; the whole value null: unknown)
 */
export function problems(inp, now = Date.now()) {
  const out = [];
  const add = (level, id, site, what, fix, since) => out.push({ id, level, site, what, fix, ...(since ? { since: new Date(since).toISOString() } : {}) });
  const hq = inp.hq || {}, laptop = inp.laptop || {}, svc = inp.services;
  const up = (n) => (svc ? (svc[n] ? 'up' : 'down') : 'unknown'); // absent and null both mean "not running"

  // Merge line: the daemon halts itself on a red deploy and stays down until the halt file goes; say that, not "daemon down".
  if (hq.mergeHalt) add('red', 'merge-halt', 'Merge line', 'The merge daemon stopped itself after a red deploy, so nothing merges until it is cleared.', 'Revert the red deploy (or rerun it if it was flaky), then: rm ~/tripq-hq/merge-queue.halt and launchctl kickstart gui/$(id -u)/org.whiskerwalk.merge-daemon', hq.mergeHalt);
  else if (up('merge-daemon') === 'down') add('red', 'merge-down', 'Merge line', 'The merge daemon is not running, so green pull requests are not being merged.', 'launchctl kickstart gui/$(id -u)/org.whiskerwalk.merge-daemon (check for ~/tripq-hq/merge-queue.halt first)');
  if (up('intake') === 'down') add('red', 'intake-down', 'Merge line', 'The pull request intake is not running, so green pull requests are not queued and conflicts are not repaired.', 'launchctl kickstart gui/$(id -u)/org.whiskerwalk.intake');

  // This Mac's runner: a STOP file is deliberate, a dead runner is not.
  if (laptop.stop) add('amber', 'runner-stop', 'Laptop', 'The runner has a STOP file, so no new jobs start here.', 'rm ~/tripq-laptop/STOP, then launchctl kickstart -k gui/$(id -u)/org.whiskerwalk.runner', laptop.stop);
  else if (laptop.runnerAlive === false || up('runner') === 'down') add('red', 'runner-down', 'Laptop', 'The runner is not running, so no new jobs start here.', 'launchctl kickstart -k gui/$(id -u)/org.whiskerwalk.runner (builders keep running through a restart)');
  if (laptop.hold) add('amber', 'runner-hold', 'Laptop', 'The runner is holding new starts because load or memory was too high.', 'It releases itself when load per core drops under 3. If it does not, look at node scripts/macs.mjs --once and the newest rows of ~/tripq-laptop/out/load.csv.', laptop.hold);

  // Job failures and stuck jobs, per site.
  for (const s of inp.sites || []) {
    const failed = s.agents.filter((a) => failedJob(a) && a.finishedMs && now - a.finishedMs < RECENT_MS);
    const auth = failed.filter((a) => AUTH.test(a.error || '')), key = failed.filter((a) => KEY.test(a.error || '') && !AUTH.test(a.error || ''));
    const rest = failed.filter((a) => !auth.includes(a) && !key.includes(a));
    const latest = (l) => Math.max(...l.map((a) => a.finishedMs));
    if (auth.length) add('red', `auth-${s.name}`, s.name, `${plural(auth.length, 'job')} failed at once with a sign-in or credit error (${names(auth.map((a) => a.name))}). Every job started after that will fail the same way.`, 'Sign the machine back in: env -u ANTHROPIC_API_KEY -u ANTHROPIC_BASE_URL claude, then /login (on a VM, over ssh). Then requeue the failed jobs and remove the HOLD file. Never copy credentials between machines.', latest(auth));
    if (key.length) add('amber', `key-${s.name}`, s.name, `${plural(key.length, 'job')} got 401 "Invalid API key" from the local model (${names(key.map((a) => a.name))}).`, 'Check the Strata API key: the keychain item strata-api-key must match the key set in Strata.', latest(key));
    if (rest.length >= 3) add('amber', `failed-${s.name}`, s.name, `${plural(rest.length, 'job')} failed in the last 6 hours (${names(rest.map((a) => a.name))}).`, 'Read the reports (result.json or out.log in the job folder). A failed Haiku job is retried once on Haiku and once on Sonnet by itself.', latest(rest));
    const stuck = s.agents.filter((a) => a.alive && !a.exited && a.activityMs != null && a.startedMs != null && now - a.startedMs > STUCK_MIN * MIN && now - a.activityMs > STUCK_MIN * MIN);
    for (const a of stuck.slice(0, 5)) add('amber', `stuck-${s.name}-${a.name}`, s.name, `${a.name} has shown no activity for ${Math.round((now - a.activityMs) / MIN)} minutes.`, 'Look at its session and worktree. If it is hung, end the pid in its agent folder (never kill by name); the runner then lets the job be requeued.', a.activityMs);
  }

  // Pull requests: held ones are on purpose (info); done-but-open ones are stranded.
  if ((hq.heldPrs || []).length) add('info', 'held', 'Merge line', `${plural(hq.heldPrs.length, 'pull request')} held out of the merge line (${names(hq.heldPrs.map((n) => `#${n}`), 6)}).`, 'Fix or replace them, then remove them from ~/tripq-hq/intake-hold.txt.');
  if (!inp.prsUnknown) {
    const open = new Map((inp.prs || []).map((p) => [p.number, p]));
    const stranded = (inp.done || []).filter((n) => ['green', 'queued'].includes(open.get(n)?.state));
    if (stranded.length) add('amber', 'stranded', 'Merge line', `${plural(stranded.length, 'pull request')} marked done in the merge queue but still open and green (${names(stranded.map((n) => `#${n}`), 6)}).`, 'Remove them from merge-queue.done in the queue folder so the daemon picks them up again.');
  }

  // Sites seen only through their snapshot.
  for (const m of inp.macs || []) {
    const name = SITE[m.machine] || m.machine;
    if (m.source === 'unreachable') add('amber', `unreachable-${m.machine}`, name, `${name} cannot be reached, so its queue and jobs are not shown.`, 'Check the network (Tailscale, Wi-Fi) and try: ssh Peters-Mac-mini.local');
    else if (m.syncAgeMin > SYNC_STALE_MIN && !hq.gcpStopped) add('amber', `stale-${m.machine}`, name, `${name} last synced ${m.syncAgeMin} minutes ago.`, 'gcp-sync.sh runs every 5 minutes from the intake loop: check the intake service and that the VMs are running.');
  }
  return out.sort((a, b) => LEVEL[a.level] - LEVEL[b.level]);
}

// ---- readers: everything below touches the machine ----------------------------------------------------------------------------

const read = (f) => { try { return readFileSync(f, 'utf8'); } catch { return ''; } };
const mtime = (f) => { try { return statSync(f).mtimeMs; } catch { return null; } };
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
const sh = (cmd, args) => { try { return execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 10000 }); } catch { return null; } };

/** launchd labels org.whiskerwalk.X to X: pid, or null when loaded but not running. null overall when launchctl is not there. */
export function parseLaunchctl(text) {
  if (text == null) return null;
  const out = {};
  for (const l of text.split('\n')) { const m = /^(\S+)\s+(-?\d+)\s+org\.whiskerwalk\.(\S+)$/.exec(l.trim()); if (m) out[m[3]] = m[1] === '-' ? null : +m[1]; }
  return out;
}

/** Newest session file of a job's worktree: Claude Code keeps it under ~/.claude/projects/<worktree path with / and . as ->. */
function sessionActivity(worktree, claudeDir) {
  if (!worktree) return null;
  const dir = join(claudeDir, worktree.replace(/[/.]/g, '-'));
  let newest = null;
  try { for (const f of readdirSync(dir)) if (f.endsWith('.jsonl')) newest = Math.max(newest ?? 0, mtime(join(dir, f)) ?? 0); } catch { return null; }
  return newest;
}

/** The job folders of one site (agents/NAME/{pid,exit,result.json,worktree}). live: its pids belong to this machine. Old finished jobs are skipped unread. */
export function scanAgents(dir, { live, now, claudeDir }) {
  let list = [];
  try { list = readdirSync(dir); } catch { return []; }
  const out = [];
  for (const name of list) {
    const d = join(dir, name), pidT = mtime(join(d, 'pid')), exitT = mtime(join(d, 'exit'));
    if (pidT == null && exitT == null) continue;
    if (exitT != null && now - exitT > RECENT_MS) continue;
    const a = { name, startedMs: pidT ?? undefined, exited: exitT != null };
    if (exitT != null) {
      a.exitCode = read(join(d, 'exit')).trim() || null; a.finishedMs = exitT;
      if (a.exitCode !== '0') {
        try { const r = JSON.parse(read(join(d, 'result.json'))); a.error = r.is_error ? String(r.result || '').slice(0, 300) : ''; } catch { a.error = read(join(d, 'out.log')).slice(-300); }
      }
    } else if (live) {
      a.alive = alive(parseInt(read(join(d, 'pid')), 10));
      if (a.alive) a.activityMs = sessionActivity(read(join(d, 'worktree')).trim(), claudeDir);
    }
    out.push(a);
  }
  return out;
}

/** `ctx` carries what line.mjs already gathered: { macs, prs, done, unknown, now, services? } (services only for tests). */
export function readProblemInputs(env, ctx) {
  const HOME = homedir(), now = ctx.now ?? Date.now();
  const dir = env.TRIPQ_DIR || join(HOME, 'tripq-laptop'), agents = env.TRIPQ_AGENTS || join(HOME, 'agents-laptop');
  const hqDir = env.LINE_HQ_DIR || join(HOME, 'tripq-hq'), claudeDir = env.LINE_CLAUDE_DIR || join(HOME, '.claude', 'projects');
  const pid = parseInt(read(join(dir, 'runner.pid')), 10);
  const sites = [{ name: 'Laptop', agents: scanAgents(agents, { live: true, now, claudeDir }) }];
  for (const [i, g] of [['1', 'tripq-gcp'], ['2', 'tripq-gcp2'], ['3', 'tripq-gcp3']]) {
    const base = env.LINE_GCP_ROOT ? join(env.LINE_GCP_ROOT, g) : join(HOME, g);
    if (existsSync(join(base, 'agents'))) sites.push({ name: `GCP VM ${i}`, agents: scanAgents(join(base, 'agents'), { live: false, now, claudeDir }) });
  }
  const held = read(join(hqDir, 'intake-hold.txt')).match(/\d+/g) || [];
  let gcpStopped = false;
  try { gcpStopped = readdirSync(hqDir).some((f) => /^gcp\.(stopped|paused)/.test(f)); } catch { /* no HQ folder */ }
  return {
    laptop: { runnerAlive: Number.isFinite(pid) ? alive(pid) : null, stop: mtime(join(dir, 'STOP')), hold: mtime(join(dir, 'HOLD')) },
    hq: { mergeHalt: mtime(join(hqDir, 'merge-queue.halt')), heldPrs: [...new Set(held.map(Number))], gcpStopped },
    services: ctx.services !== undefined ? ctx.services : parseLaunchctl(sh('launchctl', ['list'])),
    sites, macs: ctx.macs, prs: ctx.prs, prsUnknown: ctx.unknown, done: ctx.done,
  };
}
