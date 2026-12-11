#!/usr/bin/env node
// The two numbers over every item's runs, for SUMMARY.md:  node scripts/playtest/summary.mjs
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ITEMS } from './items.mjs';
import { measures, readResults } from './results.mjs';
import { wishFor } from './wish.mjs';

const KINDS = ['story', 'job', 'errand of the day', 'finds', 'neighbour quest', 'daily tallies', 'errand'];
const VERDICTS = ['passed', 'stuck once', 'stuck repeatedly', 'not run'];
const table = (/** @type {string[]} */ head, /** @type {(string | number)[][]} */ rows) => [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.join(' | ')} |`)].join('\n');

export function tables(/** @type {string} */ docs) {
  const rows = ITEMS.map((item) => {
    const { runs } = readResults(docs, item.id);
    return { item, runs, ...measures(runs) };
  });
  const per = (/** @type {(r: typeof rows) => (string | number)[]} */ cells) => [...KINDS.map((k) => [k, ...cells(rows.filter((r) => r.item.group === k))]), ['**all**', ...cells(rows)]];
  const count = (/** @type {typeof rows} */ list, /** @type {(r: (typeof rows)[number]) => boolean} */ f) => list.filter(f).length;
  const numbers = table(['Kind', 'Items', 'Found with no wish', 'Found and finished with no wish', 'Finished once (wished or not)'],
    per((l) => [l.length, count(l, (r) => r.found), count(l, (r) => r.foundAndDone), count(l, (r) => r.done)]));
  const verdicts = table(['Kind', ...VERDICTS.map((v) => `No wish: ${v}`), ...VERDICTS.map((v) => `With wish: ${v}`)],
    per((l) => [...VERDICTS.map((v) => count(l, (r) => r.unwished === v)), ...VERDICTS.map((v) => count(l, (r) => r.wished === v))]));
  const stuckAt = (/** @type {(typeof rows)[number]} */ r) => {
    const runs = r.runs.filter((x) => x.wish && x.result !== 'error');
    const steps = [...new Set(runs.flatMap((x) => x.stuck))].sort((a, b) => a - b);
    return steps.map((s) => `${s + 1} (${runs.filter((x) => x.stuck.includes(s)).length}/${runs.length})`).join(', ');
  };
  const each = table(['Item', 'Wish', 'Found with no wish', 'With the wish', 'Stuck at step with the wish (runs stuck / runs)'],
    rows.map((r) => [`[${r.item.id}](items/${r.item.id}.md)`, wishFor(r.item), r.found ? 'yes' : 'no', r.wished, stuckAt(r)]));
  const still = rows.filter((r) => r.wished === 'stuck repeatedly').map((r) => r.item.id);
  return { numbers, verdicts, each, still };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const t = tables(resolve(new URL('../..', import.meta.url).pathname, join('docs/reviews/playtest')));
  console.log([t.numbers, t.verdicts, t.each, t.still.join(', ')].join('\n\n'));
}
