// Writes features/worlds.json, the world manifest (docs/new-world.md), from today's hand tables.
//
//   node scripts/manifest-from-today.mjs            print the manifest (compare it with the checked-in file)
//   node scripts/manifest-from-today.mjs --write    write features/worlds.json
//
// It made the first file. From now on the rows are edited by hand: a new world's row says what the world SHOULD have, and
// test/worldmanifest.test.js says which hand table is still missing its line. Re-writing the file from the tables would
// copy a forgotten line into the manifest as "not there", so read the diff if you ever do.
//
// Build-time only: nothing in src/ reads the manifest, and nothing here (or anywhere) writes a hand table from it.
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { AREA_ENTRY_MODULES } from '../src/world/areas.js';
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
import { STAGED_AREAS } from './buildjson.mjs';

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

// One row per line, sorted by id, with a blank line between rows: a new world adds two lines next to its id's neighbours (not 17 at the end), two
// pull requests that each touch a row touch different lines, and the file stays far under 800 lines (it was 766 with 45 worlds, one per 17 lines).
export function manifestText(rows = worldRows()) {
  return `{\n  "worlds": [\n${rows.map((r) => `    ${JSON.stringify(r)}`).join(',\n\n')}\n  ]\n}\n`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!process.argv.includes('--write')) process.stdout.write(manifestText());
  else {
    const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'features', 'worlds.json');
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, manifestText());
    console.log(`wrote ${out} (${worldRows().length} rows)`);
  }
}
