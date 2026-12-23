#!/usr/bin/env node
// Writes docs/reviews/playtest/inventory.md from items.mjs:  node scripts/playtest/inventory.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { ITEMS, NOT_JUDGED } from './items.mjs';
import { WORLDS } from './worlds.mjs';
import { ALL_PLACES } from '../soak/save.mjs';

const HOW = (/** @type {import('./items.mjs').Item} */ i) => ({
  story: 'each step the story names (its own cue) and its end', job: 'every step of the job (the game\'s own step counter)', save: 'the saved story record', award: 'the award paid when it is done', errand: 'the errand\'s own state and its award', quest: 'the quest\'s state', goals: 'a tally marked done', scent: 'the three finds and the family at the rug',
})[i.watch.type];

export function inventory() {
  const out = ['# Play-test inventory: every story, job and errand', '',
    `Written by \`node scripts/playtest/inventory.mjs\` from \`scripts/playtest/items.mjs\`, which reads the game's own tables where it has them. ${ITEMS.length} items: ${ITEMS.filter((i) => i.released).length} released, ${ITEMS.filter((i) => !i.released).length} behind a flag. Released ones run first.`, ''];
  const count = new Map();
  for (const i of ITEMS) count.set(i.group, (count.get(i.group) ?? 0) + 1);
  out.push(`By kind: ${[...count].map(([g, n]) => `${g} ${n}`).join(', ')}.`, '');
  for (const place of [...new Set([...ALL_PLACES, ...WORLDS])]) {
    const here = ITEMS.filter((i) => i.place === place);
    if (!here.length) continue;
    out.push(`## ${place}`, '', '| Item | Kind | What it is | Released | The judge watches |', '|---|---|---|---|---|');
    for (const i of here) out.push(`| \`${i.id}\` | ${i.group} | ${i.name}${i.note ? ` (${i.note})` : ''} | ${i.released ? 'yes' : `no (\`?${Object.keys(i.query ?? {}).join('`, `?')}\`)`} | ${HOW(i)} |`);
    out.push('');
  }
  out.push('## Not judged', '', 'Listed so that nothing is silently left out.', '', '| What | Why |', '|---|---|', ...NOT_JUDGED.map(([a, b]) => `| ${a} | ${b} |`), '',
    '## How an item is set up', '',
    '- A fresh save with every place open and the first walk done. Other places\' stories are marked told, so jobs are dealt.',
    '- A job or an errand is watched alone: the other jobs and errands of its kind are not laid out that walk. A player therefore never has to choose between troubles; the place\'s own animals, people and activities are all still there.',
    '- A story is seeded where its earlier parts would leave it (the Long Dry, Mochi, an errand of the day: the walk count that deals it).',
    '- A new world (`scripts/playtest/worlds.mjs`) is her first walk there. Its story is played from arrival with everything laid out as on a real walk (its jobs and errands too); its jobs and errands are then played one at a time, with its story told where the story saves.',
    '- A newcomer is told nothing about the item: `scripts/playtest/player.md` (careful) and `player-impatient.md` (impatient). The control player (`player-control.md`) is told each step; its runs are kept apart.');
  return `${out.join('\n')}\n`;
}

const dir = resolve(new URL('../..', import.meta.url).pathname, 'docs/reviews/playtest');
mkdirSync(dir, { recursive: true });
writeFileSync(join(dir, 'inventory.md'), inventory());
console.log(`${ITEMS.length} items -> docs/reviews/playtest/inventory.md`);
