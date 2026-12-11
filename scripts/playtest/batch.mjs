#!/usr/bin/env node
// Runs every inventory item once with no wish (can it be found?), then each one that did not pass with a wish for it (can it be
// done?), once and, where stuck again, twice more; a few at a time, committing and pushing each report as soon as it is in. Safe to stop and start again: what is already in docs/reviews/playtest/items/ is not run again.
//   node scripts/playtest/batch.mjs run [--jobs 3] [--only id,id] [--passes 3] [--no-git]
//   node scripts/playtest/batch.mjs wait [--seconds 570]    (blocks while a batch runs; prints its newest lines)
//   node scripts/playtest/batch.mjs stop                    (no new items are started; running ones finish)
import { spawn, execFileSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { runOrder } from './items.mjs';
import { readResults, splitRuns, LIMIT } from './results.mjs';

const ROOT = resolve(new URL('../..', import.meta.url).pathname);
const DOCS = join(ROOT, 'docs/reviews/playtest');
const OUT = join(ROOT, 'playtest-out');
const LOG = join(OUT, 'batch.log');
const PID = join(OUT, 'batch.pid');
const STOP = join(OUT, 'batch.stop');
const RUN_MS = 40 * 60_000; // one item's run is killed after this
const PAUSE_MS = 20 * 60_000; // after the plan says "limit"
const MAX_ERRORS = 2;

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const alive = () => { try { process.kill(Number(readFileSync(PID, 'utf8')), 0); return true; } catch { return false; } };
const log = (line) => { appendFileSync(LOG, `${new Date().toISOString().slice(11, 19)} ${line}\n`); };

/** What an item still needs: a first run, or (once stuck) up to `passes` runs in all. -> the number of the next pass, or 0. */
export function nextPass(runs, passes) {
  const good = runs.filter((r) => r.result !== 'error');
  if (runs.length - good.length > MAX_ERRORS) return 0;
  if (!good.length) return 1;
  return good[0].result === 'stuck' && good.length < passes ? good.length + 1 : 0;
}

/** The next run an item needs: -> { wish, pass } or null. One run with no wish; if that did not pass, up to `passes` with one. */
export function nextRun(runs, passes) {
  const { wished, unwished } = splitRuns(runs);
  const first = nextPass(unwished, 1);
  if (first) return { wish: false, pass: first };
  const good = unwished.find((r) => r.result !== 'error');
  const pass = good?.result === 'stuck' ? nextPass(wished, passes) : 0;
  return pass ? { wish: true, pass } : null;
}

const git = (...a) => execFileSync('git', a, { cwd: ROOT, stdio: 'pipe' }).toString();
let gitQueue = Promise.resolve();
function publish(id, message) {
  gitQueue = gitQueue.then(() => {
    try {
      git('add', 'docs/reviews/playtest');
      git('commit', '-m', `${message}\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`);
    } catch (e) { log(`git commit failed for ${id}: ${String(e.stderr ?? e.message).slice(0, 200)}`); return; }
    try { git('push', 'origin', 'HEAD'); } catch (e) { log(`push failed (goes with the next one): ${String(e.stderr ?? e.message).slice(0, 200)}`); }
  });
  return gitQueue;
}

function play(id, wish) {
  return new Promise((done) => {
    const child = spawn(process.execPath, [join(ROOT, 'scripts/playtest/run.mjs'), '--item', id, ...(wish ? [] : ['--no-wish'])], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
    let out = '';
    child.stdout.on('data', (d) => { out += d; });
    child.stderr.on('data', (d) => { out += d; });
    const timer = setTimeout(() => { try { process.kill(-child.pid, 'SIGKILL'); } catch { /* gone */ } }, RUN_MS);
    child.on('close', (code) => { clearTimeout(timer); done({ code, out: out.trim().slice(-600) }); });
  });
}

async function runBatch() {
  mkdirSync(OUT, { recursive: true });
  if (existsSync(PID) && alive()) throw new Error('a batch is already running');
  writeFileSync(PID, String(process.pid));
  rmSync(STOP, { force: true });
  const jobs = Number(arg('--jobs', 3));
  const passes = Number(arg('--passes', 3));
  const only = arg('--only', '')?.split(',').filter(Boolean);
  const noGit = process.argv.includes('--no-git');
  const items = runOrder().filter((i) => !only?.length || only.includes(i.id));
  const failed = new Map(); // id -> runs that left no record
  let pausedUntil = 0;
  let broken = 0;
  for (let pass = 1; pass <= passes + 1; pass++) { // (one more: a new item's run with no wish comes before its wished ones)
    // eslint-disable-next-line no-loop-func
    const queue = items.filter((i) => { const next = nextRun(readResults(DOCS, i.id).runs, passes); return !!next && next.pass <= pass; });
    log(`pass ${pass}: ${queue.length} to run`);
    const worker = async () => {
      while (queue.length && !existsSync(STOP) && broken < 8) {
        if (Date.now() < pausedUntil) { await sleep(30_000); continue; }
        const item = queue.shift();
        const had = readResults(DOCS, item.id).runs;
        const before = had.length;
        const wish = nextRun(had, passes)?.wish ?? true;
        const { code, out } = await play(item.id, wish);
        const run = readResults(DOCS, item.id).runs[before];
        const why = run ? run.why : out;
        if ((!run || run.result === 'error') && LIMIT.test(why)) {
          log(`${item.id}: stopped by the plan or sign-in (${why.slice(-200)}); pausing`);
          pausedUntil = Date.now() + PAUSE_MS;
          broken += 1;
          queue.unshift(item);
          continue; // (the record of this try stays uncommitted noise: the next good run follows it)
        }
        if (!run || run.result === 'error') {
          const n = (failed.get(item.id) ?? 0) + 1;
          failed.set(item.id, n);
          log(`${item.id}: run failed (exit ${code}) ${why.slice(-300)}`);
          if (n < MAX_ERRORS) queue.push(item);
          if (!run) continue;
        } else {
          broken = 0;
          log(`${item.id} (run ${run.n}): ${run.result} ${run.stuck.map((s) => s + 1).join(',')} ${run.actions} actions; ${queue.length} left in pass ${pass}`);
        }
        if (!noGit) await publish(item.id, `Play-test: ${item.id}, run ${run.n}: ${run.result}`);
      }
    };
    await Promise.all(Array.from({ length: jobs }, worker));
    if (existsSync(STOP) || broken >= 8) break;
  }
  log(broken >= 8 ? 'gave up: the plan or sign-in kept refusing' : existsSync(STOP) ? 'stopped' : 'finished');
  rmSync(PID, { force: true });
}

async function waitBatch() {
  const end = Date.now() + Number(arg('--seconds', 570)) * 1000;
  while (Date.now() < end && existsSync(PID) && alive()) await sleep(5000);
  const lines = existsSync(LOG) ? readFileSync(LOG, 'utf8').trim().split('\n') : [];
  console.log(`${existsSync(PID) && alive() ? 'RUNNING' : 'NOT RUNNING'}\n${lines.slice(-Number(arg('--lines', 14))).join('\n')}`);
}

const cmd = process.argv[2];
if (!process.argv[1]?.endsWith('batch.mjs')) { /* imported by a test */ } else if (cmd === 'run') runBatch().catch((e) => { log(`batch crashed: ${e.stack}`); console.error(e.message); process.exit(1); });
else if (cmd === 'wait') waitBatch();
else if (cmd === 'stop') writeFileSync(STOP, '');
