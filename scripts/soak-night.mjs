#!/usr/bin/env node
// The overnight driver, v2 (docs/soak.md). One soak run (one browser) at a time, at low priority, from a
// queue of lane-weighted jobs (scripts/soak/queue.mjs). It refuses to run on any machine that is not on the
// allow-list in scripts/soak/boxes.json, and on any Apple-silicon CPU. Order of a night:
//   1. checks (host, disk, old Chrome profiles, log rotation)   2. the self-test with planted faults
//   3. the queue, resumable (queue.json), with the repro and skip rules   4. clean-up and the morning report
// Exit codes: 0 finished, 2 refused or aborted on purpose (detector blind, disk), 1 a script error.
//   node scripts/soak-night.mjs --hours 10 [--out soak-out] [--places reef,moon] [--fresh] [--chrome path]
//   node scripts/soak-night.mjs --plan --box P3630     (prints the night's jobs; starts nothing)
import { accessSync, constants, existsSync, mkdirSync, readFileSync, readdirSync, appendFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { USAGE as SOAK_USAGE } from './soak/args.mjs';
import { checkThisHost, adaptLanes, loadBoxes, boxLimits, clampThrottle } from './soak/box.mjs';
import { NEW_WORLDS } from './soak/places.mjs';
import { CLASS_MINUTES, buildNight, degradeLane, laneMinutes, newQueue, nextJob, recordResult, reuseQueue, runMinutes } from './soak/queue.mjs';
import { cleanChromeTmp, dropEndPngs, enforceCap, freeBytes, MIN_FREE_BYTES, nightKey, rotateLog, writeHeartbeat } from './soak/hygiene.mjs';
import { evalPlant, RETRY_PLANTS, selfTestPlan, selfTestVerdict } from './soak/selftest.mjs';
import { writeSummary } from './soak/summary.mjs';
import { isKnownPlace } from './soak/save.mjs';
import { writeReport } from './soak/report.mjs';
import { displayState } from './soak/display.mjs';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const REPO = resolve(HERE, '..');
const USAGE = 'usage: soak-night.mjs --hours H [--minutes-per-run 4] [--out soak-out] [--places reef,moon] [--fresh] [--chrome path] [--size WxH] [--quality low|auto] [--eval-timeout S] [--no-safari] [--no-new-first] [--plan [--box NAME]]';

export function parseNightArgs(argv) {
  const o = { hours: 8, perRun: CLASS_MINUTES.S, out: 'soak-out', places: null, fresh: false, chrome: null, size: null, quality: null, evalTimeout: null, noSafari: false, plan: false, box: null, newFirst: true };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const v = () => { if (argv[i + 1] === undefined) throw new Error(`${a} needs a value\n${USAGE}`); return argv[++i]; };
    if (a === '--hours') { o.hours = Number(v()); if (!(o.hours > 0 && o.hours <= 72)) throw new Error('--hours must be above 0 and at most 72'); }
    else if (a === '--minutes-per-run') { o.perRun = Number(v()); if (!(o.perRun > 0 && o.perRun <= 60)) throw new Error('--minutes-per-run must be above 0 and at most 60'); }
    else if (a === '--out') o.out = v();
    else if (a === '--places') { o.places = v().split(',').filter(Boolean); for (const p of o.places) if (!isKnownPlace(p)) throw new Error(`unknown place "${p}"`); }
    else if (a === '--fresh') o.fresh = true;
    else if (a === '--chrome') o.chrome = v();
    else if (a === '--size') o.size = v();
    else if (a === '--quality') o.quality = v();
    else if (a === '--eval-timeout') o.evalTimeout = v();
    else if (a === '--no-safari') o.noSafari = true;
    else if (a === '--no-new-first') o.newFirst = false; // once the never-soaked worlds have had their night
    else if (a === '--plan') o.plan = true;
    else if (a === '--box') o.box = v();
    else throw new Error(`unexpected argument: ${a}\n${USAGE}`);
  }
  if (o.box && !o.plan) throw new Error('--box is only for --plan (a real night picks its box from the hostname)');
  return o;
}

// Which builds exist. A failed update (soak-out/update-failed) means the night plays dist-prev (or dist if the failure came before the swap).
export function parseUpdateFailed(text) {
  if (!text) return null;
  const lines = String(text).split('\n').map((l) => l.trim()).filter(Boolean);
  const fb = lines.find((l) => l.startsWith('fallback='));
  return { reason: lines.find((l) => !l.startsWith('fallback=')) ?? 'update failed', fallback: fb ? fb.slice(9) : 'dist-prev' };
}

export function resolveBuilds({ root, updateFailed = null, exists = existsSync, stubReady = false }) {
  const has = (d) => exists(join(root, d, 'index.html'));
  if (updateFailed) {
    const d = [updateFailed.fallback, 'dist-prev', 'dist'].find(has);
    return d ? { web: d } : {};
  }
  const b = {};
  if (has('dist')) b.web = 'dist';
  if (has('dist-ios')) b.ios = 'dist-ios';
  if (stubReady && has('dist-stub')) b.stub = 'dist-stub';
  return b;
}

// Flags soak.mjs knows (read from its usage text), so a flag another builder has not landed yet is left out, not crashed on.
export const soakSupports = (flag, usage = SOAK_USAGE) => usage.includes(flag);

export function jobArgs(job, o, minutes, { builds = { web: 'dist' }, usage = SOAK_USAGE } = {}) {
  const a = ['--seed', job.seed, '--place', job.place, '--cat', job.cat, '--tv', job.tv, '--throttle', clampThrottle(job.throttle, o.limits), '--couch', job.couch,
    '--hidden-tab', job.hiddenTab, '--minutes', minutes.toFixed(2), '--out', o.out, '--gpu', job.gpu, '--profile', job.profile, '--audio', job.audio ?? 'on'];
  if (job.angle) a.push('--angle', job.angle);
  if (job.rung !== null && job.rung !== undefined) a.push('--rung', job.rung);
  if (job.split) a.push('--split', job.split);
  if (job.cycle) a.push('--cycle', job.cycle);
  const dir = builds[job.build] ?? builds.web;
  if (dir) a.push('--dist', join(o.root ?? REPO, dir));
  if (job.browser && job.browser !== 'chrome' && soakSupports('--browser', usage)) a.push('--browser', job.browser);
  if (job.faults?.length && soakSupports('--faults', usage)) a.push('--faults', job.faults.join(','));
  // F8 (cloud trouble) runs against the stub cloud, which soak.mjs only starts when it is given a port; without one the
  // run died at argument parsing ("F8 needs the stub cloud") and the job was skipped as a harness error (2026-12-06, lane I)
  if (job.faults?.includes('F8') && soakSupports('--stub-port', usage)) a.push('--stub-port', 30000 + (Number(job.seed) % 20000));
  if (job.places?.length > 1 && soakSupports('--places', usage)) a.push('--places', job.places.join(','));
  if (o.chrome) a.push('--chrome', o.chrome);
  if (o.size) a.push('--size', o.size);
  if (o.quality) a.push('--quality', o.quality);
  // a box's own limits (boxes.json) unless the operator said otherwise on the command line
  const lim = o.limits ?? {};
  const evalS = o.evalTimeout || lim.evalTimeoutS;
  if (evalS) a.push('--eval-timeout', evalS);
  if (lim.bootEvalTimeoutS && soakSupports('--boot-eval-timeout', usage)) a.push('--boot-eval-timeout', lim.bootEvalTimeoutS);
  if (lim.areaLoadWaitS && soakSupports('--area-load-wait', usage)) a.push('--area-load-wait', lim.areaLoadWaitS);
  return a;
}

// ---- machine state ---------------------------------------------------------------------------------------
function readable(p) { try { accessSync(p, constants.R_OK); return true; } catch { return false; } }
function readJson(file) { try { return JSON.parse(readFileSync(file, 'utf8')); } catch { return null; } }
function readText(file) { try { return readFileSync(file, 'utf8'); } catch { return null; } }

// preflight.json is written by ops/linux/precheck.sh before the night; without it (or when old) probe here.
export function readPreflight(out, box, now = Date.now()) {
  if (box.kind !== 'dell') return { wayland: true, renderD128: true, renderD129: true, display: 'ok' };
  const f = join(out, 'preflight.json');
  const saved = readJson(f);
  if (saved && now - Date.parse(saved.at ?? 0) < 3 * 3600e3) return saved;
  return { wayland: readable('/run/user/1000/wayland-0'), renderD128: readable('/dev/dri/renderD128'), renderD129: readable('/dev/dri/renderD129'), display: 'unknown', at: new Date(now).toISOString() };
}

function safariAvailable(o) {
  return process.platform === 'darwin' && !o.noSafari && existsSync('/usr/bin/safaridriver') && soakSupports('--browser');
}

// ---- the night -------------------------------------------------------------------------------------------
function makeLogger(out) {
  const file = join(out, 'soak-night.log');
  return (line) => {
    const text = `[${new Date().toISOString()}] ${line}`;
    console.log(text);
    try { appendFileSync(file, `${text}\n`); } catch { /* the console has it */ }
  };
}

// Runs one soak.mjs as a child (low priority where nice exists), copies its output into the log, waits. Only this PID is ever killed.
function runChild(args, onChild, log) {
  return new Promise((resolveRun) => {
    const script = join(HERE, 'soak.mjs');
    const useNice = process.platform !== 'win32';
    const child = useNice ? spawn('nice', ['-n', '15', process.execPath, script, ...args], { stdio: ['ignore', 'pipe', 'pipe'] }) : spawn(process.execPath, [script, ...args], { stdio: ['ignore', 'pipe', 'pipe'] });
    onChild(child);
    const pipe = (s) => { let buf = ''; s.on('data', (d) => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { log(`  | ${buf.slice(0, i)}`); buf = buf.slice(i + 1); } }); };
    pipe(child.stdout); pipe(child.stderr);
    child.on('exit', (code) => resolveRun(code ?? 1));
    child.on('error', () => resolveRun(1));
  });
}

const runDirs = (out) => { try { return readdirSync(out).filter((d) => existsSync(join(out, d, 'run.json')) || existsSync(join(out, d, 'crash.json'))); } catch { return []; } };

async function main() {
  const o = parseNightArgs(process.argv.slice(2));
  const boxes = loadBoxes();
  let host;
  if (o.plan && o.box) {
    const name = Object.keys(boxes).find((n) => n.toLowerCase() === o.box.toLowerCase());
    host = name ? { ok: true, name, box: { name, ...boxes[name] } } : { ok: false, reason: `unknown box "${o.box}"` };
  } else host = checkThisHost(boxes);
  if (!host.ok) { console.error(`soak-night: ${host.reason}`); process.exit(2); }
  const box = host.box;
  o.limits = boxLimits(box);

  const out = resolve(o.out);
  o.out = out; o.root = REPO;
  mkdirSync(out, { recursive: true });
  const key = nightKey();
  const nightDir = join(out, key);
  mkdirSync(nightDir, { recursive: true });
  const log = makeLogger(out);
  const planBox = o.plan && o.box; // a dry run for another box assumes it is healthy
  const pre = planBox ? { wayland: true, renderD128: true, renderD129: true, display: 'ok' } : readPreflight(out, box);
  if (!planBox && box.kind === 'dell') {
    // look again now: the screen may have locked since precheck.sh ran (read only: we never unlock or type anything)
    const d = await displayState();
    if (d.asleep) { pre.display = 'display-asleep'; pre.displayReason = d.reason; } else if (pre.display !== 'display-asleep') pre.display = d.known ? 'ok' : pre.display ?? 'unknown';
  }
  const safari = planBox ? !o.noSafari : safariAvailable(o);
  const { lanes, notes, lost: lostLanes } = adaptLanes(box, { ...pre, safari, displayAsleep: pre.display === 'display-asleep' });
  const updateFailed = parseUpdateFailed(readText(join(out, 'update-failed')));
  const stubReady = existsSync(join(HERE, 'soak', 'stubcloud.mjs'));
  const builds = resolveBuilds({ root: REPO, updateFailed, stubReady });
  const build = (readText(join(out, 'build.txt')) ?? '').trim() || 'unknown';
  if (!builds.web && !o.plan) { log('soak-night: no build to play (dist missing); run scripts/soak/ops/soak-update.sh'); process.exit(2); }
  const st = selfTestPlan({ box, lanes });
  const jobs = buildNight({ box: box.name, lanes, key, hours: o.hours, builds: builds.web ? builds : { web: 'dist' }, places: o.places, perRunS: o.perRun, selfTestMinutes: st.minutes, limits: o.limits, firstPlaces: o.places || !o.newFirst ? [] : NEW_WORLDS });
  const hasSoftware = lanes.some((l) => l.gpu === 'software');

  if (o.plan) {
    console.log(`night ${key} on ${box.name}: ${jobs.length} jobs, builds ${JSON.stringify(builds)}; self-test ${st.plan.map((p) => p.plant).join(',')} (~${st.minutes} min)`);
    for (const n of notes) console.log(`note: ${n}`);
    if (Object.values(o.limits).some(Boolean)) console.log(`note: box limits ${JSON.stringify(o.limits)}`);
    console.log(`minutes per lane: ${JSON.stringify(laneMinutes(jobs))}`);
    for (const j of jobs) console.log(`${j.id}\t${j.class}\t${j.minutes}\t${j.lane}\t${j.gpu}${j.angle ? `+${j.angle}` : ''}\t${j.browser}\t${j.build}\t${j.profile}\trung ${j.rung ?? 'auto'}\t${j.places.join('>')}\t${j.faults.join(',')}`);
    return;
  }

  const nightFile = join(nightDir, 'night.json');
  const prior = readJson(nightFile);
  const night = prior?.version === 2 && prior.box === box.name ? prior : {
    version: 2, night: key, box: box.name, hostname: process.env.HOSTNAME ?? null, startedAt: new Date().toISOString(), endAt: new Date(Date.now() + o.hours * 3600e3).toISOString(),
    selfTest: null, abort: null, finishedAt: null,
  };
  Object.assign(night, { build, builds, updateFailed, preflight: pre, notes, lanes, lostLanes, laneMinutes: laneMinutes(jobs), safari, selfTestSkipped: st.skipped });
  night.hours = o.hours;
  const saveNight = () => writeFileSync(nightFile, `${JSON.stringify(night, null, 2)}\n`);
  saveNight();
  const endAt = Date.parse(night.endAt);

  let queue = null; let child = null; let stopping = false; let current = null;
  const qfile = join(out, 'queue.json');
  const saveQueue = () => { writeFileSync(qfile, `${JSON.stringify(queue)}\n`); night.results = queue.results; night.skipped = queue.skipped; night.degraded = queue.degraded; saveNight(); };
  const beat = (state = 'running') => { try { writeHeartbeat(join(out, 'heartbeat.json'), { state, night: key, box: box.name, endAt: night.endAt, job: current, done: queue?.done.length ?? 0, total: queue?.jobs.length ?? 0 }); } catch { /* disk */ } };
  const timer = setInterval(() => beat(), 60e3);
  timer.unref();
  const stop = () => {
    stopping = true;
    const c = child;
    if (!c) return;
    // soak.mjs kills its own Chrome group on SIGTERM; if it has not exited after 20 s, stop that one child hard
    try { c.kill('SIGTERM'); } catch { /* gone */ }
    setTimeout(() => { try { if (c.exitCode === null) c.kill('SIGKILL'); } catch { /* gone */ } }, 20e3).unref();
  };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);

  async function abort(kind, reason) {
    night.abort = { kind, reason };
    night.finishedAt = new Date().toISOString();
    try { saveNight(); } catch { /* the out dir may not exist yet */ }
    console.error(`soak-night: ABORT ${kind}: ${reason}`);
    try { beat('aborted'); writeSummary(out); await writeReport({ out, key }); } catch (e) { console.error(`report: ${e.message}`); }
    process.exitCode = 2;
  }

  if (updateFailed) log(`UPDATE FAILED (${updateFailed.reason}): playing ${builds.web ?? 'nothing'}`);
  for (const n of notes) log(`note: ${n}`);
  beat();
  // free space, old Chrome profile folders, log rotation
  if (freeBytes(out) < MIN_FREE_BYTES) { await abort('disk', `less than 5 GB free in ${out}`); return; }
  const cleaned = cleanChromeTmp(tmpdir());
  if (cleaned.length) log(`removed ${cleaned.length} old soak-chrome-* folders from ${tmpdir()}`);
  if (rotateLog(join(out, 'soak-night.log'))) log('rotated soak-night.log');

  // 1. the self-test: every planted fault must be caught or the night is blind
  if (!night.selfTest?.done) {
    log(`self-test: ${st.plan.map((p) => p.plant).join(', ')} (about ${st.minutes} min)${st.skipped.length ? `; left out: ${st.skipped.map((s) => `${s.plant} (${s.why})`).join(', ')}` : ''}`);
    const results = [];
    const stOut = join(nightDir, 'selftest');
    mkdirSync(stOut, { recursive: true });
    for (const row of st.plan) {
      if (stopping) break;
      let res = null;
      for (let attempt = 1; attempt <= 2 && !stopping; attempt++) {
        const before = new Set(runDirs(stOut));
        const args = ['--seed', row.seed, '--place', row.place, '--cat', 'tabby', '--minutes', String(row.minutes), '--out', stOut, '--gpu', row.gpu, '--plant', row.plant, '--dist', join(REPO, builds.web)];
        if (row.cycle) args.push('--cycle', row.cycle);
        if (o.chrome) args.push('--chrome', o.chrome);
        current = `selftest:${row.plant}`;
        const code = await runChild(args, (c) => { child = c; }, log);
        child = null;
        const made = runDirs(stOut).filter((d) => !before.has(d)).sort().pop();
        const run = made ? readJson(join(stOut, made, 'run.json')) : null;
        res = { ...evalPlant(row, run), code, run: made ?? null, attempt };
        if (res.caught || (code !== 1 && !RETRY_PLANTS.has(row.plant))) break; // a harness error (1), or a missed leak, gets one more go
      }
      if (res) { results.push(res); log(`self-test ${res.plant}: ${res.caught ? 'caught' : 'MISSED'} (${res.detail})`); }
    }
    if (stopping) { log('stopped during the self-test'); beat('stopped'); return; }
    const v = selfTestVerdict(results);
    if (v.note) log(`WARN self-test: ${v.note}`);
    night.selfTest = { done: true, ok: v.ok, missed: v.missed, experimentalMissed: v.experimentalMissed, results, skipped: st.skipped };
    saveNight();
    if (!v.ok) { await abort('detector-blind', `detector blind: the soak missed planted fault(s): ${v.missed.join(', ')}`); return; }
  }

  // 2. the queue
  const fresh = newQueue({ jobs, night: key, box: box.name, endAt: night.endAt });
  queue = o.fresh ? fresh : reuseQueue(readJson(qfile), fresh);
  saveQueue();
  log(`soak-night: ${queue.done.length}/${queue.jobs.length} done, running until ${new Date(endAt).toLocaleTimeString()}`);
  while (!stopping) {
    const job = nextJob(queue);
    const minutes = job ? runMinutes({ perRun: job.minutes, msLeft: endAt - Date.now() }) : 0;
    if (!job || minutes < 0.5) break;
    if (freeBytes(out) < MIN_FREE_BYTES) { await abort('disk', `less than 5 GB free in ${out}`); break; }
    current = job.id;
    const attempt = (queue.attempts[job.id] ?? 0) + 1;
    log(`soak-night: [${queue.done.length + 1}/${queue.jobs.length}] ${job.id} lane ${job.lane} ${job.class} ${minutes.toFixed(1)} min${attempt > 1 ? ` (attempt ${attempt})` : ''}`);
    beat();
    const before = new Set(runDirs(out));
    const code = await runChild(jobArgs(job, o, minutes, { builds }), (c) => { child = c; }, log);
    child = null;
    if (stopping) { log('soak-night: stopped; the run in progress is not marked done'); break; }
    const made = runDirs(out).filter((d) => !before.has(d)).sort().pop() ?? null;
    const harnessKind = code === 4 && made ? readJson(join(out, made, 'run.json'))?.harness?.kind ?? null : null;
    const r = recordResult(queue, job, { code, run: made, minutes, harnessKind });
    queue = r.queue;
    if (r.action === 'repro') log(`soak-night: crash in ${job.id}; repeating once with the same seed (repro ${r.repro})`);
    if (r.action === 'degrade') {
      queue = degradeLane(queue, job.lane, { reason: `GL check failed twice in ${job.id}`, hasSoftware });
      log(`soak-night: RED: lane ${job.lane} failed its GL check twice; remaining jobs ${hasSoftware ? 'move to the software lane (C)' : 'are skipped'}`);
    }
    if (r.action === 'asleep' || r.action === 'degrade-asleep') log(`soak-night: RED: ${job.id} saw no frames (${queue.asleep?.[job.lane] ?? '?'} in a row on lane ${job.lane}): the screen is probably locked or blank`);
    if (r.action === 'degrade-asleep') {
      queue = degradeLane(queue, job.lane, { reason: 'no frames three runs in a row (the screen is probably locked or blank)', hasSoftware });
      log(`soak-night: RED: lane ${job.lane} moved to ${hasSoftware ? 'the software lane (C)' : 'nowhere (skipped)'} for the rest of the night`);
    }
    if (r.action === 'skip-harness') log(`soak-night: ${job.id} ended on harness kind ${harnessKind} (not about the game, not a known transient): not retried, on to the next job; its data is kept in the report`);
    if (r.action === 'skip') log(`soak-night: skipping ${job.id}: harness error twice`);
    saveQueue();
    writeSummary(out);
    try { enforceCap(out); dropEndPngs(out); if (rotateLog(join(out, 'soak-night.log'))) log('rotated soak-night.log'); } catch (e) { log(`housekeeping: ${e.message}`); }
  }
  current = null;
  const s = writeSummary(out);
  if (!night.abort) night.finishedAt = new Date().toISOString();
  saveNight();
  log(`soak-night: finished. ${s.runs} runs, ${s.crashedRuns} with crashes, ${s.groups.length} distinct. See ${nightDir}/report.md`);
  beat(night.abort ? 'aborted' : stopping ? 'stopped' : 'finished');
  if (!stopping) { try { await writeReport({ out, key }); } catch (e) { log(`report: ${e.message}`); } }
  clearInterval(timer);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((e) => { console.error(e.message); process.exit(1); });
}
