// Writes the world manifest (the cards' rows, features/worlds/<id>.json, "row"; docs/new-world.md) from today's hand tables.
//
//   node scripts/manifest-from-today.mjs            print the rows, one a line (compare them with the cards)
//   node scripts/manifest-from-today.mjs --write    write each card's "row" (the rest of a card is kept)
//
// It made the first file. From now on the rows are edited by hand: a new world's row says what the world SHOULD have, and
// test/worldmanifest.test.js says which hand table is still missing its line. Re-writing the file from the tables would
// copy a forgotten line into the manifest as "not there", so read the diff if you ever do.
//
// Build-time only: nothing in src/ reads the manifest, and nothing here (or anywhere) writes a hand table from it.
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { cardText, readCard, CARD_DIR } from './worldcards.mjs';
import { CATALOG } from '../src/progression.js';
import { defaultState } from '../src/progsanitize.js';
import { STORY_PLACE_IDS } from '../src/placestory/save.js';
import { PLACE_STORIES } from '../src/placestory/list.js';
import { PLACE_LOADERS } from '../src/jobs/places/registry.js';
import { TERRITORIES } from '../src/territories.js';
import { STREET_PLACES, GATE_PLACES, TOWN_PLACES } from '../src/worldmap.js';
import { regionOf } from '../src/regions.js';
import { PLACE_WORDS } from '../src/offclanwords.js';
import { DEN_HOP } from '../src/world/denflap.js';
import { STAGED_AREAS, AREA_ENTRY_MODULES } from './buildjson.mjs'; // (the table's areas and the registry's)

const MAP_TABLES = { TERRITORIES, STREET_PLACES, GATE_PLACES, TOWN_PLACES };

function mapNode(id) {
  for (const [table, list] of Object.entries(MAP_TABLES)) {
    const hit = list.find((p) => p.areaId === id);
    if (hit) return { node: hit.id, table };
  }
  return null;
}

// Where the name a child reads comes from: the word tables where they have the place, else the catalog row.
function nameKey(id, node) {
  const word = node?.node ?? id;
  if (Object.hasOwn(PLACE_WORDS, word)) return `PLACE_WORDS.${word}`;
  if (Object.hasOwn(CATALOG.areas, id)) return `CATALOG.areas.${id}.name`;
  return DEN_HOP.to === id ? 'DEN_HOP.name' : null;
}

function budget(id) {
  if (STAGED_AREAS.some((a) => a.id === id)) return 'staged';
  return id === 'garden' ? 'garden' : 'area';
}

function row(id) {
  const catalog = Object.hasOwn(CATALOG.areas, id) ? CATALOG.areas[id] : null;
  const map = mapNode(id);
  const story = Object.hasOwn(PLACE_STORIES, id) ? PLACE_STORIES[id] : null;
  // (keys in alphabetical order)
  return {
    budget: budget(id),
    flag: catalog?.flag ?? null,
    gate: catalog?.gate ?? null,
    id,
    jobs: Object.hasOwn(PLACE_LOADERS, id) ? `src/jobs/places/${id}.js` : null,
    map,
    modules: [...AREA_ENTRY_MODULES[id]],
    nameKey: nameKey(id, map),
    region: regionOf(id),
    storyPlace: !!story,
    storyRecord: story ? (story.record ?? id) : STORY_PLACE_IDS.includes(id) ? id : null,
    walksKey: Object.hasOwn(defaultState().walks, id) ? id : null,
  };
}

export const worldRows = () => Object.keys(AREA_ENTRY_MODULES).sort().map(row);

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!process.argv.includes('--write')) process.stdout.write(worldRows().map((r) => `${JSON.stringify(r)}\n`).join(''));
  else {
    const dir = join(dirname(fileURLToPath(import.meta.url)), '..', CARD_DIR);
    mkdirSync(dir, { recursive: true });
    for (const r of worldRows()) writeFileSync(join(dir, `${r.id}.json`), cardText({ ...(readCard(r.id) ?? {}), row: r }));
    console.log(`wrote the rows of ${worldRows().length} cards in ${dir}`);
  }
}
