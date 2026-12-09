#!/usr/bin/env node
// Puts the story and errand clarity scorecard together from the judge's sheets of marks:
//   <out>/scorecard-head.md   the written part (what repeats, the worst steps, against the cue language), by hand
//   <out>/scores/<id>.tsv     one line per step: id, step, title, A, B, C, what is seen (PASS / PARTIAL / FAIL / -)
// Writes <out>/scorecard.md (head, totals, then every step) and prints the totals.
//   node tools/verify/story-clarity-scorecard.mjs [--out <dir>]
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';

const i = process.argv.indexOf('--out');
const OUT = resolve(i > 0 ? process.argv[i + 1] : join(homedir(), 'tripq', 'out', 'story-clarity'));
const index = JSON.parse(readFileSync(join(OUT, 'index.json'), 'utf8'));
const GRADES = ['PASS', 'PARTIAL', 'FAIL'];
const kindOf = (id) => (id.startsWith('story-') ? 'Stories' : 'Errands and tallies');

const rows = readdirSync(join(OUT, 'scores')).filter((f) => f.endsWith('.tsv')).sort().flatMap((f) => readFileSync(join(OUT, 'scores', f), 'utf8')
  .split('\n').filter((l) => l.trim()).map((line) => { const [id, step, title, A, B, C, seen] = line.split('\t'); return { id, step, title, A, B, C, seen }; }))
  .filter((r) => /^\d/.test(r.step ?? ''));
for (const r of rows) for (const k of ['A', 'B', 'C']) if (![...GRADES, '-'].includes(r[k])) console.log(`odd mark: ${r.id} step ${r.step} ${k}=${r[k]}`);

const tally = (list) => {
  const line = (k, label) => {
    const n = GRADES.map((g) => list.filter((r) => r[k] === g).length);
    return `| ${label} | ${n.join(' | ')} | ${n.reduce((a, b) => a + b, 0)} |`;
  };
  return ['| | PASS | PARTIAL | FAIL | scored |', '|---|---|---|---|---|', line('A', 'A: first step clear'), line('B', 'B: something visibly changes'), line('C', 'C: next step clear')].join('\n');
};

const out = [];
const head = join(OUT, 'scorecard-head.md');
if (existsSync(head)) out.push(readFileSync(head, 'utf8').trim(), '');
out.push('## Totals', '');
for (const kind of ['Stories', 'Errands and tallies']) {
  const list = rows.filter((r) => kindOf(r.id) === kind);
  out.push(`### ${kind}: ${new Set(list.map((r) => r.id)).size} sheets, ${list.length} steps`, '', tally(list), '');
}
out.push('### Everything', '', tally(rows), '', '## Every sheet, every step', '', 'Sheets: `<id>.png` in this folder; single pictures in `shots/<id>/`; `index.json` lists them.');
for (const entry of index) {
  const mine = rows.filter((r) => r.id === entry.id).sort((a, b) => parseFloat(a.step) - parseFloat(b.step));
  out.push('', `### ${entry.id}: ${entry.title ?? ''}`, '');
  if (!mine.length) { out.push(`Not scored.${entry.error ? ` Capture error: ${entry.error.split('\n')[0]}` : ''}`); continue; }
  out.push('| step | what | A | B | C | what is seen |', '|---|---|---|---|---|---|', ...mine.map((r) => `| ${r.step} | ${r.title} | ${r.A === '-' ? '–' : r.A} | ${r.B === '-' ? '–' : r.B} | ${r.C === '-' ? '–' : r.C} | ${r.seen} |`));
  const missed = (entry.steps ?? []).map((s, k) => (s.credited === false ? k + 1 : 0)).filter(Boolean);
  if (missed.length) out.push('', `Not counted by the game as driven: step ${missed.join(', ')}.`);
}
const notes = readdirSync(join(OUT, 'scores')).filter((f) => f.endsWith('.notes.md')).sort();
if (notes.length) out.push('', '## Notes from the judging, sheet by sheet', '', ...notes.flatMap((f) => [`### ${f.replace('.notes.md', '')}`, '', readFileSync(join(OUT, 'scores', f), 'utf8').trim(), '']));
writeFileSync(join(OUT, 'scorecard.md'), out.join('\n') + '\n');

console.log(`${rows.length} steps scored on ${new Set(rows.map((r) => r.id)).size} sheets; ${index.length} sheets captured, ${index.filter((e) => e.error).length} with an error`);
console.log(tally(rows));
