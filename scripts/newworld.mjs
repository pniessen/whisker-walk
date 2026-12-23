// The world generator (docs/new-world.md): `node scripts/newworld.mjs --id hollow --name "Harvest Hollow" [--desc "..."] [--root DIR] [--dry | --write-golden]`.
// It writes the steps that are the same for every new world, behind a dev switch (?<id>=1; no catalog row, no map place, no gate, no save change; a reserved id, src/reservedplaces.js, already has its walk count).
// It writes NEW FILES ONLY (docs/new-world.md, "One world, its own files"), so two worlds built at the same time never touch the same line:
//   src/world/registry/<id>.js (the loader; src/world/areas.js finds it, and it makes ?<id>=1 a dev switch, src/devworlds.js), src/world/winter/<id>.js (one string of
//   Winter Lights), features/worlds/<id>.json (the card: the manifest row, the editions line, the manifest test's gaps, couch play, life, the STAGED_AREAS row),
//   src/world/<id>.js (a bare walkable place), <id>plan.js (the numbers), <id>stages.js and <id>stageb.js (the lazy stage), test/<id>.contract.test.js (the contract stub),
//   test/budgetworlds/<id>.js (its builder for test/budget.test.js; its row goes on the card with scripts/recordbudgets.mjs once it is measured).
// It was extracted from the Hollow's own seams commit (bce8eb4f), and test/newworld.test.js runs it on a fixture world; test/newworld.smoke.test.js runs it against today's files;
// scripts/worldmerge-check.mjs makes two worlds on two branches and merges them. It refuses an id that is already a world or a ?switch (features/editions.json).
// The second command, `--promote <id> --region <r> --map <x,y> --gate <rule>` (scripts/newworld-promote.mjs), puts a dev-switch world on the map as a real place.
// Anything it cannot place (a missing anchor) stops it with a message: nothing is written until every edit has a place. It never touches the save, a secret or Supabase.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cardText, registryText, winterText } from './worldcards.mjs';

/** Inserts `text` before the first `\n};` or `\n]);` (`close`) after `open`, in `src`; stops with a message if the anchors are not there. */
export function insertInside(src, open, close, text, file) {
  const at = src.indexOf(open);
  if (at < 0) throw new Error(`${file}: cannot find \`${open}\``);
  const end = src.indexOf(close, at);
  if (end < 0) throw new Error(`${file}: cannot find the end (${JSON.stringify(close)}) of \`${open}\``);
  return src.slice(0, end) + text + src.slice(end);
}
// a table's own row, two spaces in: `  key: ...`, `  { id: 'key', ...`, `  'key',`, or one behind a switch, `  ...(FLAG ? { key: ...` / `  ...(FLAG ? [{ id: 'key', ...`
const ENTRY = /^  (?:\{ id: '([a-z]+)'|([a-z]+):|'([a-z]+)',|\.\.\.\([^?\n]*\? (?:\{ ([a-z]+):|\[\{ id: '([a-z]+)'))/;
const entryKey = (/** @type {RegExpExecArray} */ m) => m[1] ?? m[2] ?? m[3] ?? m[4] ?? m[5];
/** The ids of a table's rows, in the table's order (the rows between `open` and the first `close` after it). */
export function rowIds(/** @type {string} */ src, /** @type {string} */ open, /** @type {string} */ close) {
  const at = src.indexOf(open), end = src.indexOf(close, at);
  if (at < 0 || end < 0) return [];
  return src.slice(src.indexOf('\n', at) + 1, end).split('\n').map((l) => ENTRY.exec(l)).filter((m) => m !== null).map((m) => entryKey(m));
}
/**
 * Like insertInside, but puts `text` (which starts with `\n`) in id order: before the row whose id comes next after `id` (with the comment lines just above it),
 * or after the row whose id comes just before it. Two worlds built at the same time then edit different spots of each table, so their pull requests merge
 * without a conflict (appending put every new world at the same last line). The table itself need not be sorted.
 */
export function insertById(src, open, close, text, id, file) {
  const at = src.indexOf(open);
  if (at < 0) throw new Error(`${file}: cannot find \`${open}\``);
  const end = src.indexOf(close, at);
  if (end < 0) throw new Error(`${file}: cannot find the end (${JSON.stringify(close)}) of \`${open}\``);
  if (!text.startsWith('\n')) throw new Error(`${file}: the inserted text must start with a new line`);
  /** @type {{ key: string, start: number }[]} */ const rows = [];
  let pos = src.indexOf('\n', at) + 1;
  let comments = -1;
  while (pos > 0 && pos <= end) {
    const nl = src.indexOf('\n', pos);
    const lineEnd = nl < 0 || nl > end ? end : nl;
    const line = src.slice(pos, lineEnd);
    if (line.startsWith('  //')) { if (comments < 0) comments = pos; } else {
      const m = ENTRY.exec(line);
      if (m) rows.push({ key: entryKey(m), start: comments < 0 ? pos : comments });
      comments = -1;
    }
    pos = lineEnd + 1;
  }
  const byKey = [...rows].sort((a, b) => (a.key < b.key ? -1 : 1));
  const next = byKey.find((r) => r.key > id);
  const prev = byKey.filter((r) => r.key < id).pop();
  const after = prev && rows[rows.indexOf(prev) + 1];
  const where = next ? next.start : after ? after.start : end + 1; // a line start; the text goes before the new line that ends the line above it
  return src.slice(0, where - 1) + text + src.slice(where - 1);
}
const cap = (id) => id[0].toUpperCase() + id.slice(1);

/** The place ids the save already keeps (src/reservedplaces.js), read from its text so --root works. */
export function reservedIds(read) {
  const m = /RESERVED_PLACE_IDS = Object\.freeze\(\[([^\]]*)\]\)/.exec(read('src/reservedplaces.js'));
  if (!m) throw new Error('src/reservedplaces.js: cannot find RESERVED_PLACE_IDS');
  return [...m[1].matchAll(/'([a-z]+)'/g)].map((x) => x[1]);
}

/** The files a world needs, as { edits: {}, creates: { path: text } }: new files only, never an edit (docs/new-world.md). `read(path)` gives a repo file's text; `exists(path)` says whether it is there. */
export function generate({ id, name, desc = `${name} (a new world, behind a dev switch)` }, read, exists) {
  if (!/^[a-z]{3,20}$/.test(id)) throw new Error(`id '${id}': use 3 to 20 lowercase letters (it is the file name and the switch)`);
  // the name is also written inside single quotes (the plan, the contract test); desc only goes into JSON, so it may hold an apostrophe
  if (!name || /['"\\\r\n]/.test(name) || /["\\\r\n]/.test(desc)) throw new Error('name and desc: one line of plain text, no quotes or backslashes (no apostrophe in the name)');
  if (exists(`features/worlds/${id}.json`)) throw new Error(`'${id}' is already a world (features/worlds/${id}.json)`);
  // an old ?switch of the same name would start the new world whenever that flag is on (src/devworlds.js)
  const taken = JSON.parse(read('features/editions.json')).entries.find((e) => e.switches?.includes(`?${id}`));
  if (taken) throw new Error(`'${id}' is already a ?switch (features/editions.json, '${taken.id}'): choose another id`);
  // what the new files lean on without editing it: walk.js reading the switch, the registry and winter folders being read, and the manifest test's words for the gaps
  for (const [file, anchor] of [['src/game/walk.js', 'devWorldShortcut()'], ['src/devworlds.js', 'REGISTRY_IDS'], ['src/world/areas.js', "import.meta.glob('./registry/*.js'"],
    ['src/world/holidayspots.js', "import.meta.glob('./winter/*.js'"], ['test/worldmanifest.test.js', 'devswitch: DEVSWITCH']]) {
    if (!read(file).includes(anchor)) throw new Error(`${file}: cannot find \`${anchor}\``);
  }
  const reserved = reservedIds(read).includes(id); // a reserved id is in the save already: its walk count is kept
  const card = {
    row: { budget: 'staged', flag: null, gate: null, id, jobs: null, map: null, modules: [`src/world/${id}.js`], nameKey: null, region: null, storyPlace: false, storyRecord: null, walksKey: reserved ? id : null },
    edition: { id: `world-${id}`, kind: 'feature', desc, switches: [`?${id}`], default: `off; ?${id}=1 starts a solo walk there (a dev switch, not in the menu)`,
      status: { web: 'flag', ios: 'flag', android: 'flag', board: 'flag', family: 'flag', swift: 'missing' }, note: 'swift: not built' },
    // the tables a dev-switch world has no line in (test/worldmanifest.test.js: 'devswitch' is its DEVSWITCH reason)
    gaps: Object.fromEntries(['catalog', 'walks', 'region', 'map', 'layout', 'land', 'icon', 'jobplaces', 'jobloader', 'picture', 'thumb'].filter((k) => !(reserved && k === 'walks')).map((k) => [k, 'devswitch'])),
    coop: true, // two-player from the start (src/coop/table.js holds only the solo ones; test/coopworlds*.test.js runs the couch checks over it)
    life: true, // the bare world hands the walk a life (test/gorgelife.test.js); set it false if a slice takes it away
    staged: { label: `${id} stages`.padEnd(14), stageCeiling: 65, totalCeiling: 150, stages: [[`${id}b`, 'b', [`src/world/${id}stageb.js`], 'the drawn pieces: out of the landing']] },
  };
  const creates = {
    [`src/world/${id}plan.js`]: planText(id, name),
    [`src/world/${id}stages.js`]: stagesText(id, name),
    [`src/world/${id}stageb.js`]: stageBText(id, name),
    [`src/world/${id}.js`]: worldText(id, name),
    [`test/${id}.contract.test.js`]: contractText(id, name),
    [`src/world/registry/${id}.js`]: registryText(id, `// ${name} (?${id}=1 only: no catalog row, no gate${reserved ? '' : ', no walks key'}; src/world/${id}stages.js).`),
    [`src/world/winter/${id}.js`]: winterText(id, [`// a dev-switch world (src/world/${id}.js): a string of lights across the arrival lane (move it when the place is drawn)`,
      'export const STRINGS = [', '  { points: [[-2.2, 2.6, 22], [2.2, 2.6, 22]], sag: 0.2 },', '];']),
    [`features/worlds/${id}.json`]: cardText(card),
    [`test/budgetworlds/${id}.js`]: budgetText(id, name),
    [`src/world/lively/plans/${id}.js`]: livelyText(id, name),
  };
  for (const p of Object.keys(creates)) if (exists(p)) throw new Error(`${p} is already there`);
  return { edits: {}, creates };
}

/** test/budgetworlds/<id>.js: the world's entry in test/budget.test.js (a file of its own, so two worlds never edit the same lines there). */
function budgetText(id, name) {
  const C = id[0].toUpperCase() + id.slice(1);
  return `// ${id}'s entry in test/budget.test.js (one file per world, so two world pull requests never edit the same lines; scripts/newworld.mjs writes it).
const { load${C}Stages } = await import('../../src/world/${id}stages.js');
await load${C}Stages(); // ${name}'s stage b is part of its build
export { build } from '../../src/world/${id}.js';
`;
}

/** src/world/lively/plans/<id>.js: the starter lively plan (finds, animals, cats and small things; docs/new-world.md "The lively standard"). */
function livelyText(id, name) {
  return `// LIVELY PLAN: ${name.toUpperCase()}. Pure data, read by ../plan.js and ../draw.js; the standard and how to fill this in: docs/new-world.md ("The lively standard").
// Fill every list to the standard for the place's area, keep everything clear of the story spots, wire it (two lines, docs/new-world.md) and add the world's
// line to WORLDS in test/lively.contract.test.js. North is -z, east is +x.

/** @type {import('../plan.js').Plan} */
export const PLAN = {
  id: '${id}',
  clusters: [
    // { x: 4, z: 10, pieces: [['crate', 0, 0], ['sack', 0.7, 0], ['bucket', -0.6, 0.2]] }, // 3 to 7 pieces each, about 12 clusters
  ],
  walls: [], // { x0, z0, x1, z1, nx, nz, y0, y1 }: a wall face to dress (nx, nz point out of the wall)
  roofs: [], // { x0, z0, x1, z1, nx, nz, y }: an eave to dress
  stacks: [
    // { id: 'n-low', x: 6, z: -8, kind: 'low' }, { id: 'n-high', x: 7.4, z: -8.8, kind: 'high', label: 'the crate tower', vantage: true },
  ],
  finds: [
    // { id: '${id}-bell', x: 0, z: 0, on: 'n-high', label: 'a little bell' }, { id: '${id}-button', x: -6, z: 4, label: 'a lost button' },
  ],
  scenics: [], // { id: '${id}-view', x, z, label: 'the view from the wall' }
  animals: [], // { type: 'bird', x, z }: existing critter types only
  moments: [], // { id: '${id}-mouse', label: 'a mouse by the pots', x, z, from: { x, z }, type: 'mouse' }
  tips: [], // { x, z, piece: 'pot', prompt: 'Tip the pot' }
  boxes: [], // { x, z }
  yarn: [], // { x, z }
  strayCap: 3,
  strayHomes: [], // { x, z, roam }: as many homes as strayCap, clear of the story cast
};
Object.freeze(PLAN);
`;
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
/** The golden file's text for the fixture world (test/newworld.test.js): the created files whole, and for each table (the generator only adds lines) the lines it gained. */
export function goldenText(result, read, id) {
  const added = {};
  for (const [p, t] of Object.entries(result.edits)) added[p] = addedLines(read(p), t).out;
  return `${JSON.stringify({ id, creates: result.creates, added }, null, 1)}\n`;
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
