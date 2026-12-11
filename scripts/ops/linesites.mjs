// The two remote jobsites of the production line: the GCP VM (mirrored to ~/tripq-gcp every 5 min) and the cloud (3 scheduled-task slots,
// logged in ~/tripq-hq/cloud.csv, one pull request per job from branch cloud-NAME). Read-only. A site with no data yet is a snapshot with
// a `note` ("waiting for first sync", "no runs yet"), never an error.
// Env: LINE_GCP_DIR (default ~/tripq-gcp), LINE_HQ_DIR (default ~/tripq-hq), LINE_CLOUD_SLOTS (default 3).
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const read = (f) => { try { return readFileSync(f, 'utf8'); } catch { return ''; } };
const sh = (cmd, args, opts = {}) => { try { return execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 25000, maxBuffer: 16e6, ...opts }); } catch { return ''; } };
const csv = (text) => { const [head, ...rows] = String(text || '').trim().split('\n'); if (!head) return []; const k = head.split(','); return rows.filter(Boolean).map((r) => { const v = r.split(','); return Object.fromEntries(k.map((x, i) => [x, v[i] ?? ''])); }); };
const SLOT_WEIGHT = 2;
const median = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : 0; };

/** jobs.txt of a box queue: `NAME FROM AFTER WEIGHT`, # comments skipped. */
export function parseBoxJobs(text) {
  return String(text || '').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#')).map((l) => {
    const [name, from = 'main', after = '-', weight] = l.split(/\s+/);
    return { name, lane: '', from, after, ...(weight && /^\d+$/.test(weight) ? { weight: +weight } : {}) };
  });
}

/** Roster rows to the line.json `roster` figures (last 24 h counts, median minutes per lane, finished per hour). */
export function rosterStats(rows, now) {
  const done = rows.filter((r) => r.finished && now - Date.parse(r.finished) < 864e5);
  const byLane = {};
  for (const r of done) (byLane[r.lane || '-'] ||= []).push(+r.minutes || 0);
  return {
    last24h: { started: rows.filter((r) => now - Date.parse(r.started) < 864e5).length, finished: done.length, failed: done.filter((r) => r.exit && r.exit !== '0').length },
    medianMinutesByLane: Object.fromEntries(Object.entries(byLane).map(([k, v]) => [k, median(v)])),
    finishedPerHour: Math.round((done.length / 24) * 100) / 100,
  };
}

/** The GCP VM from its mirror folder. Capacity from queue.env (units); running = agent folders with a pid and no exit file. */
export function gcpSnapshot(dir, now = Date.now()) {
  const empty = { machine: 'gcp', cap: null, running: [], queued: [], lastRefill: null };
  const q = join(dir, 'tripq'), sync = parseInt(read(join(dir, 'last-sync')), 10);
  if (!existsSync(q) || !Number.isFinite(sync)) return { ...empty, source: 'waiting', note: 'waiting for first sync' };
  const cap = /^CAPACITY=(\d+)/m.exec(read(join(q, 'queue.env')));
  const syncAge = Math.round((now / 1000 - sync) / 60);
  const running = [];
  let names = [];
  try { names = readdirSync(join(dir, 'agents')); } catch { /* none yet */ }
  for (const n of names) {
    const a = join(dir, 'agents', n);
    if (!existsSync(join(a, 'pid')) || existsSync(join(a, 'exit'))) continue;
    const started = statSync(join(a, 'pid')).mtimeMs, w = parseInt(read(join(a, 'weight')), 10);
    running.push({ name: n, lane: '', started: new Date(started).toISOString(), minutes: Math.round((now - started) / 60000), ...(Number.isFinite(w) ? { weight: w } : {}) });
  }
  const roster = csv(read(join(q, 'out/roster.csv')));
  const snap = {
    ...empty, source: 'mirror', capacity: cap ? +cap[1] : null, usedUnits: running.reduce((a, r) => a + (r.weight ?? 2), 0),
    running, queued: parseBoxJobs(read(join(q, 'jobs.txt'))), syncAgeMin: syncAge, rosterRows: roster,
  };
  if (existsSync(join(q, 'line.json'))) { try { Object.assign(snap, JSON.parse(read(join(q, 'line.json'))), { machine: 'gcp', source: 'mirror' }); } catch { /* keep files */ } }
  snap.roster ||= rosterStats(roster, now);
  const notes = [];
  if (syncAge > 15) notes.push(`last sync ${syncAge} min ago`);
  if (!roster.length && !running.length) notes.push('no runs yet');
  if (notes.length) snap.note = notes.join(', ');
  return snap;
}

/** Cloud jobs: cloud.csv rows joined with their pull request (branch cloud-NAME): running, pr-open or merged. `prs` is a gh list of {headRefName,state,createdAt,mergedAt,number}. */
export function cloudJobs(rows, prs, now = Date.now()) {
  const by = new Map();
  for (const p of prs) if (!by.has(p.headRefName) || p.state === 'MERGED') by.set(p.headRefName, p);
  return rows.map((r) => {
    const pr = by.get(`cloud-${r.name}`) || by.get(r.name) || (r.name.startsWith('cloud-') ? by.get(r.name) : undefined);
    const start = Date.parse(r.time.replace(/Z$/, ':00Z'));
    const state = !pr ? (now - start > 4 * 36e5 ? 'timed out' : 'running') : pr.state === 'MERGED' ? 'merged' : pr.state === 'OPEN' ? 'pr open' : 'closed';
    const end = pr ? Date.parse(pr.createdAt) : Math.min(now, start + 4 * 36e5);
    return { name: r.name, from: r.from, start, state, pr: pr ? String(pr.number) : '', mergedAt: pr?.mergedAt || '', minutes: Math.max(0, Math.round((end - start) / 60000)) };
  });
}

/** The cloud as a jobsite: slots count as weight 2 (one-off pilot sessions running beyond the slots add capacity while they run); queue = what cloud-pick.sh offers. */
export function cloudSnapshot(jobs, pick, slots, now = Date.now()) {
  const running = jobs.filter((j) => j.state === 'running').map((j) => ({ name: j.name, lane: '', started: new Date(j.start).toISOString(), minutes: Math.round((now - j.start) / 60000), weight: SLOT_WEIGHT }));
  const roster = jobs.filter((j) => j.state !== 'running').map((j) => ({ name: j.name, lane: j.from, weight: SLOT_WEIGHT, started: new Date(j.start).toISOString(), finished: new Date(j.start + j.minutes * 60000).toISOString(), minutes: j.minutes, exit: '0', pr: j.pr }));
  const snap = {
    machine: 'cloud', cap: Math.max(slots, running.length), capacity: Math.max(slots, running.length) * SLOT_WEIGHT, usedUnits: running.length * SLOT_WEIGHT, running,
    queued: pick.map(([machine, name]) => ({ name, lane: '', from: machine, after: '-', weight: SLOT_WEIGHT })), lastRefill: null, source: 'cloud.csv',
    rosterRows: roster, roster: rosterStats(roster, now), cloudJobs: jobs.map(({ name, state, pr, minutes }) => ({ name, state, pr, minutes })),
  };
  if (!jobs.length) snap.note = 'no runs yet';
  return snap;
}

/** Unit-minute sums (same keys as line.mjs `utilization`) for a site: available = capacity x time since its first job, used = weight x minutes, merged = the same for merged PRs. */
export function siteSums(snap, now, windowMs) {
  const from = now - windowMs, rows = snap.rosterRows || [];
  const w = (r) => +r.weight || 2;
  const open = (snap.running || []).map((r) => ({ t: Date.parse(r.started), weight: r.weight ?? 2, end: now, merged: false }));
  const done = rows.map((r) => ({ t: Date.parse(r.started), end: Date.parse(r.finished), weight: w(r), merged: !!r.pr && !!r.mergedPr }));
  const all = [...done, ...open].filter((x) => Number.isFinite(x.t));
  if (!all.length || !snap.capacity) return { availableUM: 0, usedUM: 0, mergedUM: 0, hotMin: 0, spanMin: 0 };
  const first = Math.max(from, Math.min(...all.map((x) => x.t)));
  let used = 0, merged = 0;
  for (const x of all) {
    const a = Math.max(x.t, from), b = Math.min(x.end, now);
    if (b <= a) continue;
    used += x.weight * ((b - a) / 60000);
    if (x.merged) merged += x.weight * ((b - a) / 60000);
  }
  return { availableUM: Math.round(snap.capacity * ((now - first) / 60000)), usedUM: Math.round(used), mergedUM: Math.round(merged), hotMin: 0, spanMin: 0 };
}

/** Everything line.mjs needs for the two sites. `mergedMap` is its merged-PR map (number -> {mergedAt}). */
export function siteData(env, now, mergedMap) {
  const gcpDir = env.LINE_GCP_DIR || join(homedir(), 'tripq-gcp'), hq = env.LINE_HQ_DIR || join(homedir(), 'tripq-hq');
  const merged = (n) => mergedMap.has(String(n));
  const gcp = gcpSnapshot(gcpDir, now);
  gcp.rosterRows = (gcp.rosterRows || []).map((r) => ({ ...r, mergedPr: merged(r.pr) }));
  let slots = env.LINE_CLOUD_SLOTS ? +env.LINE_CLOUD_SLOTS : read(join(hq, 'cloud-slots.txt')).split('\n').filter((l) => /^slot\d/.test(l)).length;
  if (!slots) slots = 3;
  const rows = csv(read(join(hq, 'cloud.csv')));
  const prs = rows.length ? JSON.parse(sh('gh', ['pr', 'list', '--state', 'all', '--limit', '300', '--search', 'head:cloud-', '--json', 'number,headRefName,state,createdAt,mergedAt']) || '[]').filter((p) => /^cloud-/.test(p.headRefName)) : [];
  const jobs = cloudJobs(rows, prs, now);
  const pick = existsSync(join(hq, 'cloud-pick.sh')) ? sh('zsh', [join(hq, 'cloud-pick.sh')]).split('\n').filter(Boolean).map((l) => l.split('\t')) : [];
  const cloud = cloudSnapshot(jobs, pick, slots, now);
  cloud.rosterRows = cloud.rosterRows.map((r) => ({ ...r, mergedPr: jobs.some((j) => j.pr === r.pr && j.state === 'merged') }));
  const sums = {};
  for (const [label, ms] of [['24h', 864e5], ['7d', 6048e5]]) sums[label] = { gcp: siteSums(gcp, now, ms), cloud: siteSums(cloud, now, ms) };
  const slim = ({ rosterRows, ...s }) => s;
  return { snapshots: [slim(gcp), slim(cloud)], sums };
}
