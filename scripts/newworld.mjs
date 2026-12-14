// The world generator (docs/new-world.md): `node scripts/newworld.mjs --id hollow --name "Harvest Hollow" [--desc "..."] [--root DIR] [--dry | --write-golden]`.
// It writes the steps that are the same for every new world, behind a dev switch (?<id>=1; no catalog row, no map place, no gate, no save change; a reserved id, src/reservedplaces.js, already has its walk count):
//   edits:   src/world/areas.js (loader and entry modules), src/devworlds.js (the switch), scripts/buildjson.mjs (a STAGED_AREAS row), features/worlds.json (the row),
//            features/editions.json (the line), test/worldmanifest.test.js (KNOWN_GAPS: the tables a dev-switch world has no line in), src/coop/table.js (a solo place),
//            src/world/holidayspots.js (one string of Winter Lights), and the id in the three tests that list every area by hand (gorgelife, holidaylightsdecor, worldwalk.thumbs)
//   creates: src/world/<id>.js (a bare walkable place), <id>plan.js (the numbers), <id>stages.js and <id>stageb.js (the lazy stage), test/<id>.contract.test.js (the contract stub)
// It was extracted from the Hollow's own seams commit (bce8eb4f; src/devworlds.js, its one line in walk.js and DEVSWITCH in test/worldmanifest.test.js were its one-off platform pieces), and test/newworld.test.js runs it on a fixture world. It refuses an id that is already a world or a ?switch (features/editions.json).
// The second command, `--promote <id> --region <r> --map <x,y> --gate <rule>` (scripts/newworld-promote.mjs), puts a dev-switch world on the map as a real place.
// Anything it cannot place (a missing anchor) stops it with a message: nothing is written until every edit has a place. It never touches the save, a secret or Supabase.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { manifestText } from './manifest-from-today.mjs';

/** Inserts `text` before the first `\n};` or `\n]);` (`close`) after `open`, in `src`; stops with a message if the anchors are not there. */
export function insertInside(src, open, close, text, file) {
  const at = src.indexOf(open);
  if (at < 0) throw new Error(`${file}: cannot find \`${open}\``);
  const end = src.indexOf(close, at);
  if (end < 0) throw new Error(`${file}: cannot find the end (${JSON.stringify(close)}) of \`${open}\``);
  return src.slice(0, end) + text + src.slice(end);
}
const cap = (id) => id[0].toUpperCase() + id.slice(1);

/** The place ids the save already keeps (src/reservedplaces.js), read from its text so --root works. */
export function reservedIds(read) {
  const m = /RESERVED_PLACE_IDS = Object\.freeze\(\[([^\]]*)\]\)/.exec(read('src/reservedplaces.js'));
  if (!m) throw new Error('src/reservedplaces.js: cannot find RESERVED_PLACE_IDS');
  return [...m[1].matchAll(/'([a-z]+)'/g)].map((x) => x[1]);
}

/** The files a world needs, as { edits: { path: newText }, creates: { path: text } }. `read(path)` gives a repo file's text; `exists(path)` says whether it is there. */
export function generate({ id, name, desc = `${name} (a new world, behind a dev switch)` }, read, exists) {
  if (!/^[a-z]{3,20}$/.test(id)) throw new Error(`id '${id}': use 3 to 20 lowercase letters (it is the file name and the switch)`);
  // the name is also written inside single quotes (the plan, the contract test); desc only goes into JSON, so it may hold an apostrophe
  if (!name || /['"\\\r\n]/.test(name) || /["\\\r\n]/.test(desc)) throw new Error('name and desc: one line of plain text, no quotes or backslashes (no apostrophe in the name)');
  const rows = JSON.parse(read('features/worlds.json')).worlds;
  if (rows.some((r) => r.id === id)) throw new Error(`'${id}' is already a world (features/worlds.json)`);
  // an old ?switch of the same name would start the new world whenever that flag is on (src/devworlds.js)
  const taken = JSON.parse(read('features/editions.json')).entries.find((e) => e.switches?.includes(`?${id}`));
  if (taken) throw new Error(`'${id}' is already a ?switch (features/editions.json, '${taken.id}'): choose another id`);
  const creates = {
    [`src/world/${id}plan.js`]: planText(id, name),
    [`src/world/${id}stages.js`]: stagesText(id, name),
    [`src/world/${id}stageb.js`]: stageBText(id, name),
    [`src/world/${id}.js`]: worldText(id, name),
    [`test/${id}.contract.test.js`]: contractText(id, name),
  };
  for (const p of Object.keys(creates)) if (exists(p)) throw new Error(`${p} is already there`);

  const reserved = reservedIds(read).includes(id); // a reserved id is in the save already: its walk count is kept
  const edits = {};
  let s = read('src/world/areas.js');
  s = insertInside(s, 'const loaders = {', '\n};', `\n  // ${name} (?${id}=1 only: no catalog row, no gate${reserved ? '' : ', no walks key'}; src/world/${id}stages.js).\n  ${id}: () => Promise.all([import('./${id}.js'), import('./${id}stages.js').then((s) => s.load${cap(id)}Stages())]).then(([w]) => own('${id}', w)),`, 'src/world/areas.js');
  s = insertInside(s, 'const entryModules = {', '\n};', `\n  ${id}: Object.freeze(['src/world/${id}.js']), // stage A; the one stage is in STAGED_AREAS (scripts/buildjson.mjs), loaded with it by the loader above`, 'src/world/areas.js');
  edits['src/world/areas.js'] = s;
  edits['src/devworlds.js'] = insertInside(read('src/devworlds.js'), 'const SWITCHES = {', '\n};', `\n  ${id}: (/** @type {URLSearchParams} */ q) => q.get('${id}') === '1',`, 'src/devworlds.js');
  edits['scripts/buildjson.mjs'] = insertInside(read('scripts/buildjson.mjs'), 'export const STAGED_AREAS = Object.freeze([', '\n]);',
    `\n  { id: '${id}', label: '${`${id} stages`.padEnd(14)}', stageCeiling: 65, totalCeiling: 150, stages: [\n    ['${id}b', 'b', ['src/world/${id}stageb.js']], // the drawn pieces: out of the landing\n  ] },`, 'scripts/buildjson.mjs');
  const worlds = [...rows, { budget: 'staged', flag: null, gate: null, id, jobs: null, map: null, modules: [`src/world/${id}.js`], nameKey: null, region: null, storyPlace: false, storyRecord: null, walksKey: reserved ? id : null }]
    .sort((a, b) => (a.id < b.id ? -1 : 1));
  edits['features/worlds.json'] = manifestText(worlds);
  const ed = read('features/editions.json');
  const anchor = ed.indexOf('    {"id":"den-upstairs"');
  if (anchor < 0) throw new Error('features/editions.json: cannot find the den-upstairs line to insert before');
  const line = `    {"id":"world-${id}","kind":"feature","desc":"${desc}","switches":["?${id}"],"default":"off; ?${id}=1 starts a solo walk there (a dev switch, not in the menu)","status":{"web":"flag","ios":"flag","android":"flag","board":"flag","family":"flag","swift":"missing"},"note":"swift: not built"},\n`;
  edits['features/editions.json'] = ed.slice(0, anchor) + line + ed.slice(anchor);
  edits['src/coop/table.js'] = insertInside(read('src/coop/table.js'), 'export const COOP_READY', '\n};', `\n  ${id}: false, // a dev-switch world (?${id}=1, src/devworlds.js): a solo place`, 'src/coop/table.js');
  edits['src/world/holidayspots.js'] = insertInside(read('src/world/holidayspots.js'), 'export const WINTER_STRINGS = Object.freeze({', '\n});',
    `\n  // a dev-switch world (src/world/${id}.js): a string of lights across the arrival lane (move it when the place is drawn)\n  ${id}: Object.freeze([\n    { points: [[-2.2, 2.6, 22], [2.2, 2.6, 22]], sag: 0.2 },\n  ]),`, 'src/world/holidayspots.js');
  // the tests that list every area by hand: each gets the new id in its list (a sorted list stays sorted)
  const listed = (file, re, fn) => { const t = read(file); if (!re.test(t)) throw new Error(`${file}: cannot find ${re}`); return t.replace(re, fn); };
  const sortedAdd = (list) => `${list.split(',').map((v) => v.trim()).filter(Boolean).concat(`'${id}'`).sort().join(', ')}`;
  edits['test/worldwalk.thumbs.test.js'] = listed('test/worldwalk.thumbs.test.js', /(const NO_CARD = new Set\(\[)([^\]]*)(\]\))/, (_m, a, l, c) => `${a}${l}, '${id}'${c}`);
  // that test checks each string's points against the place's bounds: the new one's come from its plan, so a resized place is checked as drawn
  const U = id.toUpperCase();
  const decor = listed('test/holidaylightsdecor.test.js', /( {4}Object\.assign\(bounds, \{\n)/, (m) => `${m}      ${id}: ${U}_BOUNDS,\n`);
  edits['test/holidaylightsdecor.test.js'] = insertInside(decor, 'const { ROOFS_BOUNDS }', '\nconst { AREA_LOADERS }', `\nconst { ${U}_BOUNDS } = await import('../src/world/${id}plan.js');`, 'test/holidaylightsdecor.test.js');
  edits['test/gorgelife.test.js'] = listed('test/gorgelife.test.js', /(expect\(withLife\((?:false|true)\)\)\.toEqual\(\[)([^\]]*)(\]\))/g, (_m, a, l, c) => `${a}${sortedAdd(l)}${c}`);
  const gaps = ['catalog', 'walks', 'region', 'map', 'layout', 'land', 'icon', 'jobplaces', 'jobloader', 'picture', 'thumb'].filter((k) => !(reserved && k === 'walks')).map((k) => `${k}: DEVSWITCH('${id}')`);
  const t = read('test/worldmanifest.test.js');
  const gapAt = t.indexOf('const KNOWN_GAPS = {\n');
  if (gapAt < 0) throw new Error('test/worldmanifest.test.js: cannot find KNOWN_GAPS');
  const after = gapAt + 'const KNOWN_GAPS = {\n'.length;
  edits['test/worldmanifest.test.js'] = `${t.slice(0, after)}  ${id}: { // (scripts/newworld.mjs writes this entry)\n    ${gaps.slice(0, 6).join(', ')},\n    ${gaps.slice(6).join(', ')},\n  },\n${t.slice(after)}`;
  return { edits, creates };
}

function planText(id, name) {
  return `// =============================================================================
// ${name.toUpperCase()}: THE PLAN. The numbers of the walkable place: pure data and pure functions (no THREE, no clock, no Math.random).
// ${id}.js and the stage draw from these; test/${id}.contract.test.js reads them. North is -z, east is +x.
// =============================================================================

export const ${id.toUpperCase()}_NAME = '${name}';
export const ${id.toUpperCase()}_BOUNDS = Object.freeze({ minX: -30, maxX: 30, minZ: -30, maxZ: 30 });
export const ${id.toUpperCase()}_SPAWN = Object.freeze({ x: 0, z: 26 });
// places of interest: never empty (every walk hides a gnome at one, secrets.js); five or more also gets the daily race
export const ${id.toUpperCase()}_POIS = Object.freeze([[0, 0], [0, 14]].map(([x, z]) => Object.freeze({ x, z })));
`;
}
function stagesText(id, name) {
  const C = cap(id);
  return `// ${name}'s lazy stage (Snowville's way, src/world/snowvillestages.js). The base chunk (${id}.js) holds the start; the stage chunk fills ST when it loads, so it is always
// in before build() runs (the area loader awaits them together, in parallel). Each stage grows under its own budget (STAGED_AREAS in scripts/buildjson.mjs).
//   ${id}b: the drawn pieces of the place
// A slot with nothing in it answers null, so a later milestone never edits ${id}.js.
export const ST = /** @type {{ b?: import('../types/stages.js').StageSlot }} */ ({});

export const ${id.toUpperCase()}_STAGE_MODULES = Object.freeze(['src/world/${id}stageb.js']);

/** @type {Promise<typeof ST> | null} */ let loading = null;
/** Loads the stage; the same promise every time. */
export function load${C}Stages() {
  loading ??= Promise.all([import('./${id}stageb.js')]).then(() => ST).catch((e) => { loading = null; throw e; });
  return loading;
}
`;
}
function stageBText(id, name) {
  return `// ${name}, stage b (empty until it is drawn): fills ST.b when it loads (${id}stages.js).
import { ST } from './${id}stages.js';

ST.b = Object.freeze({ draw() {}, colliders: () => [] });
`;
}
function worldText(id, name) {
  const U = id.toUpperCase();
  return `// =============================================================================
// ${name.toUpperCase()}. Behind ?${id}=1 only: no catalog row, no map place, no gate, no walk count. Draws no random number and reads no clock; builds in
// withLocalUuids. The plan's numbers are ${id}plan.js; the drawn pieces come from the lazy stage (${id}stages.js).
// =============================================================================

import * as b from './builder.js';
import { withLocalUuids } from './localuuids.js';
import * as P from './${id}plan.js';
import { ST } from './${id}stages.js'; // the stage's slot (filled by its chunk, loaded with this one: areas.js)

export { ${U}_NAME, ${U}_BOUNDS, ${U}_SPAWN } from './${id}plan.js';

const GRASS = 0x62a24e;

export function build(/** @type {import('three').Scene} */ scene) {
  return withLocalUuids('${id}-build', () => {
    b.applySky(scene, 0x9ad0ee, 0xdcefe4);
    scene.add(b.ground(120, GRASS, { surface: 'grass' }));
    ST.b?.draw?.(scene);
    return {
      name: P.${U}_NAME,
      bounds: { ...P.${U}_BOUNDS },
      spawn: { ...P.${U}_SPAWN },
      colliders: [...(ST.b?.colliders?.() ?? [])],
      waters: [],
      waterFx: [],
      perches: [],
      pois: P.${U}_POIS.map((p) => ({ ...p })),
      collectibles: [],
      scenics: [],
      goalTypes: Object.freeze(['critter', 'photo', 'treasure', 'friend']), // only the errands that can be finished here (goals.js): widen as the place gains things
      tippables: [],
      boxes: [],
      critterSpawns: [],
      moments: [],
      puddles: [],
      groundBounce: GRASS,
      skyDusk: { top: 0x2b3a5c, horizon: 0x8a6a70 },
      life: () => ({ update() {}, dispose() {} }),
    };
  });
}
`;
}
function contractText(id, name) {
  const U = id.toUpperCase();
  return `// The ${name} contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
import { describe, it, expect } from 'vitest';
import * as P from '../src/world/${id}plan.js';

describe('${name}: the plan', () => {
  it('names the place and keeps the spawn inside the bounds', () => {
    expect(P.${U}_NAME).toBe('${name}');
    expect(P.${U}_SPAWN.x).toBeGreaterThan(P.${U}_BOUNDS.minX);
    expect(P.${U}_SPAWN.x).toBeLessThan(P.${U}_BOUNDS.maxX);
    expect(P.${U}_SPAWN.z).toBeGreaterThan(P.${U}_BOUNDS.minZ);
    expect(P.${U}_SPAWN.z).toBeLessThan(P.${U}_BOUNDS.maxZ);
  });
});
`;
}

/** The lines a table gained (and how many it lost), as { out, lost }. */
export function addedLines(before, after) {
  const left = new Map();
  for (const l of before.split('\n')) left.set(l, (left.get(l) ?? 0) + 1);
  const out = [];
  for (const l of after.split('\n')) {
    if (left.get(l)) left.set(l, left.get(l) - 1);
    else out.push(l);
  }
  return { out, lost: [...left.values()].reduce((n, v) => n + v, 0) };
}
/** The golden file's text for the fixture world (test/newworld.test.js): the created files whole; for a table the generator only adds lines to, the lines it gained; for a hand list it
 *  changes in place (the tests that list every area), only how many lines changed (the lines themselves move whenever another world is added). */
export function goldenText(result, read, id) {
  const added = {};
  const inplace = {};
  for (const [p, t] of Object.entries(result.edits)) {
    const d = addedLines(read(p), t);
    if (d.lost === 0) added[p] = d.out;
    else inplace[p] = d.lost;
  }
  return `${JSON.stringify({ id, creates: result.creates, added, inplace }, null, 1)}\n`;
}

/** Writes a generate() result under `root`. */
export function apply({ edits, creates }, root) {
  for (const [p, text] of Object.entries({ ...edits, ...creates })) {
    mkdirSync(dirname(resolve(root, p)), { recursive: true });
    writeFileSync(resolve(root, p), text);
  }
}

const VALUE_OPTIONS = ['id', 'name', 'desc', 'root', 'promote', 'region', 'map', 'gate', 'icon', 'land'];
const FLAG_OPTIONS = ['dry', 'write-golden'];
const USAGE = 'usage: node scripts/newworld.mjs --id hollow --name "Harvest Hollow" [--desc "..."] [--root DIR] [--dry | --write-golden]\n'
  + '       node scripts/newworld.mjs --promote <id> --region <r> --map <x,y> --gate <rule> [--icon E] [--land #rrggbb] [--root DIR] [--dry]';

/** The command line's problem as a message, or null when every option is one the generator knows and each value is there.
 *  A word that is no option, an unknown or mistyped option (--dry-run), and an option with no value (a value-less --root, or another option where a value goes) all stop it. */
export function argProblem(argv) {
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) return `'${a}' is not an option (options start with --)`;
    const k = a.slice(2);
    if (FLAG_OPTIONS.includes(k)) continue;
    if (!VALUE_OPTIONS.includes(k)) return `unknown option '${a}'`;
    if (i + 1 >= argv.length || argv[i + 1].startsWith('--')) return `option '${a}' needs a value`;
    i++;
  }
  return null;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  // checked first: nothing is read or written for a command line the generator does not know
  const problem = argProblem(process.argv.slice(2));
  if (problem) { console.error(`newworld: ${problem}\n${USAGE}`); process.exit(2); }
  const arg = (k) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : undefined; };
  const root = resolve(arg('root') ?? fileURLToPath(new URL('..', import.meta.url)));
  const read = (p) => readFileSync(resolve(root, p), 'utf8');
  const exists = (p) => existsSync(resolve(root, p));
  const list = (out) => console.log([...Object.keys(out.edits).map((p) => `edit   ${p}`), ...Object.keys(out.creates).map((p) => `create ${p}`)].join('\n'));
  if (process.argv.includes('--promote')) {
    // (.then, not await: that file imports this one)
    import('./newworld-promote.mjs').then(({ promote, nextSteps, GATE_RULES, FIXTURE_OPTS, fixtureTree }) => {
      if (process.argv.includes('--write-golden')) { // the fixture world, promoted in memory (test/newworld.test.js)
        const tree = fixtureTree(read, exists);
        writeFileSync(resolve(root, 'test/fixtures/newworld-promote-golden.json'), goldenText(promote(FIXTURE_OPTS, tree.read, tree.exists), tree.read, FIXTURE_OPTS.id));
        return console.log('test/fixtures/newworld-promote-golden.json rewritten: read the diff.');
      }
      const opts = { id: arg('promote'), region: arg('region'), map: arg('map'), gate: arg('gate'), icon: arg('icon'), land: arg('land') };
      if (!opts.id || !opts.region || !opts.map || !opts.gate) { console.error(`usage: node scripts/newworld.mjs --promote <id> --region <r> --map <x,y> --gate <rule> [--icon E] [--land #rrggbb] [--root DIR] [--dry]\n  --gate: ${GATE_RULES}`); process.exit(2); }
      const out = promote(opts, read, exists);
      if (process.argv.includes('--dry')) return list(out);
      apply(out, root);
      console.log(`${opts.id} is on the map: ${Object.keys(out.edits).length} files edited, no save change.\nStill by hand:\n${nextSteps(opts.id, opts.gate).map((l) => `  - ${l}`).join('\n')}`);
    }).catch((e) => { console.error(`newworld: ${e.message}`); process.exit(1); });
  } else {
    const id = arg('id');
    const name = arg('name');
    if (!id || !name) { console.error('usage: node scripts/newworld.mjs --id hollow --name "Harvest Hollow" [--desc "..."] [--root DIR] [--dry]'); process.exit(2); }
    try {
      const out = generate({ id, name, desc: arg('desc') }, read, exists);
      if (process.argv.includes('--write-golden')) { // the fixture world's golden file, from the repo as it is (id and name are the fixture's, so pass --id testmeadow --name "Test Meadow" --desc "Test Meadow (a fixture world)")
        writeFileSync(resolve(root, 'test/fixtures/newworld-golden.json'), goldenText(out, read, id));
        console.log('test/fixtures/newworld-golden.json rewritten: read the diff.');
      } else if (process.argv.includes('--dry')) list(out);
      else {
        apply(out, root);
        console.log(`${name} (${id}) written: ${Object.keys(out.edits).length} edited, ${Object.keys(out.creates).length} created.\nNext: fill ${id}plan.js and the stage, then the gates in CLAUDE.md. To put it on the map: --promote (docs/new-world.md). A walks key or story record for an unreserved id is a save change: ask the owner first.`);
      }
    } catch (e) {
      console.error(`newworld: ${e.message}`);
      process.exit(1);
    }
  }
}
