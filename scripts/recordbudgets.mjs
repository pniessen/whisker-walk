// Edits one row of the per-area build ceilings that test/budget.test.js reads, so a merge no longer conflicts on that test file:
//   node scripts/recordbudgets.mjs <area> <meshes> <casters> <triangles> ["history note to append"]
// Run this on purpose when a milestone grows an area, and say why in the commit message.
// Ceilings are upper bounds only: set them at the measured numbers +12% (the usual
// ruling) and read the measured numbers from `npx vitest run test/budget.test.js`.
// A world in the registry (src/world/registry/<id>.js) keeps its row on its own card, features/worlds/<id>.json ("budget"): written there, so a new world's
// row touches no shared file, and the test builds it from its registry file. Any other area's row is in test/fixtures/area-budgets.json, and a new one of
// those is added there AND to AREA_BUILDERS in test/budget.test.js.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { cardText } from './worldcards.mjs';

const [name, m, c, t, ...note] = process.argv.slice(2);
if (!name || [m, c, t].some((v) => !Number.isFinite(Number(v)))) {
  console.error('usage: node scripts/recordbudgets.mjs <area> <meshes> <casters> <triangles> ["note"]');
  process.exit(1);
}
const cardFile = new URL(`../features/worlds/${name}.json`, import.meta.url);
const inRegistry = existsSync(new URL(`../src/world/registry/${name}.js`, import.meta.url));
const file = new URL('../test/fixtures/area-budgets.json', import.meta.url);
const data = JSON.parse(readFileSync(file, 'utf8'));
let row = data.areas.find((r) => r.name === name);
let card = null;
if (!row && inRegistry) {
  card = JSON.parse(readFileSync(cardFile, 'utf8'));
  row = card.budget ?? { meshes: 0, casters: 0, triangles: 0, note: '' };
} else if (!row) {
  // a new area goes next to its neighbour by name (not at the end), so two new worlds' rows land apart and their pull requests merge cleanly
  row = { name, meshes: 0, casters: 0, triangles: 0, note: '' };
  const next = data.areas.filter((r) => r.name > name).sort((a, b) => (a.name < b.name ? -1 : 1))[0];
  const prev = data.areas.filter((r) => r.name < name).sort((a, b) => (a.name < b.name ? -1 : 1)).pop();
  const at = next ? data.areas.indexOf(next) : prev ? data.areas.indexOf(prev) + 1 : data.areas.length;
  data.areas.splice(at, 0, row);
}
const was = `${row.meshes} / ${row.casters} / ${row.triangles}`;
Object.assign(row, { meshes: Number(m), casters: Number(c), triangles: Number(t) });
if (note.length) row.note = `${row.note} ${note.join(' ')}`.trim();
if (card) {
  writeFileSync(cardFile, cardText({ ...card, budget: row }));
  console.log(`${name}: ${was} -> ${m} / ${c} / ${t}: wrote features/worlds/${name}.json`);
} else {
  writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
  console.log(`${name}: ${was} -> ${m} / ${c} / ${t}: wrote test/fixtures/area-budgets.json`);
}
