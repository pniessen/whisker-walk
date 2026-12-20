// The world generator's second command (docs/new-world.md): `node scripts/newworld.mjs --promote <id> --region <r> --map <x,y> --gate <rule>` turns a dev-switch world
// into a place: its catalog row (name, price, what opens it), its region, its spot on the world map with a land colour and an icon, its manifest and editions rows,
// and the test lists that name every place. It is wired the way the earlier places are: `tele` like the Reef and the Jungle lodge (drawn once walked), `road` like
// the Farm and the Park's other neighbours.
// It writes no save code. The walk count, story record and unlock of a place must already be in the save (src/reservedplaces.js): an id that is not reserved is refused.
// Nothing is written until every edit has a place.
import { manifestText } from './manifest-from-today.mjs';
import { generate, insertById, reservedIds, rowIds } from './newworld.mjs';

const MAP = Object.freeze({ w: 1840, h: 920, r: 84 }); // src/worldmap.js WORLD and PLACE_R (test/newworld.test.js holds them equal)
export const GATE_RULES = 'tele:<host>:<walks> (a gate place, free, drawn once walked) or road:<host>:<walks>:<price> (a street place)';

/** A command-line value as literal text inside a pattern. */
const literal = (/** @type {string} */ s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** @param {string} rule */
export function parseGate(rule) {
  const m = /^(?:(tele):([a-z]+):(\d{1,2})|(road):([a-z]+):(\d{1,2}):(\d{1,4}))$/.exec(rule ?? '');
  if (!m) throw new Error(`--gate '${rule}': use ${GATE_RULES}`);
  return m[1] ? { kind: 'tele', host: m[2], walks: Number(m[3]), price: 0 } : { kind: 'road', host: m[5], walks: Number(m[6]), price: Number(m[7]) };
}

/** The places already on the map, [id, x, y], from LAYOUT's text. */
function layout(text) {
  const from = text.indexOf('export const LAYOUT = Object.freeze({');
  if (from < 0) throw new Error('src/worldmap.js: cannot find LAYOUT');
  const block = text.slice(from, text.indexOf('\n});', from));
  return [...block.matchAll(/\b([a-z]+): \[(-?\d+), (-?\d+)\]/g)].map((m) => /** @type {[string, number, number]} */ ([m[1], Number(m[2]), Number(m[3])]));
}

/**
 * @param {{ id: string, region: string, map: string, gate: string, icon?: string, land?: string }} opts
 * @param {(path: string) => string} read @param {(path: string) => boolean} exists
 * @returns {{ edits: Record<string, string>, creates: Record<string, string> }}
 */
export function promote({ id, region, map, gate, icon = '🏞️', land = '#b9dc8f' }, read, exists) {
  const rows = JSON.parse(read('features/worlds.json')).worlds;
  const row = rows.find((r) => r.id === id);
  if (!row) throw new Error(`'${id}' is not a world yet: make it first (--id ${id} --name "...")`);
  if (row.map || row.region) throw new Error(`'${id}' is already a place (features/worlds.json)`);
  if (!reservedIds(read).includes(id)) throw new Error(`'${id}' is not reserved in the save (src/reservedplaces.js): reserving it is a save-format step of its own (docs/save-format.md); do that first`);
  const rule = parseGate(gate);
  if (!/^[a-z]+$/.test(region ?? '')) throw new Error(`--region '${region}': lowercase letters (a region id in src/regions.js)`);
  // `wild` is shown as "Wild lands" or "<Clan> lands" and holds the five clan lands, which are places already: nothing promoted belongs there
  if (region === 'wild') throw new Error(`--region 'wild': it is the five clan lands only (woods, river, moor, pines, gorge). Pick another region, or add one in src/regions.js with its own words (docs/new-world.md)`);
  const catalog = read('src/progcatalogue.js');
  if (!new RegExp(`^ {4}${literal(rule.host)}: \\{ name: `, 'm').test(catalog)) throw new Error(`--gate: '${rule.host}' is not a place in CATALOG.areas`);
  const at = /^(\d{1,4}),(\d{1,4})$/.exec(map ?? '');
  if (!at) throw new Error(`--map '${map}': use x,y on the world map (${MAP.w} x ${MAP.h})`);
  const [x, y] = [Number(at[1]), Number(at[2])];
  if (x < MAP.r || x > MAP.w - MAP.r || y < MAP.r || y > MAP.h - MAP.r) throw new Error(`--map ${map}: keep it ${MAP.r} inside the ${MAP.w} x ${MAP.h} map`);
  const places = read('src/worldmap.js');
  const near = layout(places).find(([, px, py]) => Math.hypot(px - x, py - y) < 2 * MAP.r);
  if (near) throw new Error(`--map ${map}: it overlaps '${near[0]}' at ${near[1]},${near[2]} (stay ${2 * MAP.r} away)`);
  if (!/^#[0-9a-f]{6}$/.test(land)) throw new Error(`--land '${land}': a #rrggbb colour`);
  if (!icon || icon.length > 4 || /['"\\\s<>&]/.test(icon)) throw new Error('--icon: one emoji');
  const U = id.toUpperCase();
  const name = new RegExp(`export const ${U}_NAME = '([^'\\\\\\n]+)';`).exec(read(`src/world/${id}plan.js`))?.[1];
  if (!name) throw new Error(`src/world/${id}plan.js: cannot find ${U}_NAME`);

  /** @type {Record<string, string>} */ const edits = {};
  const change = (/** @type {string} */ file, /** @type {RegExp} */ re, /** @type {(...a: string[]) => string} */ fn) => {
    const t = edits[file] ?? read(file);
    if (!re.test(t)) throw new Error(`${file}: cannot find ${re}`);
    edits[file] = t.replace(re, fn);
  };
  const inside = (/** @type {string} */ file, /** @type {string} */ open, /** @type {string} */ close, /** @type {string} */ text) => { edits[file] = insertById(edits[file] ?? read(file), open, close, text, id, file); }; // in id order, so two promotions merge cleanly

  const price = rule.price;
  change('src/progcatalogue.js', /^( {4})\.\.\.FAMILY_AREAS,/m, (m) => `    // ${name} (scripts/newworld.mjs --promote): ${rule.kind === 'tele' ? 'a gate place' : 'a street place'}, opened after ${rule.walks} walks in '${rule.host}'.\n    ${id}: { name: '${name}', price: ${price}, requires: { area: '${rule.host}', walks: ${rule.walks} }${rule.kind === 'tele' ? ", gate: 'tele'" : ''} },\n${m}`);
  change('src/regions.js', new RegExp(`(\\{ id: '${literal(region)}', members: \\[[^\\]]*)(\\] \\})`), (_m, a, b) => `${a}, '${id}'${b}`);

  const table = rule.kind === 'tele' ? 'GATE_PLACES' : 'STREET_PLACES';
  const lands = rule.kind === 'tele' ? 'GATE_LAND' : 'STREET_LAND';
  inside('src/worldmap.js', 'export const LAYOUT = Object.freeze({', '\n});', `\n  ${id}: [${x}, ${y}],`);
  inside('src/worldmap.js', `export const ${table} = freezeAll([`, '\n]);', `\n  { id: '${id}', areaId: '${id}', ...at('${id}') },`);
  inside('src/worldmap.js', `export const ${lands} = Object.freeze({`, '\n});', `\n  ${id}: '${land}',`); // (one row per line, in id order, since 2026-12-20)
  inside('src/ui/territorymap.js', 'export const STREET_ICON = {', '\n};', `\n  ${id}: '${icon}',`);

  const done = { ...row, gate: rule.kind === 'tele' ? 'tele' : null, map: { node: id, table }, nameKey: `CATALOG.areas.${id}.name`, region, storyRecord: id, walksKey: id };
  edits['features/worlds.json'] = manifestText(rows.map((r) => (r.id === id ? done : r)));
  const status = '{"web":"on","ios":"on","android":"on","board":"on","family":"on","swift":"missing"}';
  change('features/editions.json', new RegExp(`^ {4}\\{"id":"world-${id}",.*$`, 'm'), () => `    {"id":"place-${id}","kind":"place","desc":"${name}","area":"${id}","switches":["?${id}"],"default":"on; ?${id}=1 also starts a solo walk there","status":${status},"note":"swift: not built"},`);
  change('src/coop/table.js', new RegExp(`^ {2}${id}: false,.*$`, 'm'), () => `  ${id}: false, // on the map (--promote), a solo place until it has its own couch tests`);

  // the manifest test: what the place still has no line for, each with why
  const pictures = [['picture', `public/places/${id}.jpg`], ['thumb', `public/places/thumb/${id}.webp`]].filter(([, p]) => !exists(p)).map(([k]) => k);
  const gaps = [`jobplaces: NOJOBS`, `jobloader: NOJOBS`, ...pictures.map((k) => `${k}: NOPICTURE`)].map((g) => g.replace('NOJOBS', `'no jobs written yet (src/jobs/places/${id}.js)'`).replace('NOPICTURE', `'no card picture baked yet (scripts/bake-places.mjs)'`));
  change('test/worldmanifest.test.js', new RegExp(`^ {2}${id}: \\{ // \\(scripts/newworld\\.mjs writes this entry\\)\\n[\\s\\S]*?\\n {2}\\},\\n`, 'm'), () => `  ${id}: { // (scripts/newworld.mjs --promote writes this entry)\n    ${gaps.join(',\n    ')},\n  },\n`);
  change('test/worldmanifest.test.js', /const KNOWN_RECORD_GAPS = \{\n/, (m) => `${m}  ${id}: 'reserved in the save (src/reservedplaces.js); the story row comes with the story',\n`);
  edits['test/worldmanifest.test.js'] = edits['test/worldmanifest.test.js'].replace(new RegExp(`^ {2}${id}: 'reserved, not on the map yet',\\n`, 'm'), '');

  // the tests that list the map's places or their pictures by hand
  // the test's list of the table, one id per line: the new id goes after the row before it in the table (the list leaves out rows behind a switch)
  const order = rowIds(edits['src/worldmap.js'], `export const ${table} = freezeAll([`, '\n]);');
  const wantOpen = `const WANT_${table} = [`, want = rowIds(edits['test/worldmap.test.js'] ?? read('test/worldmap.test.js'), wantOpen, '\n];');
  const prev = order.slice(0, order.indexOf(id)).reverse().find((k) => want.includes(k));
  { // (plain text search, no RegExp built from the arguments)
    const t = edits['test/worldmap.test.js'] ?? read('test/worldmap.test.js');
    const open = t.indexOf(wantOpen);
    if (open < 0) throw new Error(`test/worldmap.test.js: cannot find \`${wantOpen}\``);
    const after = prev ? `\n  '${prev}',` : wantOpen, at = t.indexOf(after, open);
    edits['test/worldmap.test.js'] = t.slice(0, at + after.length) + `\n  '${id}',` + t.slice(at + after.length);
  }
  if (pictures.includes('picture')) change('test/placepictures.test.js', /(const NO_PICTURE = new Set\(\[)([^\]]*)(\]\))/, (_m, a, l, c) => `${a}${l}${l ? ', ' : ''}'${id}'${c}`);
  return { edits, creates: {} };
}

/** What --promote leaves to a person: printed after it. */
export const nextSteps = (/** @type {string} */ id, /** @type {string} */ gate) => [
  `The way in: ${parseGate(gate).kind === 'tele' ? 'the two teleport ends (TELE_ENDS in src/teleport.js, look, arrival and walk count)' : 'the map road (GATEWAYS in src/worldmap.js) and a gate end in each place (src/gateways.js)'}: the spots are drawn by hand.`,
  `Card picture and thumb (scripts/bake-places.mjs), then take '${id}' out of NO_PICTURE and KNOWN_GAPS (test/worldwalk.thumbs.test.js reads features/worlds.json, so it wants the thumb from now on).`,
  `Jobs, a story row (src/placestory/list.js), yarn spots and finds: content. New journal pages or things to wear are a save-format step of their own.`,
  'Run the full suite: the tests that walk every catalog place now walk this one and name what it still needs.',
];

/** The throwaway world the golden file and the tests promote: made by the first command, its id reserved in memory only. Never written to the repo. */
export const FIXTURE = Object.freeze({ id: 'testmeadow', name: 'Test Meadow', desc: 'Test Meadow (a fixture world)' });
export const FIXTURE_OPTS = Object.freeze({ id: 'testmeadow', region: 'suburban', map: '100,90', gate: 'tele:farm:2', icon: '🌼', land: '#cfe3a0' });
/** @param {(path: string) => string} read @param {(path: string) => boolean} exists */
export function fixtureTree(read, exists) {
  const reserved = read('src/reservedplaces.js').replace(/(RESERVED_PLACE_IDS = Object\.freeze\(\[[^\]]*)(\]\))/, `$1, '${FIXTURE.id}'$2`);
  const made = generate(FIXTURE, (p) => (p === 'src/reservedplaces.js' ? reserved : read(p)), exists);
  /** @type {Record<string, string>} */ const files = { 'src/reservedplaces.js': reserved, ...made.edits, ...made.creates };
  return { read: (/** @type {string} */ p) => files[p] ?? read(p), exists: (/** @type {string} */ p) => p in files || exists(p) };
}
