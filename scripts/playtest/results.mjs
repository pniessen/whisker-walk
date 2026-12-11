// One item's results on disk: docs/reviews/playtest/items/<id>.json (what the summary reads) and <id>.md (what a person reads),
// both added to at every run, with the first barrier's picture of each item in pictures/.
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { report } from './report.mjs';

export const LIMIT = /usage limit|rate.?limit|limit (reached|will reset)|hit your .*limit|overloaded|authenticat|not logged in|\/login/i;

/** What one run says: 'passed' (no step needed the judge), 'stuck', or 'error' (the run itself failed: it says nothing about the game). */
export function classify(/** @type {{ done: boolean, barriers: { step: number }[], playerActions: number, stoppedAt?: { step: number } | null, error?: string | null }} */ judge, /** @type {string | null} */ ended = null) {
  const stuck = judge.barriers.map((b) => b.step);
  if (ended && LIMIT.test(ended) && !judge.done) return { result: 'error', stuck: [], why: ended };
  if (judge.done && !stuck.length) return { result: 'passed', stuck, why: '' };
  if (stuck.length) return { result: 'stuck', stuck, why: '' };
  // the player stopped by itself before the judge's count ran out
  if (judge.playerActions >= 10) return { result: 'stuck', stuck: [judge.stoppedAt?.step ?? 0], why: `the player stopped after ${judge.playerActions} actions${ended ? ` (${ended})` : ''}` };
  return { result: 'error', stuck: [], why: ended || `only ${judge.playerActions} actions` };
}

export const readResults = (/** @type {string} */ docs, /** @type {string} */ id) => {
  const file = join(docs, 'items', `${id}.json`);
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : { id, runs: [] };
};

/** The runs that had the player's wish, and those that did not (every run of the first round). Failed runs say nothing. */
export const splitRuns = (/** @type {{ result: string, wish?: string | null }[]} */ runs) => ({ wished: runs.filter((r) => r.wish), unwished: runs.filter((r) => !r.wish) });

/** The step of one item stopped it in two runs or more ('repeatedly'), or it was stuck ('once'), or its first good run passed. */
function verdictOf(/** @type {{ result: string, stuck: number[] }[]} */ runs) {
  const good = runs.filter((r) => r.result !== 'error');
  if (!good.length) return 'not run';
  if (good[0].result === 'passed') return 'passed';
  const seen = new Map();
  for (const r of good) for (const s of new Set(r.stuck)) seen.set(s, (seen.get(s) ?? 0) + 1);
  return [...seen.values()].some((n) => n > 1) ? 'stuck repeatedly' : 'stuck once';
}

/**
 * The two numbers of one item. DISCOVERY, from the runs with no wish: `found` (it got the item going, or finished it) and
 * `foundAndDone`. DOING, from any run: `done` (finished without a barrier once, wanting it or not). `unwished` and `wished` are
 * each a verdict; an item that passed with no wish is not played again, so its wished verdict is "passed" too.
 */
export function measures(/** @type {{ result: string, stuck: number[], wish?: string | null, steps?: { step: number, result: string }[] }[]} */ runs) {
  const { wished, unwished } = splitRuns(runs);
  const passed = (/** @type {{ result: string }} */ r) => r.result === 'passed';
  const before = verdictOf(unwished);
  return {
    found: unwished.some((r) => passed(r) || !!r.steps?.some((s) => s.step === 0 && s.result !== 'blocked')),
    foundAndDone: unwished.some(passed),
    done: runs.some(passed),
    unwished: before,
    wished: before === 'passed' ? 'passed' : verdictOf(wished),
  };
}

export function recordRun({ docs, outDir, date, item, judge, usage, ended = null, wish = /** @type {string | null} */ (null) }) {
  mkdirSync(join(docs, 'items'), { recursive: true });
  mkdirSync(join(docs, 'pictures'), { recursive: true });
  const all = readResults(docs, item.id);
  const n = all.runs.length + 1;
  const verdict = classify(judge, ended);
  const barriers = judge.barriers.map((b, i) => {
    const last = b.tried.at(-1) ?? {};
    let picture = null;
    // one picture an item for each stuck step: the first time it is met
    const name = `${item.id}-step${b.step + 1}${wish ? '-wish' : ''}.jpg`;
    if (verdict.result !== 'error') {
      if (!existsSync(join(docs, 'pictures', name))) copyFileSync(join(outDir, b.picture), join(docs, 'pictures', name));
      picture = name;
    }
    b.picture = picture ? `![barrier ${i + 1}](../pictures/${picture})` : '(none)';
    return { step: b.step, kind: b.kind, meant: judge.meant?.[b.step - 1] ?? null, think: last.think ?? null, see: last.see ?? null, screen: String(b.screen).slice(0, 700), tries: b.tried.map((t) => `${t.tool} ${Object.values(t.input ?? {}).join(' ')}`.trim()).join(', '), picture, gate: b.gate ?? [], holding: b.holding ?? null, otherJob: b.otherJob ?? null };
  });
  const run = { n, date, wish, ...verdict, done: judge.done, actions: judge.playerActions, steps: judge.steps, barriers, pageErrors: judge.pageErrors ?? [], error: judge.error ?? null };
  all.runs.push(run);
  writeFileSync(join(docs, 'items', `${item.id}.json`), `${JSON.stringify(all, null, 1)}\n`);
  const md = report({ date, judge, usage: usage ? { ...usage } : null, wish })
    .replace(/^# .*/, `## Run ${n}, ${date}: ${verdict.result}${verdict.why ? ` (${verdict.why})` : ''}`)
    .replace(/Tokens: [^\n]*?\)\./, '').replace(/Tokens: unknown\./, '')
    .replace(/^## (Steps|Barriers|Page errors)/gm, '### $1').replace(/^### Barrier (\d)/gm, '#### Barrier $1')
    .split('\n').filter((l) => !/^- (In plain words|Suggested fix): _to be written_$/.test(l)).join('\n');
  const mdFile = join(docs, 'items', `${item.id}.md`);
  const head = `# ${item.id}: ${item.name} (${item.place})\n`;
  writeFileSync(mdFile, `${existsSync(mdFile) ? readFileSync(mdFile, 'utf8') : head}\n${md}\n`);
  return run;
}
