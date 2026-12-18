// The production line: backlog by department, the next jobs per Mac, what is running, and the open pull requests.
//   node scripts/ops/line.mjs           prints the panel and writes line-all.json and line.html
//   node scripts/ops/line.mjs --watch   refreshes every 60 s
//   node scripts/ops/line.mjs --json    writes the files only
// It only reads. Env: TRIPQ_DIR (this Mac's queue folder, default ~/tripq-laptop), TRIPQ_AGENTS (default ~/agents-laptop),
// WW_BUILD_BOX (the mini, as in scripts/mini-agent.sh), WW_BOX_TRIPQ / WW_BOX_AGENTS (folders on the mini, default ~/tripq, ~/agents),
// LINE_SCRATCH (folder with lanes.md, merge-queue.txt, merge-queue.done, merge-chain.log; default TRIPQ_DIR).
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { homedir, cpus } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { siteData } from './linesites.mjs';
import { problems, readProblemInputs } from './problems.mjs';

const HOME = homedir();
const REPO = join(fileURLToPath(import.meta.url), '../../..');

/** Lane tag or name to department (owner, 2026-12-08). */
const LANE_DEPT = [
  [/swift/i, 'Swift'],
  [/code health|code review|long function|noimplicitany|start-up|test diet|file size/i, 'Engineering'],
  [/world plan|future world/i, 'R&D'],
  [/clarity|cues?|phone|cat motion|beauty|people|accessor|holiday/i, 'Core'],
];
export const laneDept = (name) => { for (const [re, d] of LANE_DEPT) if (re.test(name)) return d; return 'Core'; };

/** jobs.txt: `NAME FROM AFTER` per line, # comments skipped. */
export function parseJobs(text) {
  const out = [];
  for (const raw of String(text || '').split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const [name, from = 'main', after = '-'] = line.split(/\s+/);
    out.push({ name, lane: '', from, after });
  }
  return out;
}

/** lanes.md: `L1 CLARITY (tag "x"): ...`, `E3 BEAUTY PASS, PEOPLE ...`, and the "never start these" list as held. */
export function parseLanes(text) {
  const lanes = [];
  let held = '';
  const lines = String(text || '').split('\n');
  for (let i = 0; i < lines.length; i++) {
    const m = /^\s*([LE]\d+)\s+(?:\[weight[^\]]*\]\s+)?([A-Z][A-Z0-9 ,+&/-]*?)(?:\s*\(|:|\s*=|\s*$)/.exec(lines[i]);
    if (m) {
      const tag = /tags? "([^"]+)"/.exec(lines[i]);
      lanes.push({ id: m[1], name: m[2].trim(), tag: tag ? tag[1] : '', dept: laneDept(m[2] + ' ' + (tag ? tag[1] : '')), text: lines[i].replace(/^\S+\s+/, '').slice(0, 220) });
    } else if (/never start these/i.test(lines[i])) held = lines.slice(i).join(' ').replace(/\s+/g, ' ').replace(/^.*?never start these[^:]*:\s*/i, '');
  }
  return { lanes, held: held.split(/,\s*|;\s*/).map((s) => s.trim()).filter(Boolean) };
}

/** BACKLOG.md: `## N. Department` sections with Now/Next/Waiting/Later lists. */
export function parseBacklog(md) {
  const depts = [];
  let cur = null, bucket = 'Now';
  for (const raw of String(md || '').split('\n')) {
    const h = /^##\s+(?:\d+b?\.\s+)?(.+?)\s*(?:\(.*)?$/.exec(raw);
    if (h && !raw.startsWith('###')) { cur = { name: h[1].trim(), items: [] }; depts.push(cur); bucket = 'Now'; continue; }
    if (!cur) continue;
    const b = /^(Now|Next|Waiting|Later)\b[^:]*:\s*(.*)$/.exec(raw);
    if (b) { bucket = b[1]; if (b[2].trim()) cur.items.push({ bucket, text: b[2].trim().slice(0, 240) }); continue; }
    const li = /^-\s+(.*)$/.exec(raw);
    if (li) cur.items.push({ bucket, text: li[1].trim().slice(0, 240) });
  }
  // Skip the capacity and organisation preamble: only sections with a department name count.
  return depts.filter((d) => !/^capacity/i.test(d.name));
}

/** Short department name from a backlog heading. */
export function deptKey(name) {
  if (/^core/i.test(name)) return 'Core';
  if (/^family/i.test(name)) return 'Family';
  if (/^board/i.test(name)) return 'Board';
  if (/^android/i.test(name)) return 'Android';
  if (/^swift/i.test(name)) return 'Swift';
  if (/^engineering/i.test(name)) return 'Engineering';
  if (/^legal/i.test(name)) return 'Legal';
  if (/^r&d/i.test(name)) return 'R&D';
  return name;
}

/** One chip per open pull request: green (checks passed), queued (green and in the merge queue), running, red, owner (waits on pictures), held. */
export function classifyPr(pr, queue = []) {
  const checks = pr.statusCheckRollup || [];
  const bad = (c) => ['FAILURE', 'TIMED_OUT', 'CANCELLED', 'ACTION_REQUIRED', 'ERROR'].includes(c.conclusion || c.state);
  const done = (c) => (c.status ? c.status === 'COMPLETED' : c.state !== 'PENDING' && c.state !== 'EXPECTED');
  const labels = (pr.labels || []).map((l) => String(l.name || l).toLowerCase());
  let state = 'running', why = 'checks running';
  if (pr.isDraft || labels.includes('hold') || labels.includes('held')) { state = 'held'; why = pr.isDraft ? 'draft' : 'held'; }
  else if (labels.some((l) => /picture|owner/.test(l)) || /pictures?\b.*\bowner|owner.*pictures?/i.test(pr.title || '')) { state = 'owner'; why = 'waiting on owner pictures'; }
  else if (pr.mergeStateStatus === 'DIRTY' || pr.mergeable === 'CONFLICTING') { state = 'conflict'; why = 'conflicts'; }
  else if (checks.some(bad)) { state = 'red'; why = 'a check failed'; }
  else if (checks.length && checks.every(done)) { state = queue.includes(pr.number) ? 'queued' : 'green'; why = state === 'queued' ? 'green and in the merge queue' : 'green, not queued'; }
  return { number: pr.number, title: pr.title, branch: pr.headRefName, state, why };
}

/** merge-chain.log lines that say something merged, newest last. */
export function lastMerges(log, n = 5) {
  return String(log || '').split('\n').filter((l) => /\bmerged\b|== train/i.test(l)).slice(-n);
}

/** Merges per hour over the last 24 h from "HH:MM #N merged as ..." lines (no dates: a clock that goes backwards is a new day). */
export function mergeRate(log) {
  let day = 0, prev = -1;
  const at = [];
  for (const l of String(log || '').split('\n')) {
    const m = /^(\d\d):(\d\d)\s/.exec(l);
    if (!m) continue;
    const t = +m[1] * 60 + +m[2];
    if (prev >= 0 && t < prev - 5) day++;
    prev = t;
    if (/#\d+ merged as /.test(l)) at.push(day * 1440 + t);
  }
  if (!at.length) return { merged24h: 0, perHour: 0 };
  const end = at[at.length - 1], recent = at.filter((x) => x > end - 1440), span = Math.min(24, Math.max(1, (end - recent[0]) / 60));
  return { merged24h: recent.length, perHour: Math.round((recent.length / span) * 10) / 10 };
}

/** Rows of a header-first CSV as objects (no quoted commas in these files). */
export function parseCsv(text) {
  const [head, ...rows] = String(text || '').trim().split('\n');
  if (!head) return [];
  const keys = head.split(',');
  return rows.filter(Boolean).map((r) => { const v = r.split(','); return Object.fromEntries(keys.map((k, i) => [k, v[i] ?? ''])); });
}

/**
 * One Mac's hardware figures over a window ending at `now` (ms).
 * available = capacity unit-minutes from load.csv (each row holds until the next, at most 10 min); used = the same with units in use;
 * merged = weight x minutes of jobs that finished in the window and whose PR merged (blank weight counts 2).
 * loadRows' `load` is the machine's 5-min load; `cores` turns it into load per core.
 */
export function utilization(roster, loadRows, mergedPrs, now, windowMs, cores) {
  const from = now - windowMs;
  let avail = 0, used = 0, hot = 0, span = 0;
  const rows = loadRows.map((r) => ({ t: new Date(String(r.time).replace(' ', 'T')).getTime(), cap: +r.capacity || 0, used: +r.used || 0, load: +r.load || 0 })).filter((r) => Number.isFinite(r.t)).sort((a, b) => a.t - b.t);
  rows.forEach((r, i) => {
    const end = Math.min(i + 1 < rows.length ? rows[i + 1].t : now, r.t + 10 * 60000, now), a = Math.max(r.t, from);
    if (end <= a) return;
    const min = (end - a) / 60000;
    avail += r.cap * min; used += r.used * min; span += min;
    if (cores && r.load / cores > 1) hot += min;
  });
  // Only jobs finished while the load log was running count, or the ratio compares unlike periods.
  const since = Math.max(from, rows.length ? rows[0].t : now);
  let merged = 0;
  for (const j of roster) {
    const fin = Date.parse(j.finished);
    if (!(fin > since && fin <= now) || !mergedPrs.has(String(j.pr))) continue;
    merged += (+j.weight || 2) * (+j.minutes || 0);
  }
  return { availableUM: Math.round(avail), usedUM: Math.round(used), mergedUM: Math.round(merged), hotMin: Math.round(hot), spanMin: Math.round(span) };
}

const ratio = (a, b) => (b > 0 ? Math.round((a / b) * 1000) / 10 : null);
/** Percentages from the unit-minute sums (also used to combine Macs by adding their sums). */
export function hardware(sum) {
  return { ...sum, utilization: ratio(sum.mergedUM, sum.availableUM), busy: ratio(sum.usedUM, sum.availableUM), yield: ratio(sum.mergedUM, sum.usedUM), hotPct: ratio(sum.hotMin, sum.spanMin) };
}
export function hardwareAll(perMac, now, cores, mergedPrs, extra = {}) {
  const out = {};
  for (const [label, ms] of [['24h', 864e5], ['7d', 6048e5]]) {
    const sums = perMac.map((m, i) => utilization(m.roster, m.load, mergedPrs, now, ms, cores[i]));
    const total = sums.reduce((a, x) => Object.fromEntries(Object.keys(x).map((k) => [k, a[k] + x[k]])), { availableUM: 0, usedUM: 0, mergedUM: 0, hotMin: 0, spanMin: 0 });
    out[label] = { laptop: hardware(sums[0]), mini: hardware(sums[1]), combined: hardware(total) };
    const all = { ...total };
    for (const [site, sum] of Object.entries(extra[label] || {})) { out[label][site] = hardware(sum); for (const k of Object.keys(all)) all[k] += sum[k]; }
    out[label].combined = hardware(all);
  }
  return out;
}

/** Merged pull request numbers, cached in the scratch folder so a gh hiccup does not blank the figures. */
function mergedPrs(scratch) {
  const f = join(scratch, 'line-merged.json');
  const fresh = sh('gh', ['pr', 'list', '--state', 'merged', '--limit', '400', '--json', 'number,mergedAt,title'], { cwd: REPO });
  let list = [];
  try { list = JSON.parse(fresh); if (list.length) writeFileSync(f, JSON.stringify(list)); } catch { /* use the cache */ }
  if (!list.length) { try { list = JSON.parse(read(f)); } catch { list = []; } }
  if (list.length && typeof list[0] === 'number') list = list.map((number) => ({ number }));
  return new Map(list.map((p) => [String(p.number), p]));
}

/** Pull request numbers cancelled by a later Revert PR (named by number or by the reverted title). */
export function revertedPrs(merged) {
  const all = [...merged.values()], out = new Set();
  for (const r of all.filter((p) => /^revert\b/i.test(p.title || ''))) {
    for (const m of (r.title || '').matchAll(/#(\d+)/g)) out.add(m[1]);
    const quoted = /^revert\s+"(.+)"/i.exec(r.title || '');
    if (quoted) for (const p of all) if (p.title === quoted[1] && Date.parse(p.mergedAt) <= Date.parse(r.mergedAt)) out.add(String(p.number));
  }
  return out;
}

/** Deploys that went red, from merge-chain.log lines like "gate: deploy of <sha> red". A merged PR whose sha is named there does not count as shipped. */
export function redDeploys(log) {
  const shas = [];
  for (const l of String(log || '').split('\n')) { const m = /deploy of (\w+) (?:red|failed)/i.exec(l); if (m) shas.push(m[1]); }
  return shas;
}

/** Shipped work: sum of weights (blank counts 2) of jobs whose PR merged in the window, was not reverted and whose deploy was not red. */
export function shipped(rosters, merged, now, chain = '') {
  const reverted = revertedPrs(merged), red = redDeploys(chain), weightByPr = new Map();
  for (const j of rosters.flat()) if (j.pr) weightByPr.set(String(j.pr), (weightByPr.get(String(j.pr)) || 0) + (+j.weight || 2));
  const mergedAs = new Map();
  for (const l of String(chain).split('\n')) { const m = /#(\d+) merged as (\w+)/.exec(l); if (m) mergedAs.set(m[1], m[2]); }
  const days = Array(7).fill(0);
  let shipped24h = 0, merged24h = 0;
  for (const [n, p] of merged) {
    const age = now - Date.parse(p.mergedAt);
    if (!(age >= 0 && age < 7 * 864e5) || /^revert\b/i.test(p.title || '')) continue;
    if (age < 864e5) merged24h++;
    const sha = mergedAs.get(n), w = weightByPr.get(n);
    if (!w || reverted.has(n) || (sha && red.some((r) => sha.startsWith(r) || r.startsWith(sha)))) continue;
    days[6 - Math.floor(age / 864e5)] += w;
    if (age < 864e5) shipped24h += w;
  }
  return { shipped24h, merged24h, shippedDaily: days };
}

/** One CSV line split on commas outside double quotes. */
const splitCsv = (l) => { const o = []; let c = '', q = false; for (const ch of l) { if (ch === '"') q = !q; else if (ch === ',' && !q) { o.push(c); c = ''; } else c += ch; } o.push(c); return o; };

/** Owner nudges: counts in the last 24 h and 7 days and the latest row (time, what he pointed at, what HQ should have caught). */
export function nudges(csv, now) {
  const rows = String(csv || '').trim().split('\n').slice(1).filter(Boolean).map(splitCsv).map(([time, what, should]) => ({ t: Date.parse(String(time).replace(' ', 'T')), time, what, should })).filter((r) => Number.isFinite(r.t)).sort((a, b) => a.t - b.t);
  const within = (ms) => rows.filter((r) => now - r.t < ms).length;
  const last = rows[rows.length - 1];
  return { nudges24h: within(864e5), nudges7d: within(6048e5), lastNudge: last ? { time: last.time, what: last.what, should: last.should } : null };
}

function hardwareFiles(dir) {
  const t = process.env.WW_BOX_TRIPQ || '~/tripq', host = process.env.WW_BUILD_BOX || 'Peters-Mac-mini.local';
  const ssh = (f) => sh('ssh', ['-o', 'ConnectTimeout=5', '-o', 'BatchMode=yes', host, `cat ${t}/out/${f}`]);
  return [
    { roster: parseCsv(read(join(dir, 'out/roster.csv'))), load: parseCsv(read(join(dir, 'out/load.csv'))) },
    { roster: parseCsv(ssh('roster.csv')), load: parseCsv(ssh('load.csv')) },
  ];
}

/** Flow: jobs finished per hour (all Macs, from each roster) against merges per hour. */
export function flow(macs, merges) {
  const r = macs.map((m) => m.roster).filter(Boolean);
  const finishedPerHour = r.length ? Math.round(r.reduce((a, x) => a + (x.finishedPerHour || 0), 0) * 10) / 10 : null;
  const medians = {};
  for (const x of r) for (const [k, v] of Object.entries(x.medianMinutesByLane || {})) medians[k] = v;
  const last24h = r.length ? { started: 0, finished: 0, failed: 0 } : null;
  for (const x of r) for (const k of ['started', 'finished', 'failed']) last24h[k] += x.last24h?.[k] || 0;
  return { finishedPerHour, medians, last24h, mergedPerHour: merges.perHour, merged24h: merges.merged24h, waiting: merges.waiting, outrunsMerging: finishedPerHour != null && finishedPerHour > merges.perHour };
}

const num = (t) => String(t || '').split('\n').map((l) => parseInt(l, 10)).filter(Number.isFinite);
const read = (f) => { try { return readFileSync(f, 'utf8'); } catch { return ''; } };
const sh = (cmd, args, opts = {}) => { try { return execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 25000, maxBuffer: 16e6, ...opts }); } catch { return ''; } };

/** This Mac's snapshot: line.json if there, else the queue files. */
function localSnapshot(machine, dir, agents) {
  const f = join(dir, 'line.json');
  if (existsSync(f)) { try { return { ...JSON.parse(read(f)), machine, source: 'line.json' }; } catch { /* fall through */ } }
  return fromFiles(machine, read(join(dir, 'queue.env')), parseJobs(read(join(dir, 'jobs.txt'))), listAgents(agents));
}

function listAgents(dir) {
  let names = [];
  try { names = readdirSync(dir); } catch { return []; }
  const out = [];
  for (const n of names) {
    const pidf = join(dir, n, 'pid');
    if (!existsSync(pidf)) continue;
    const pid = parseInt(read(pidf), 10);
    let alive = false;
    try { process.kill(pid, 0); alive = true; } catch { /* gone */ }
    out.push({ name: n, started: statSync(pidf).mtimeMs, alive, exited: existsSync(join(dir, n, 'exit')) });
  }
  return out;
}

export function fromFiles(machine, env, jobs, agents, now = Date.now()) {
  const cap = /MAXRUN=(\d+)/.exec(env || '');
  const running = agents.filter((a) => a.alive && !a.exited).map((a) => ({ name: a.name, lane: '', started: new Date(a.started).toISOString(), minutes: Math.round((now - a.started) / 60000) }));
  return { machine, cap: cap ? +cap[1] : null, running, queued: jobs, lastRefill: null, source: 'files' };
}

/** The mini: line.json over ssh, else one remote listing of the same files. */
function miniSnapshot() {
  const host = process.env.WW_BUILD_BOX || 'Peters-Mac-mini.local';
  const t = process.env.WW_BOX_TRIPQ || '~/tripq', a = process.env.WW_BOX_AGENTS || '~/agents';
  const ssh = (cmd) => sh('ssh', ['-o', 'ConnectTimeout=5', '-o', 'BatchMode=yes', host, cmd]);
  const j = ssh(`cat ${t}/line.json`);
  if (j.trim()) { try { return { ...JSON.parse(j), machine: 'mini', source: 'line.json' }; } catch { /* fall through */ } }
  const listing = ssh(`cat ${t}/queue.env 2>/dev/null; echo '@@jobs'; cat ${t}/jobs.txt 2>/dev/null; echo '@@agents'; for d in ${a}/*/; do n=$(basename "$d"); [ -f "$d/pid" ] || continue; p=$(cat "$d/pid"); if kill -0 "$p" 2>/dev/null; then al=1; else al=0; fi; e=0; [ -f "$d/exit" ] && e=1; echo "$n $(stat -f %m "$d/pid") $al $e"; done`);
  if (!listing.trim()) return { machine: 'mini', cap: null, running: [], queued: [], lastRefill: null, source: 'unreachable' };
  const [env, rest = ''] = listing.split('@@jobs');
  const [jobs, ag = ''] = rest.split('@@agents');
  const agents = ag.trim().split('\n').filter(Boolean).map((l) => { const [name, m, al, ex] = l.split(' '); return { name, started: +m * 1000, alive: al === '1', exited: ex === '1' }; });
  return fromFiles('mini', env, parseJobs(jobs), agents);
}

/** BACKLOG.md is not always tracked: look in this checkout, then the main one (git's common dir). */
function backlogFile(env) {
  if (env.LINE_BACKLOG) return env.LINE_BACKLOG;
  const here = join(REPO, '.superpowers/BACKLOG.md');
  if (existsSync(here)) return here;
  const common = sh('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], { cwd: REPO }).trim();
  return common ? join(common, '..', '.superpowers/BACKLOG.md') : here;
}

export function gather(env = process.env) {
  const dir = env.TRIPQ_DIR || join(HOME, 'tripq-laptop');
  const agents = env.TRIPQ_AGENTS || join(HOME, 'agents-laptop');
  const scratch = env.LINE_SCRATCH || dir;
  const lanes = parseLanes(read(join(scratch, 'lanes.md')) || read(join(dir, 'lanes.md')));
  const backlog = parseBacklog(read(backlogFile(env)));
  const prText = sh('gh', ['pr', 'list', '--state', 'open', '--limit', '400', '--json', 'number,title,headRefName,mergeStateStatus,statusCheckRollup,isDraft,labels,mergeable'], { cwd: REPO, timeout: 90000 });
  const prs = JSON.parse(prText || '[]'); // empty text: GitHub did not answer, which the views must not show as "nothing waiting"
  const queue = num(read(join(scratch, 'merge-queue.txt'))), done = num(read(join(scratch, 'merge-queue.done')));
  const depts = {};
  for (const d of backlog) { const k = deptKey(d.name); (depts[k] ||= { items: [], lanes: [] }).items.push(...d.items); }
  for (const l of lanes.lanes) (depts[l.dept] ||= { items: [], lanes: [] }).lanes.push(l);
  const chain = read(join(scratch, 'merge-chain.log'));
  const files = hardwareFiles(dir), mergedMap = mergedPrs(scratch), now = Date.now();
  const sites = siteData(env, now, mergedMap);
  const macs = [localSnapshot('laptop', dir, agents), miniSnapshot(), ...sites.snapshots];
  const ship = shipped(files.map((f) => f.roster), mergedMap, now, chain);
  const merged = { unknown: !prText, prs: prs.map((p) => classifyPr(p, queue)), queue, doneCount: done.length, recent: lastMerges(chain) };
  return {
    asOf: new Date().toISOString(),
    paused: existsSync(join(HOME, 'tripq-hq', 'new-work.paused')),
    backlog: depts,
    held: lanes.held.map((h) => h.replace(/^HELD:?\s*/i, '')),
    macs,
    problems: problems(readProblemInputs(env, { macs, prs: merged.prs, done, unknown: merged.unknown, now }), now),
    merges: merged,
    hardware: hardwareAll(files, now, [cpus().length, +(env.WW_BOX_CORES || 10)], mergedMap, sites.sums),
    ...ship,
    ...nudges(read(join(dir, 'out/nudges.csv')), now),
    flow: flow(macs, { merged24h: ship.merged24h, perHour: Math.round((ship.merged24h / 24) * 10) / 10, waiting: merged.prs.filter((p) => !['held'].includes(p.state)).length }),
  };
}

/** Traffic light for a Mac's load (5-min load per core) and memory (% used); undefined input gives ''. */
export const loadLight = (v) => (v == null ? '' : v < 0.6 ? 'green' : v <= 1.0 ? 'amber' : 'red');
export const memLight = (v) => (v == null ? '' : v < 70 ? 'green' : v <= 85 ? 'amber' : 'red');
const bar = (used, cap, w = 20) => { const n = cap ? Math.min(w, Math.round((used / cap) * w)) : 0; return '[' + '#'.repeat(n) + '.'.repeat(w - n) + ']'; };
/** "used X of Y units [###...] load 0.4 green mem 62% green"; each part only when the snapshot has it. */
export function capacityLine(m) {
  const p = [];
  if (m.capacity != null) p.push(`used ${m.usedUnits ?? 0} of ${m.capacity} units ${bar(m.usedUnits ?? 0, m.capacity)}`);
  if (m.load != null) p.push(`load ${m.load} ${loadLight(m.load)}`);
  if (m.mem != null) p.push(`mem ${m.mem}% ${memLight(m.mem)}`);
  return p.join('  ');
}
const wt = (j) => (j.weight != null ? ` w${j.weight}` : '');

const NAMES = { laptop: 'Laptop', mini: 'Mac mini', gcp: 'Google cloud', cloud: 'Claude cloud' };
const pad = (s, n) => (String(s) + ' '.repeat(n)).slice(0, n);

/** The terminal dashboard: the same things the web page leads with, in the same order. `color` adds ANSI colours (a real terminal only). */
export function panel(all, { color = false, width = process.stdout.columns || 100 } = {}) {
  const W = Math.max(70, Math.min(width, 120));
  const paint = (c, t) => (color ? `\x1b[${c}m${t}\x1b[0m` : t), head = (t) => paint('1;36', t), dim = (t) => paint('2', t);
  const cut = (t, n = W) => (t.length > n ? t.slice(0, n - 1) + '…' : t);
  const prs = all.merges.prs, f = all.flow || {}, building = all.macs.reduce((n, m) => n + m.running.length, 0);
  const count = (...s) => prs.filter((p) => s.includes(p.state)).length;
  const o = [`${paint('1', 'PRODUCTION LINE')}   ${dim('updated ' + new Date(all.asOf).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }))}`, ''];
  o.push(paint('1', `  ${f.merged24h ?? '?'} landed in 24 h   ${all.merges.unknown ? '?' : (f.waiting ?? prs.length)} waiting   ${f.mergedPerHour ?? '?'} per hour   ${building} being built`));
  if (all.paused) o.push(paint('33', '  New builds are paused until the waiting list shrinks. Your requests still get built.'));

  if (all.problems?.length) {
    o.push('', head('NEEDS ATTENTION'));
    for (const p of all.problems) { o.push(cut(`  ${paint({ red: '31', amber: '33', info: '2' }[p.level], pad(p.level.toUpperCase(), 6))} ${p.site}: ${p.what}`)); if (p.level !== 'info') o.push(dim(cut(`         fix: ${p.fix}`))); }
  }

  const yours = prs.filter((p) => /OWNER APPROVAL/.test(p.title));
  o.push('', head('WAITING FOR YOU'));
  if (!yours.length) o.push(all.merges.unknown ? '  GitHub did not answer just now' : '  nothing');
  for (const p of yours) o.push(cut(`  #${p.number} ${p.title}`));

  o.push('', head('MERGE LINE'));
  o.push(all.merges.unknown ? '  GitHub did not answer just now' : `  ${paint('32', count('green', 'queued', 'owner') + ' ready')} · ${paint('33', count('running') + ' being checked')} · ${paint('31', count('red', 'conflict') + ' being repaired')}${count('held') ? ` · ${count('held')} on hold` : ''}`);
  for (const l of all.merges.recent.slice(-3)) o.push(dim(cut(`  ${l}`)));

  o.push('', head('BEING BUILT'));
  for (const m of all.macs) {
    const gauges = [m.load != null ? `load ${m.load}` : '', m.mem != null ? `memory ${m.mem}%` : ''].filter(Boolean).join(', ');
    o.push(cut(`  ${pad(NAMES[m.machine] || m.machine, 14)}${m.running.length} job${m.running.length === 1 ? '' : 's'}${gauges ? `   ${gauges}` : ''}${m.source === 'unreachable' ? '   cannot reach it' : ''}${m.note ? `   ${m.note}` : ''}`));
    for (const r of m.running.slice(0, 6)) o.push(dim(`      ${pad(r.name, 34)} ${r.minutes} min`));
    if (m.running.length > 6) o.push(dim(`      +${m.running.length - 6} more`));
  }

  if (all.macs.some((m) => m.queued.length)) {
    o.push('', head('NEXT UP'));
    for (const m of all.macs) if (m.queued.length) o.push(cut(`  ${pad(NAMES[m.machine] || m.machine, 14)}${m.queued.length} queued: ${m.queued.slice(0, 3).map((j) => j.name).join(', ')}`));
  }
  const use = ['laptop', 'mini', 'gcp', 'cloud'].map((k) => [k, all.hardware?.['24h']?.[k]]).filter(([, x]) => x?.availableUM);
  if (use.length) o.push('', head('USEFUL WORK, LAST 24 H'), '  ' + use.map(([k, x]) => `${NAMES[k]} ${x.utilization.toFixed(0)}%`).join('   '));
  return o.join('\n');
}

export async function main(argv) {
  const out = process.env.TRIPQ_DIR || join(HOME, 'tripq-laptop');
  const { renderPage } = await import('./linepage.mjs');
  const once = () => {
    const all = gather();
    writeFileSync(join(out, 'line-all.json'), JSON.stringify(all, null, 1));
    writeFileSync(join(out, 'line.html'), renderPage(all));
    if (!argv.includes('--json')) {
      if (argv.includes('--watch')) process.stdout.write('\x1b[2J\x1b[H');
      console.log(panel(all, { color: process.stdout.isTTY && !process.env.NO_COLOR }));
      if (argv.includes('--watch')) console.log('\n  refreshes every minute, Ctrl+C to leave');
    }
  };
  once();
  // a refresh that fails (a sleeping machine, no network) leaves the last view up and tries again
  if (argv.includes('--watch')) setInterval(() => { try { once(); } catch (e) { console.log(`  could not refresh: ${String(e?.message || e).split('\n')[0]}`); } }, 60000);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await main(process.argv.slice(2));
