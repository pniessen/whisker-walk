// Gap report over features/editions.json (the one feature list for every edition).
//
//   npm run editions                    every edition: what is missing, what is only behind a switch
//   npm run editions -- --edition swift one edition
//   npm run editions -- --md            write docs/editions.md from features/editions.json (generated; do not edit it by hand)
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { EDITIONS, loadList, loadCoreList, gaps, markdown } from './editionslib.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const args = process.argv.slice(2);
const only = args.includes('--edition') ? args[args.indexOf('--edition') + 1] : null;
if (only && !EDITIONS.includes(only)) { console.error(`unknown edition "${only}"; one of ${EDITIONS.join(', ')}`); process.exit(2); }
const list = loadList(root);
const g = gaps(list);
const eds = only ? [only] : EDITIONS;
const line = (e, ed) => `${e.id}: ${e.desc}${e.status && e.note ? ` (${e.note})` : ''}`;

if (args.includes('--md')) {
  const core = loadCoreList(root); // (the cards' lines are not on the page: a new world never edits it)
  writeFileSync(root + 'docs/editions.md', markdown(core));
  console.log(`wrote docs/editions.md (${core.entries.length} entries; ${list.entries.length - core.entries.length} more on the world cards)`);
} else {
  console.log(`${list.entries.length} entries`);
  for (const ed of eds) {
    console.log(`\n== ${ed}: ${g[ed].missing.length} missing, ${g[ed].flag.length} flag-only, ${g[ed].differs.length} differs`);
    for (const e of g[ed].missing) console.log(`  missing  ${line(e, ed)}`);
    for (const e of g[ed].flag) console.log(`  flag     ${line(e, ed)}`);
    for (const e of g[ed].differs) console.log(`  differs  ${e.id}: ${e.why[ed]}`);
  }
}
