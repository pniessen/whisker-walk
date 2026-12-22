#!/usr/bin/env node
// Plays every item of a world (worlds.mjs) with all three players (players.mjs), a few at a time. Safe to stop and start again:
// a run that already has its result in the round's folder is not played again (an 'error' run is, up to MAX_ERRORS times).
//   node scripts/playtest/batch.mjs run --world castlehill [--world granite] [--items id,id] [--players careful,impatient,control] [--jobs 3] [--round playtest-out/<name>]
//   node scripts/playtest/batch.mjs wait [--seconds 570]    (blocks while a batch runs; prints its newest lines)
//   node scripts/playtest/batch.mjs stop                    (no new runs are started; running ones finish)
// Nothing is committed: summary.mjs prints the round's table for the report.
import { spawn } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { ITEMS } from './items.mjs';
import { readRun, LIMIT } from './results.mjs';
import { PLAYER_KINDS } from './players.mjs';

const ROOT = resolve(new URL('../..', import.meta.url).pathname);
const OUT = join(ROOT, 'playtest-out');
const LOG = join(OUT, 'batch.log');
const PID = join(OUT, 'batch.pid');
const STOP = join(OUT, 'batch.stop');
const RUN_MS = 60 * 60_000; // one run is killed after this
const PAUSE_MS = 20 * 60_000; // after the plan says "limit"
export const MAX_ERRORS = 2;

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const args = (name) => process.argv.flatMap((a, i) => (a === name ? String(process.argv[i + 1] ?? '').split(',') : [])).filter(Boolean);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const alive = () => { try { process.kill(Number(readFileSync(PID, 'utf8')), 0); return true; } catch { return false; } };
const log = (line) => { appendFileSync(LOG, `${new Date().toISOString().slice(11, 19)} ${line}\n`); };

/** The runs a batch plays: each item of the worlds (or the items named), with each player; the control last, so the newcomers start first. */
export function plan({ worlds = /** @type {string[]} */ ([]), items = /** @type {string[]} */ ([]), players = /** @type {string[]} */ ([...PLAYER_KINDS]) }) {
  const chosen = ITEMS.filter((i) => (items.length ? items.includes(i.id) : worlds.includes(i.world ?? '')));
  return players.flatMap((player) => chosen.map((item) => ({ item: item.id, player })));
}

function play(/** @type {string} */ item, /** @type {string} */ player, /** @type {string} */ round) {
  return new Promise((done) => {
    const child = spawn(process.execPath, [join(ROOT, 'scripts/playtest/run.mjs'), '--item', item, '--player', player, '--out', round, '--model', arg('--model', 'sonnet')], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
    let out = '';
    child.stdout.on('data', (d) => { out += d; });
    child.stderr.on('data', (d) => { out += d; });
    const timer = setTimeout(() => { try { process.kill(-child.pid, 'SIGTERM'); } catch { /* gone */ } }, RUN_MS);
    child.on('close', (code) => { clearTimeout(timer); done({ code, out: out.trim().slice(-600) }); });
  });
}

async function runBatch() {
  mkdirSync(OUT, { recursive: true });
  if (existsSync(PID) && alive()) throw new Error('a batch is already running');
  writeFileSync(PID, String(process.pid));
  rmSync(STOP, { force: true });
  const round = resolve(arg('--round', join(OUT, `round-${new Date().toISOString().slice(0, 10)}`)));
  const jobs = Number(arg('--jobs', 3));
  const queue = plan({ worlds: args('--world'), items: args('--items'), players: args('--players').length ? args('--players') : [...PLAYER_KINDS] })
    .filter((r) => { const run = readRun(join(round, r.item, r.player)); return !run || run.result === 'error'; });
  log(`round ${round}: ${queue.length} runs to play, ${jobs} at a time`);
  const errors = new Map();
  let pausedUntil = 0, broken = 0;
  const worker = async () => {
    while (queue.length && !existsSync(STOP) && broken < 8) {
      if (Date.now() < pausedUntil) { await sleep(30_000); continue; }
      const r = /** @type {{ item: string, player: string }} */ (queue.shift());
      const { code, out } = await play(r.item, r.player, round);
      const run = readRun(join(round, r.item, r.player));
      const why = run ? run.why : out;
      if ((!run || run.result === 'error') && LIMIT.test(why)) {
        log(`${r.item} (${r.player}): stopped by the plan or sign-in (${String(why).slice(-200)}); pausing`);
        pausedUntil = Date.now() + PAUSE_MS;
        broken += 1;
        queue.unshift(r);
        continue;
      }
      if (!run || run.result === 'error') {
        const n = (errors.get(`${r.item}/${r.player}`) ?? 0) + 1;
        errors.set(`${r.item}/${r.player}`, n);
        log(`${r.item} (${r.player}): run failed (exit ${code}) ${String(why).slice(-300)}`);
        if (n < MAX_ERRORS) queue.push(r);
        continue;
      }
      broken = 0;
      log(`${r.item} (${r.player}): ${run.result}${run.stuck.length ? ` at ${run.stuck.map((s) => s + 1).join(',')}` : ''}, ${run.actions} actions, ${run.minutes} min; ${queue.length} left`);
    }
  };
  await Promise.all(Array.from({ length: jobs }, worker));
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
