#!/usr/bin/env node
// A round's table, from its runs' result.json files (playtest-out/<round>/<item>/<player>/): one row an item, one column a player, then the
// UNCLEAR steps (a step the control did itself and a newcomer did not), then the runs and minutes per world. Plain markdown on stdout.
//   node scripts/playtest/summary.mjs playtest-out/<round>
import { existsSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readRun } from './results.mjs';
import { PLAYER_KINDS } from './players.mjs';
import { itemById } from './items.mjs';

const OWN = new Set(['unaided', 'confused']); // a step the player did itself

/** One run in a table cell, in plain words. */
export function cell(/** @type {any} */ run) {
  if (!run) return 'not run';
  if (run.result === 'error') return `error (${String(run.why).slice(0, 60)})`;
  const by = (/** @type {string} */ r) => (run.steps ?? []).filter((s) => s.result === r).map((s) => s.step + (run.group === 'story' ? 0 : 1));
  const helped = [...by('blocked'), ...by('game')];
  const gave = (run.barriers ?? []).filter((b) => b.gaveUp).map((b) => b.step + (run.group === 'story' ? 0 : 1));
  const parts = [run.done ? (helped.length ? 'finished with help' : 'finished') : `not finished (at step ${(run.stoppedAt?.step ?? 0) + (run.group === 'story' ? 0 : 1)})`];
  if (helped.length) parts.push(`stuck at ${helped.join(', ')}`);
  if (gave.length) parts.push(`gave up at ${gave.join(', ')}`);
  return `${parts.join('; ')}; ${run.actions} actions`;
}

/** The steps each newcomer did not do itself while the control did: [{ item, player, step, kind }]. A step is named by its kind (a story's cue key). */
export function unclearSteps(/** @type {Record<string, Record<string, any>>} */ byItem) {
  const out = [];
  for (const [item, runs] of Object.entries(byItem)) {
    const control = runs.control;
    if (!control || control.result === 'error') continue;
    const controlDid = new Set((control.steps ?? []).filter((s) => OWN.has(s.result)).map((s) => s.kind));
    for (const player of PLAYER_KINDS.filter((p) => p !== 'control')) {
      const run = runs[player];
      if (!run || run.result === 'error') continue;
      const own = new Set((run.steps ?? []).filter((s) => OWN.has(s.result)).map((s) => s.kind));
      const not = [...(run.steps ?? []).filter((s) => !OWN.has(s.result)).map((s) => s.kind), ...(run.done || !run.stoppedAt ? [] : [run.stoppedAt.kind])];
      for (const kind of new Set(not)) if (controlDid.has(kind) && !own.has(kind)) out.push({ item, player, kind, barrier: (run.barriers ?? []).find((b) => b.kind === kind) ?? null });
    }
  }
  return out;
}

export function readRound(/** @type {string} */ round) {
  /** @type {Record<string, Record<string, any>>} */ const byItem = {};
  for (const item of existsSync(round) ? readdirSync(round) : []) {
    for (const player of PLAYER_KINDS) {
      const run = readRun(join(round, item, player));
      if (run) (byItem[item] ??= {})[player] = run;
    }
  }
  return byItem;
}

export function summary(/** @type {string} */ round) {
  const byItem = readRound(round);
  const rows = Object.entries(byItem).map(([id, runs]) => `| ${itemById(id)?.world ?? itemById(id)?.place ?? '?'} | ${id} | ${PLAYER_KINDS.map((p) => cell(runs[p])).join(' | ')} |`);
  const unclear = unclearSteps(byItem).map((u) => `- ${u.item}, ${u.player}, step "${u.kind}": ${u.barrier ? `believed "${String(u.barrier.think ?? '').slice(0, 160)}"${u.barrier.gaveUp ? `; gave up: "${u.barrier.gaveUp}"` : ''}; picture ${u.barrier.picture}` : 'not reached or taken by the game'}`);
  const worlds = new Map();
  for (const runs of Object.values(byItem)) for (const run of Object.values(runs)) {
    const w = worlds.get(run.world) ?? { runs: 0, minutes: 0 };
    w.runs += 1; w.minutes += run.minutes ?? 0;
    worlds.set(run.world, w);
  }
  return ['| World | Item | Careful | Impatient | Control |', '|---|---|---|---|---|', ...rows, '', '## Unclear steps (the control did it, a newcomer did not)', '', ...(unclear.length ? unclear : ['None.']), '',
    '## Runs and minutes', '', ...[...worlds].map(([w, v]) => `- ${w}: ${v.runs} runs, ${Math.round(v.minutes)} minutes of play`)].join('\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) console.log(summary(resolve(process.argv[2] ?? 'playtest-out')));
