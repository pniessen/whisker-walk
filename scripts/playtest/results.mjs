// One run's result on disk: <round>/<item>/<player>/result.json beside the run's pictures and logs (playtest-out/, never committed).
// summary.mjs reads them all into the round's table.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { triedWords } from './session.mjs';

export const LIMIT = /usage limit|rate.?limit|limit (reached|will reset)|hit your .*limit|overloaded|authenticat|not logged in|\/login/i;

/**
 * What one run says: 'passed' (every step by the player, none by the judge or the game), 'stuck', or 'error' (the run itself failed: it says nothing about the game).
 * @param {{ done: boolean, barriers: { step: number }[], steps?: { step: number, result: string }[], playerActions: number, stoppedAt?: { step: number } | null, error?: string | null }} judge
 */
export function classify(judge, /** @type {string | null} */ ended = null) {
  const stuck = [...new Set([...judge.barriers.map((b) => b.step), ...(judge.steps ?? []).filter((s) => s.result === 'game').map((s) => s.step)])].sort((a, b) => a - b);
  if (ended && LIMIT.test(ended) && !judge.done) return { result: 'error', stuck: [], why: ended };
  if (judge.done && !stuck.length) return { result: 'passed', stuck, why: '' };
  if (stuck.length) return { result: 'stuck', stuck, why: judge.done ? 'finished with help' : '' };
  // the player stopped by itself before the judge's count ran out
  if (judge.playerActions >= 10) return { result: 'stuck', stuck: [judge.stoppedAt?.step ?? 0], why: `the player stopped after ${judge.playerActions} actions${ended ? ` (${ended})` : ''}` };
  return { result: 'error', stuck: [], why: ended || `only ${judge.playerActions} actions` };
}

export const readRun = (/** @type {string} */ outDir) => {
  const file = join(outDir, 'result.json');
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null;
};

export function recordRun({ outDir, date, item, player, judge, usage, ended = null }) {
  const verdict = classify(judge, ended);
  const barriers = judge.barriers.map((b) => {
    const last = b.tried.at(-1) ?? {};
    return { step: b.step, kind: b.kind, gaveUp: b.gaveUp ?? null, meant: judge.meant?.[b.step - 1] ?? b.story?.words ?? null, think: last.think ?? null, see: last.see ?? null, screen: String(b.screen).slice(0, 900), tries: triedWords(b.tried), picture: b.picture, placed: !!b.placed, movedOn: b.movedOn ?? null, holding: b.holding ?? null, otherJob: b.otherJob ?? null };
  });
  const run = { item: item.id, world: item.world ?? item.place, group: item.group, player, date, ...verdict, done: judge.done, actions: judge.playerActions, minutes: judge.minutes ?? null, steps: judge.steps, keys: judge.keys ?? [], stoppedAt: judge.stoppedAt, gaveUp: judge.gaveUp ?? 0, barriers, pageErrors: judge.pageErrors ?? [], error: judge.error ?? null, usage: usage ?? null, ended };
  writeFileSync(join(outDir, 'result.json'), `${JSON.stringify(run, null, 1)}\n`);
  return run;
}
