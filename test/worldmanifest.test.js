// The world manifest's contract (docs/new-world.md): features/worlds.json and the hand tables must name the same worlds.
// It only COMPARES. No table is built from the manifest, and in particular not the save's `walks` keys or STORY_PLACE_IDS:
// those allow-lists decide what a child's save may hold and stay written by hand.
//
// A failure says which line is missing from which file. A table a world rightly has no line in goes in KNOWN_GAPS, with why.
import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { readSource } from './helpers/readsrc.js';
import { AREA_LOADERS, AREA_ENTRY_MODULES } from '../src/world/areas.js';
import { CATALOG } from '../src/progression.js';
import { defaultState } from '../src/progsanitize.js';
import { RESERVED_PLACE_IDS } from '../src/reservedplaces.js';
import { STORY_PLACE_IDS } from '../src/placestory/save.js';
import { PLACE_STORIES } from '../src/placestory/list.js';
import { JOB_PLACES, DEV_JOB_PLACES } from '../src/jobs/jobflag.js';
import { PLACE_LOADERS } from '../src/jobs/places/registry.js';
import { TERRITORIES, LAND } from '../src/territories.js';
import { FLAG_PLACES, FLAG_LAND, FLAG_IDS } from '../src/flagplaces.js';
import { LAYOUT, STREET_PLACES, GATE_PLACES, TOWN_PLACES, STREET_LAND, GATE_LAND, TOWN_LAND } from '../src/worldmap.js';
import { REGIONS } from '../src/regions.js';
import { ICON, STREET_ICON } from '../src/ui/territorymap.js';
import { PLACE_WORDS as CLAN_PLACE_WORDS } from '../src/clanwords.js';
import { PLACE_WORDS as OFF_PLACE_WORDS } from '../src/offclanwords.js';
import { DEN_HOP } from '../src/world/denflap.js';
import { STAGED_AREAS } from '../scripts/buildjson.mjs';
import { manifestText } from '../scripts/manifest-from-today.mjs';

const FILE = 'features/worlds.json';
const TEXT = readFileSync(new URL(`../${FILE}`, import.meta.url), 'utf8');
/** @type {import('../src/types/worlds').WorldRow[]} */
const ROWS = JSON.parse(TEXT).worlds;
const IDS = ROWS.map((r) => r.id);

const FIELDS = ['budget', 'flag', 'gate', 'id', 'jobs', 'map', 'modules', 'nameKey', 'region', 'storyPlace', 'storyRecord', 'walksKey'];
const MAP_TABLES = { TERRITORIES, STREET_PLACES, GATE_PLACES, TOWN_PLACES, FLAG_PLACES }; // (FLAG_PLACES: the places a ?switch keeps off the map, src/flagplaces.js)
const nodeOf = (id) => ROWS.find((r) => r.id === id)?.map?.node ?? id; // (the Neighbourhood is 'town' on the map)
const unbuilt = (id) => RESERVED_PLACE_IDS.includes(id) && !IDS.includes(id); // the save keeps its id before its world has a row

// One entry per hand table that every world has a line in. `ids` reads the table as it is today.
const TABLES = [
  { key: 'loader', file: 'src/world/areas.js', table: 'AREA_LOADERS', ids: () => Object.keys(AREA_LOADERS) },
  { key: 'modules', file: 'src/world/areas.js', table: 'AREA_ENTRY_MODULES', ids: () => Object.keys(AREA_ENTRY_MODULES) },
  { key: 'catalog', file: 'src/progcatalogue.js', table: 'CATALOG.areas', ids: () => Object.keys(CATALOG.areas) },
  { key: 'walks', file: 'src/progsanitize.js', table: 'defaultState().walks', ids: () => Object.keys(defaultState().walks).filter((k) => !unbuilt(k)) },
  { key: 'region', file: 'src/regions.js', table: 'REGIONS members', ids: () => REGIONS.flatMap((r) => [...r.members]) },
  { key: 'map', file: 'src/worldmap.js or src/territories.js', table: 'TERRITORIES / STREET_PLACES / GATE_PLACES / TOWN_PLACES / FLAG_PLACES', ids: () => Object.values(MAP_TABLES).flatMap((l) => l.map((p) => p.areaId)) },
  { key: 'layout', file: 'src/worldmap.js', table: 'LAYOUT', ids: () => [...Object.keys(LAYOUT), ...FLAG_IDS], as: nodeOf },
  { key: 'land', file: 'src/worldmap.js or src/territories.js', table: 'LAND / STREET_LAND / GATE_LAND / TOWN_LAND', ids: () => Object.keys({ ...LAND, ...STREET_LAND, ...GATE_LAND, ...TOWN_LAND, ...FLAG_LAND }), as: nodeOf },
  { key: 'icon', file: 'src/ui/territorymap.js', table: 'ICON / STREET_ICON', ids: () => Object.keys({ ...ICON, ...STREET_ICON }), as: nodeOf },
  { key: 'jobplaces', file: 'src/jobs/jobflag.js', table: 'JOB_PLACES', ids: () => [...JOB_PLACES, ...DEV_JOB_PLACES] },
  { key: 'jobloader', file: 'src/jobs/places/registry.js', table: 'PLACE_LOADERS', ids: () => Object.keys(PLACE_LOADERS) },
  { key: 'picture', file: 'public/places/', table: '<id>.jpg', ids: () => pictures('public/places', '.jpg') },
  { key: 'thumb', file: 'public/places/thumb/, baked by scripts/bake-places.mjs', table: '<id>.webp', ids: () => pictures('public/places/thumb', '.webp') },
];
function pictures(dir, ext) {
  return readdirSync(new URL(`../${dir}`, import.meta.url)).filter((f) => f.endsWith(ext)).map((f) => f.slice(0, -ext.length));
}

// A world that rightly has no line somewhere: 'id' -> { table key: why }. An entry that stops being true fails the test.
const HOME = 'home, not a place to unlock: built from the home screen';
const UPSTAIRS = 'the den\'s Upstairs (?upstairs=1): a room behind the den\'s north door, no catalog row, map entry, picture or walk count';
const FLAP = 'the Secret Garden: reached only by the den\'s hidden cat flap, so that it stays a secret';
const SKYREACH = 'Skyreach: on the maps only behind ?skyreach=1 (map step); no jobs yet';
const DEVSWITCH = (/** @type {string} */ sw) => `a dev-switch world (?${sw}=1, src/devworlds.js): no catalog row, map entry, picture or walk count until the owner puts it on the map`;
// A world on the maps only while its switch is in the address (the map step): its catalog row, region, map place, spot, land and icon are spread into those tables at load only with ?<id>=1 (test/dunesmap.test.js reads them with it on), so with the switch off nothing of it is in them.
const MAPSTEP = (/** @type {string} */ sw) => `on the maps only with ?${sw}=1 in the address (tables spread at load; the map step): the switch-off tables are byte-for-byte as before`;
/** @type {Record<string, Record<string, string>>} */
const KNOWN_GAPS = {
  fjord: { // (scripts/newworld.mjs writes this entry)
    catalog: DEVSWITCH('fjord'), region: DEVSWITCH('fjord'), map: DEVSWITCH('fjord'), layout: DEVSWITCH('fjord'), land: DEVSWITCH('fjord'), icon: DEVSWITCH('fjord'),
    jobplaces: DEVSWITCH('fjord'), jobloader: DEVSWITCH('fjord'), picture: DEVSWITCH('fjord'), thumb: DEVSWITCH('fjord'),
  },
  kettle: { // (scripts/newworld.mjs writes this entry)
    catalog: DEVSWITCH('kettle'), region: DEVSWITCH('kettle'), map: DEVSWITCH('kettle'), layout: DEVSWITCH('kettle'), land: DEVSWITCH('kettle'), icon: DEVSWITCH('kettle'),
    jobplaces: DEVSWITCH('kettle'), jobloader: DEVSWITCH('kettle'), picture: DEVSWITCH('kettle'), thumb: DEVSWITCH('kettle'),
  },
  sunreed: { // (scripts/newworld.mjs writes this entry)
    catalog: DEVSWITCH('sunreed'), region: DEVSWITCH('sunreed'), map: DEVSWITCH('sunreed'), layout: DEVSWITCH('sunreed'), land: DEVSWITCH('sunreed'), icon: DEVSWITCH('sunreed'),
    jobplaces: DEVSWITCH('sunreed'), jobloader: DEVSWITCH('sunreed'), picture: DEVSWITCH('sunreed'), thumb: DEVSWITCH('sunreed'),
  },
  cenote: { // (scripts/newworld.mjs writes this entry)
    catalog: DEVSWITCH('cenote'), region: DEVSWITCH('cenote'), map: DEVSWITCH('cenote'), layout: DEVSWITCH('cenote'), land: DEVSWITCH('cenote'), icon: DEVSWITCH('cenote'),
    jobplaces: DEVSWITCH('cenote'), jobloader: DEVSWITCH('cenote'), picture: DEVSWITCH('cenote'), thumb: DEVSWITCH('cenote'),
  },
  windisle: { // (scripts/newworld.mjs writes this entry)
    catalog: DEVSWITCH('windisle'), region: DEVSWITCH('windisle'), map: DEVSWITCH('windisle'), layout: DEVSWITCH('windisle'), land: DEVSWITCH('windisle'), icon: DEVSWITCH('windisle'),
    jobplaces: DEVSWITCH('windisle'), jobloader: DEVSWITCH('windisle'), picture: DEVSWITCH('windisle'), thumb: DEVSWITCH('windisle'),
  },
  chimneyvale: { // (scripts/newworld.mjs writes this entry)
    catalog: DEVSWITCH('chimneyvale'), region: DEVSWITCH('chimneyvale'), map: DEVSWITCH('chimneyvale'), layout: DEVSWITCH('chimneyvale'), land: DEVSWITCH('chimneyvale'), icon: DEVSWITCH('chimneyvale'),
    jobplaces: DEVSWITCH('chimneyvale'), jobloader: DEVSWITCH('chimneyvale'), picture: DEVSWITCH('chimneyvale'), thumb: DEVSWITCH('chimneyvale'),
  },
  lavender: { // (scripts/newworld.mjs writes this entry)
    catalog: DEVSWITCH('lavender'), region: DEVSWITCH('lavender'), map: DEVSWITCH('lavender'), layout: DEVSWITCH('lavender'), land: DEVSWITCH('lavender'), icon: DEVSWITCH('lavender'),
    jobplaces: DEVSWITCH('lavender'), jobloader: DEVSWITCH('lavender'), picture: DEVSWITCH('lavender'), thumb: DEVSWITCH('lavender'),
  },
  silverleaf: { // (scripts/newworld.mjs writes this entry)
    catalog: DEVSWITCH('silverleaf'), region: DEVSWITCH('silverleaf'), map: DEVSWITCH('silverleaf'), layout: DEVSWITCH('silverleaf'), land: DEVSWITCH('silverleaf'), icon: DEVSWITCH('silverleaf'),
    jobplaces: DEVSWITCH('silverleaf'), jobloader: DEVSWITCH('silverleaf'), picture: DEVSWITCH('silverleaf'), thumb: DEVSWITCH('silverleaf'),
  },
  kettlequay: { // (scripts/newworld.mjs writes this entry)
    catalog: DEVSWITCH('kettlequay'), region: DEVSWITCH('kettlequay'), map: DEVSWITCH('kettlequay'), layout: DEVSWITCH('kettlequay'), land: DEVSWITCH('kettlequay'), icon: DEVSWITCH('kettlequay'),
    jobplaces: DEVSWITCH('kettlequay'), jobloader: DEVSWITCH('kettlequay'), picture: DEVSWITCH('kettlequay'), thumb: DEVSWITCH('kettlequay'),
  },
  alpine: { // (scripts/newworld.mjs writes this entry)
    catalog: DEVSWITCH('alpine'), region: DEVSWITCH('alpine'), map: DEVSWITCH('alpine'), layout: DEVSWITCH('alpine'), land: DEVSWITCH('alpine'), icon: DEVSWITCH('alpine'),
    jobplaces: DEVSWITCH('alpine'), jobloader: DEVSWITCH('alpine'), picture: DEVSWITCH('alpine'), thumb: DEVSWITCH('alpine'),
  },
  souk: { // (scripts/newworld.mjs writes this entry)
    catalog: DEVSWITCH('souk'), region: DEVSWITCH('souk'), map: DEVSWITCH('souk'), layout: DEVSWITCH('souk'), land: DEVSWITCH('souk'), icon: DEVSWITCH('souk'),
    jobplaces: DEVSWITCH('souk'), jobloader: DEVSWITCH('souk'), picture: DEVSWITCH('souk'), thumb: DEVSWITCH('souk'),
  },
  bamboo: { // (scripts/newworld.mjs writes this entry)
    catalog: DEVSWITCH('bamboo'), region: DEVSWITCH('bamboo'), map: DEVSWITCH('bamboo'), layout: DEVSWITCH('bamboo'), land: DEVSWITCH('bamboo'), icon: DEVSWITCH('bamboo'),
    jobplaces: DEVSWITCH('bamboo'), jobloader: DEVSWITCH('bamboo'), picture: DEVSWITCH('bamboo'), thumb: DEVSWITCH('bamboo'),
  },
  wattle: { // (scripts/newworld.mjs writes this entry)
    catalog: DEVSWITCH('wattle'), region: DEVSWITCH('wattle'), map: DEVSWITCH('wattle'), layout: DEVSWITCH('wattle'), land: DEVSWITCH('wattle'), icon: DEVSWITCH('wattle'),
    jobplaces: DEVSWITCH('wattle'), jobloader: DEVSWITCH('wattle'), picture: DEVSWITCH('wattle'), thumb: DEVSWITCH('wattle'),
  },
  polder: { // (scripts/newworld.mjs writes this entry)
    catalog: DEVSWITCH('polder'), region: DEVSWITCH('polder'), map: DEVSWITCH('polder'), layout: DEVSWITCH('polder'), land: DEVSWITCH('polder'), icon: DEVSWITCH('polder'),
    jobplaces: DEVSWITCH('polder'), jobloader: DEVSWITCH('polder'), picture: DEVSWITCH('polder'), thumb: DEVSWITCH('polder'),
  },
  dunes: { // (scripts/newworld.mjs writes this entry)
    catalog: MAPSTEP('dunes'), region: MAPSTEP('dunes'), map: MAPSTEP('dunes'), layout: MAPSTEP('dunes'), land: MAPSTEP('dunes'), icon: MAPSTEP('dunes'),
    jobplaces: DEVSWITCH('dunes'), jobloader: DEVSWITCH('dunes'),
  },
  granite: { // (Granite Valley's map step; docs/new-world.md)
    catalog: MAPSTEP('granite'), region: MAPSTEP('granite'), map: MAPSTEP('granite'), layout: MAPSTEP('granite'), land: MAPSTEP('granite'), icon: MAPSTEP('granite'),
  },
  greatwall: { // (scripts/newworld.mjs writes this entry)
    catalog: MAPSTEP('greatwall'), region: MAPSTEP('greatwall'), map: MAPSTEP('greatwall'), layout: MAPSTEP('greatwall'), land: MAPSTEP('greatwall'), icon: MAPSTEP('greatwall'),
    jobplaces: DEVSWITCH('greatwall'), jobloader: DEVSWITCH('greatwall'),
  },
  arches: { // (scripts/newworld.mjs writes this entry)
    catalog: DEVSWITCH('arches'), region: DEVSWITCH('arches'), map: DEVSWITCH('arches'), layout: DEVSWITCH('arches'), land: DEVSWITCH('arches'), icon: DEVSWITCH('arches'),
    jobplaces: DEVSWITCH('arches'), jobloader: DEVSWITCH('arches'), picture: DEVSWITCH('arches'), thumb: DEVSWITCH('arches'),
  },
  aurora: { // (scripts/newworld.mjs writes this entry)
    catalog: DEVSWITCH('aurora'), walks: DEVSWITCH('aurora'), region: DEVSWITCH('aurora'), map: DEVSWITCH('aurora'), layout: DEVSWITCH('aurora'), land: DEVSWITCH('aurora'),
    icon: DEVSWITCH('aurora'), jobplaces: DEVSWITCH('aurora'), jobloader: DEVSWITCH('aurora'), picture: DEVSWITCH('aurora'), thumb: DEVSWITCH('aurora'),
  },
  venice: { // (scripts/newworld.mjs writes this entry)
  },
  bonebrook: { // (its map step spreads the catalog row, region, map, layout, land and icon in only with ?bonebrook=1; its jobs are a later slice)
    catalog: MAPSTEP('bonebrook'), region: MAPSTEP('bonebrook'), map: MAPSTEP('bonebrook'), layout: MAPSTEP('bonebrook'), land: MAPSTEP('bonebrook'), icon: MAPSTEP('bonebrook'),
    jobplaces: DEVSWITCH('bonebrook'), jobloader: DEVSWITCH('bonebrook'),
  },
  skyreach: {
    jobplaces: SKYREACH, jobloader: SKYREACH,
  },
  lakefen: { // (scripts/newworld.mjs writes this entry; on for everyone since 2026-12-19, so only its jobs are still to come)
    jobplaces: DEVSWITCH('lakefen'), jobloader: DEVSWITCH('lakefen'),
  },
  hollow: { // (scripts/newworld.mjs writes this entry)
    catalog: DEVSWITCH('hollow'), region: DEVSWITCH('hollow'), map: DEVSWITCH('hollow'), layout: DEVSWITCH('hollow'), land: DEVSWITCH('hollow'),
    icon: DEVSWITCH('hollow'), jobplaces: DEVSWITCH('hollow'), jobloader: DEVSWITCH('hollow'), picture: DEVSWITCH('hollow'), thumb: DEVSWITCH('hollow'),
  },
  savanna: { // (slice 2a has its place jobs; scripts/newworld.mjs writes this entry)
    catalog: DEVSWITCH('savanna'), region: DEVSWITCH('savanna'), map: DEVSWITCH('savanna'), layout: DEVSWITCH('savanna'), land: DEVSWITCH('savanna'),
    icon: DEVSWITCH('savanna'), picture: DEVSWITCH('savanna'), thumb: DEVSWITCH('savanna'),
  },
  canallock: { // (scripts/newworld.mjs writes this entry)
    catalog: DEVSWITCH('canallock'), region: DEVSWITCH('canallock'), map: DEVSWITCH('canallock'), layout: DEVSWITCH('canallock'), land: DEVSWITCH('canallock'), icon: DEVSWITCH('canallock'),
    jobplaces: DEVSWITCH('canallock'), jobloader: DEVSWITCH('canallock'), picture: DEVSWITCH('canallock'), thumb: DEVSWITCH('canallock'),
  },
  canyon: { // (scripts/newworld.mjs writes this entry)
    catalog: DEVSWITCH('canyon'), region: DEVSWITCH('canyon'), map: DEVSWITCH('canyon'), layout: DEVSWITCH('canyon'), land: DEVSWITCH('canyon'), icon: DEVSWITCH('canyon'),
    jobplaces: DEVSWITCH('canyon'), jobloader: DEVSWITCH('canyon'), picture: DEVSWITCH('canyon'), thumb: DEVSWITCH('canyon'),
  },
  castlehill: { // (scripts/newworld.mjs writes this entry)
    catalog: DEVSWITCH('castlehill'), region: DEVSWITCH('castlehill'), map: DEVSWITCH('castlehill'), layout: DEVSWITCH('castlehill'), land: DEVSWITCH('castlehill'), icon: DEVSWITCH('castlehill'),
    jobplaces: DEVSWITCH('castlehill'), jobloader: DEVSWITCH('castlehill'), picture: DEVSWITCH('castlehill'), thumb: DEVSWITCH('castlehill'),
  },
  clockbend: { // (scripts/newworld.mjs writes this entry)
    catalog: DEVSWITCH('clockbend'), region: DEVSWITCH('clockbend'), map: DEVSWITCH('clockbend'), layout: DEVSWITCH('clockbend'), land: DEVSWITCH('clockbend'), icon: DEVSWITCH('clockbend'),
    jobplaces: DEVSWITCH('clockbend'), jobloader: DEVSWITCH('clockbend'), picture: DEVSWITCH('clockbend'), thumb: DEVSWITCH('clockbend'),
  },
  den: {
    catalog: HOME, region: HOME, map: HOME, layout: HOME, land: HOME, icon: HOME, jobplaces: `${HOME}; jobs never apply in the den`, jobloader: HOME,
  },
  upstairs: {
    catalog: UPSTAIRS, walks: UPSTAIRS, region: UPSTAIRS, map: UPSTAIRS, layout: UPSTAIRS, land: UPSTAIRS, icon: UPSTAIRS, jobplaces: UPSTAIRS, jobloader: UPSTAIRS, picture: UPSTAIRS, thumb: UPSTAIRS,
  },
  nightmarket: { // (scripts/newworld.mjs writes this entry)
    catalog: DEVSWITCH('nightmarket'), region: DEVSWITCH('nightmarket'), map: DEVSWITCH('nightmarket'), layout: DEVSWITCH('nightmarket'), land: DEVSWITCH('nightmarket'), icon: DEVSWITCH('nightmarket'),
    jobplaces: DEVSWITCH('nightmarket'), jobloader: DEVSWITCH('nightmarket'), picture: DEVSWITCH('nightmarket'), thumb: DEVSWITCH('nightmarket'),
  },
  playroom: {
    catalog: UPSTAIRS, walks: UPSTAIRS, region: UPSTAIRS, map: UPSTAIRS, layout: UPSTAIRS, land: UPSTAIRS, icon: UPSTAIRS, jobplaces: UPSTAIRS, jobloader: UPSTAIRS, picture: UPSTAIRS, thumb: UPSTAIRS,
  },
  floatingmarket: { // (scripts/newworld.mjs writes this entry)
    catalog: DEVSWITCH('floatingmarket'), region: DEVSWITCH('floatingmarket'), map: DEVSWITCH('floatingmarket'), layout: DEVSWITCH('floatingmarket'), land: DEVSWITCH('floatingmarket'), icon: DEVSWITCH('floatingmarket'),
    jobplaces: DEVSWITCH('floatingmarket'), jobloader: DEVSWITCH('floatingmarket'), picture: DEVSWITCH('floatingmarket'), thumb: DEVSWITCH('floatingmarket'),
  },
  garden: {
    catalog: FLAP, walks: `${FLAP}; it counts no walks (progression.completeWalk, countArea false)`, region: FLAP, map: FLAP, layout: FLAP,
    land: FLAP, icon: FLAP, jobplaces: FLAP, jobloader: FLAP, picture: FLAP, thumb: FLAP,
  },
};
// A story record id the save keeps that no src/placestory/list.js row writes.
/** @type {Record<string, string>} */
const KNOWN_RECORD_GAPS = {
};
// A story record that belongs to no single world.
/** @type {Record<string, string>} */
const NOT_A_WORLD_RECORD = {
  mochi: 'Mochi Grows Up follows the kitten across places (src/placestory/mochi/), not one world',
  // reserved place ids (src/reservedplaces.js): in the save before the place is on the map. --promote takes a line out.
  bonebrook: 'reserved, not on the map yet',
};
// A loader added outside AREA_LOADERS' object, which Node cannot see.
/** @type {Record<string, string>} */
const KNOWN_PRIVATE_LOADERS = { family: 'the private family build only (__PRIVATE_FAMILY__): not in the public game, so not in the manifest' };

const gap = (id, key) => KNOWN_GAPS[id]?.[key];

describe('the world manifest: the file', () => {
  it('has the same fields on every row, sorted, and one row per id in order', () => {
    for (const r of ROWS) expect(Object.keys(r), `${FILE}: row ${r.id}`).toEqual(FIELDS);
    expect(IDS, `${FILE}: rows sorted by id, none twice`).toEqual([...new Set(IDS)].sort());
  });
  it('is laid out as scripts/manifest-from-today.mjs writes it, and under 800 lines', () => {
    expect(TEXT).toBe(manifestText(ROWS));
    expect(TEXT.split('\n').length, `${FILE} is too long: split it per pack`).toBeLessThanOrEqual(800);
  });
  it('is never read by the game (it costs start-up nothing)', () => {
    const root = new URL('../src/', import.meta.url);
    const readers = readdirSync(root, { recursive: true, encoding: 'utf8' })
      .filter((f) => /\.(js|mjs|json)$/.test(f) && !f.startsWith('family/private'))
      .filter((f) => /import[^\n]*worlds\.json|['"`][^'"`\n]*features\/worlds/.test(readSource(`src/${f}`)));
    expect(readers, 'src/ must not import features/worlds.json').toEqual([]);
  });
});

describe('the world manifest: every hand table and the manifest name the same worlds', () => {
  for (const t of TABLES) {
    const as = t.as ?? ((id) => id);
    it(`${t.table} (${t.file})`, () => {
      const have = new Set(t.ids());
      const missing = ROWS.filter((r) => !have.has(as(r.id)) && !gap(r.id, t.key))
        .map((r) => `${t.file}: ${t.table} has no line for '${as(r.id)}' (a row of ${FILE})`);
      expect(missing).toEqual([]);
      const known = new Set(IDS.map(as));
      const unlisted = [...have].filter((k) => !known.has(k) && !(t.key === 'walks' && RESERVED_PLACE_IDS.includes(k))) // (a reserved id is counted before its world exists)
        .map((k) => `${FILE}: no row for '${k}', which ${t.table} (${t.file}) names`);
      expect(unlisted).toEqual([]);
      const stale = IDS.filter((id) => gap(id, t.key) && have.has(as(id))).map((id) => `KNOWN_GAPS.${id}.${t.key} is no longer true: remove it`);
      expect(stale).toEqual([]);
    });
  }
  it('KNOWN_GAPS names only real rows and tables, each with a reason', () => {
    const keys = TABLES.map((t) => t.key);
    for (const [id, gaps] of Object.entries(KNOWN_GAPS)) {
      expect(IDS, id).toContain(id);
      for (const [key, why] of Object.entries(gaps)) {
        expect(keys, `${id}.${key}`).toContain(key);
        expect(why.length, `${id}.${key} needs a reason`).toBeGreaterThan(10);
      }
    }
  });
});

describe('the world manifest: each row says what its tables say', () => {
  const check = (what, got) => {
    const wrong = ROWS.flatMap((r) => {
      const want = got(r);
      return JSON.stringify(r[what]) === JSON.stringify(want) ? [] : [`${FILE}: ${r.id}.${what} is ${JSON.stringify(r[what])}, the hand table says ${JSON.stringify(want)}`];
    });
    expect(wrong).toEqual([]);
  };

  it('modules: AREA_ENTRY_MODULES, the builder first, every file there', () => {
    check('modules', (r) => [...(AREA_ENTRY_MODULES[r.id] ?? [])]);
    for (const r of ROWS) {
      expect(r.modules[0], r.id).toBe(`src/world/${r.id}.js`);
      for (const f of r.modules) expect(existsSync(new URL(`../${f}`, import.meta.url)), `${r.id}: ${f} is missing`).toBe(true);
    }
  });
  it('walksKey: the world\'s own id where the save counts it', () => {
    const walks = defaultState().walks;
    check('walksKey', (r) => (Object.hasOwn(walks, r.id) ? r.id : null));
  });
  it('flag and gate: the catalog row\'s', () => {
    check('flag', (r) => CATALOG.areas[r.id]?.flag ?? null);
    check('gate', (r) => CATALOG.areas[r.id]?.gate ?? null);
  });
  it('region and map node', () => {
    check('region', (r) => REGIONS.find((g) => g.members.includes(r.id))?.id ?? null);
    check('map', (r) => {
      for (const [table, list] of Object.entries(MAP_TABLES)) {
        const hit = list.find((p) => p.areaId === r.id);
        if (hit) return { node: hit.id, table };
      }
      return null;
    });
  });
  it('nameKey points at a name, in both word sets', () => {
    for (const r of ROWS) {
      const at = `${FILE}: ${r.id}.nameKey ${r.nameKey}`;
      const word = r.map?.node ?? r.id;
      if (Object.hasOwn(CLAN_PLACE_WORDS, word) || Object.hasOwn(OFF_PLACE_WORDS, word)) {
        expect(r.nameKey, at).toBe(`PLACE_WORDS.${word}`);
        expect(CLAN_PLACE_WORDS[word], `src/clanwords.js: PLACE_WORDS has no '${word}'`).toBeTruthy();
        expect(OFF_PLACE_WORDS[word], `src/offclanwords.js: PLACE_WORDS has no '${word}'`).toBeTruthy();
      } else if (Object.hasOwn(CATALOG.areas, r.id)) {
        expect(r.nameKey, at).toBe(`CATALOG.areas.${r.id}.name`);
        expect(CATALOG.areas[r.id].name, `src/progcatalogue.js: CATALOG.areas.${r.id} has no name`).toBeTruthy();
      } else {
        expect(r.nameKey, at).toBe(DEN_HOP.to === r.id ? 'DEN_HOP.name' : null); // (the den has no name of its own)
      }
    }
  });
  it('jobs: the recipes file, there when named', () => {
    check('jobs', (r) => (Object.hasOwn(PLACE_LOADERS, r.id) ? `src/jobs/places/${r.id}.js` : null));
    for (const r of ROWS) if (r.jobs) expect(existsSync(new URL(`../${r.jobs}`, import.meta.url)), `${r.id}: ${r.jobs} is missing`).toBe(true);
  });
  it('budget: STAGED_AREAS and the garden\'s own ceiling (scripts/buildjson.mjs)', () => {
    const staged = STAGED_AREAS.map((a) => a.id);
    check('budget', (r) => (staged.includes(r.id) ? 'staged' : r.id === 'garden' ? 'garden' : 'area'));
    for (const id of staged) expect(IDS, `${FILE}: no row for '${id}', which STAGED_AREAS (scripts/buildjson.mjs) names`).toContain(id);
    expect(readSource('scripts/buildjson.mjs'), 'the garden keeps its own ceiling').toContain('GARDEN_GZIP_CEILING_KB');
  });
});

describe('the world manifest: stories (compare only: STORY_PLACE_IDS is the save\'s own allow-list)', () => {
  it('storyPlace matches src/placestory/list.js both ways', () => {
    const wrong = ROWS.filter((r) => r.storyPlace !== Object.hasOwn(PLACE_STORIES, r.id))
      .map((r) => (r.storyPlace ? `src/placestory/list.js: PLACE_STORIES has no row for '${r.id}'` : `${FILE}: ${r.id}.storyPlace should be true`));
    expect(wrong).toEqual([]);
    for (const id of Object.keys(PLACE_STORIES)) expect(IDS, `${FILE}: no row for the story place '${id}'`).toContain(id);
  });
  it('a story\'s record is the one its row writes, and the save allows it', () => {
    for (const r of ROWS) {
      if (r.storyPlace) expect(r.storyRecord, `${FILE}: ${r.id}.storyRecord`).toBe(PLACE_STORIES[r.id]?.record ?? r.id);
      if (r.storyRecord) expect(STORY_PLACE_IDS, `src/placestory/save.js: STORY_PLACE_IDS has no '${r.storyRecord}' (${r.id}'s story would not be saved)`).toContain(r.storyRecord);
      const reserved = !!r.storyRecord && !r.storyPlace;
      expect(reserved, `${FILE}: ${r.id} keeps a story record but has no story row (or its KNOWN_RECORD_GAPS entry is out of date)`).toBe(Object.hasOwn(KNOWN_RECORD_GAPS, r.id));
    }
  });
  it('every STORY_PLACE_IDS entry is a world\'s record', () => {
    const records = new Set(ROWS.map((r) => r.storyRecord));
    const orphans = STORY_PLACE_IDS.filter((id) => !records.has(id) && !NOT_A_WORLD_RECORD[id] && !RESERVED_PLACE_IDS.includes(id))
      .map((id) => `${FILE}: no row has storyRecord '${id}', which STORY_PLACE_IDS (src/placestory/save.js) names`);
    expect(orphans).toEqual([]);
    for (const id of Object.keys(NOT_A_WORLD_RECORD)) {
      expect(STORY_PLACE_IDS, id).toContain(id);
      expect(records.has(id), `NOT_A_WORLD_RECORD.${id} is no longer true`).toBe(false);
    }
  });
});

describe('the world manifest: loaders registered after the table', () => {
  it('every `loaders.<id> =` in src/world/areas.js has a row or a known reason', () => {
    const extra = [...readSource('src/world/areas.js').matchAll(/\bloaders(?:\.(\w+)|\[['"](\w+)['"]\])\s*=/g)].map((m) => m[1] ?? m[2]);
    for (const id of extra) expect(IDS.includes(id) || id in KNOWN_PRIVATE_LOADERS, `${FILE}: no row for '${id}', registered in src/world/areas.js`).toBe(true);
    for (const id of Object.keys(KNOWN_PRIVATE_LOADERS)) expect(extra, `KNOWN_PRIVATE_LOADERS.${id} is no longer true`).toContain(id);
  });
});
