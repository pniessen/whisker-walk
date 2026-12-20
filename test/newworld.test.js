// The world generator (scripts/newworld.mjs, docs/new-world.md): a fixture world, 'testmeadow', is generated from the repo's own tables and compared with a golden file.
// The golden file holds the six files the generator creates (whole; the sixth is its manifest pack, features/worlds/<id>.json) and, for each table it edits, only the lines it adds (it removes none), so the tests do not
// break when another world is added. To change the generator on purpose, regenerate the golden file with `node scripts/newworld.mjs --write-golden --id testmeadow --name "Test Meadow" --desc "Test Meadow (a fixture world)"` and read the diff.
import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync, existsSync, mkdtempSync, writeFileSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { generate, apply, addedLines, argProblem } from '../scripts/newworld.mjs';
import { promote, parseGate, fixtureTree, FIXTURE_OPTS } from '../scripts/newworld-promote.mjs';
import { WORLD, PLACE_R } from '../src/worldmap.js';
import { RESERVED_PLACE_IDS } from '../src/reservedplaces.js';
import { REGIONS } from '../src/regions.js';
import { loadWorlds, ownPack } from '../scripts/worldmanifest.mjs';
import { manifestText } from '../scripts/manifest-from-today.mjs';

const ROOT = new URL('../', import.meta.url).pathname;
const read = (/** @type {string} */ p) => readFileSync(join(ROOT, p), 'utf8');
const exists = (/** @type {string} */ p) => existsSync(join(ROOT, p));
const FIXTURE = { id: 'testmeadow', name: 'Test Meadow', desc: 'Test Meadow (a fixture world)' };
const GOLDEN_FILE = 'test/fixtures/newworld-golden.json';
const PACK = ownPack(FIXTURE.id); // the fixture's manifest row, a pack of its own

/**
 * The world map's text with the fixture's spot free: a real place within 2 * PLACE_R of it is left out of LAYOUT. Only this test's copy
 * changes (in memory, never written), so a real world later put near the spot cannot stop the file. The golden file keeps the spot itself.
 * @param {string} text the text of src/worldmap.js
 */
function spotFreeLayout(text) {
  const from = text.indexOf('export const LAYOUT = Object.freeze({');
  if (from < 0) return text;
  const [fx, fy] = FIXTURE_OPTS.map.split(',').map(Number);
  const to = text.indexOf('\n});', from);
  const block = text.slice(from, to).replace(/\b([a-z]+): \[(-?\d+), (-?\d+)\],? ?/g, (m, _id, x, y) => (Math.hypot(Number(x) - fx, Number(y) - fy) < 2 * PLACE_R ? '' : m));
  return text.slice(0, from) + block + text.slice(to);
}

/** The fixture's tree (fixtureTree) with its own copy of the world map, from `base`. */
function fixtureOwnMap(/** @type {(p: string) => string} */ base) {
  const tree = fixtureTree(base, exists);
  return { read: (/** @type {string} */ p) => (p === 'src/worldmap.js' ? spotFreeLayout(tree.read(p)) : tree.read(p)), exists: tree.exists, list: tree.list };
}

const result = generate(FIXTURE, read, exists);

describe('scripts/newworld.mjs: a reserved id (src/reservedplaces.js)', () => {
  it('keeps the walk count the save already has: the row says so and no walks gap is written', () => {
    const reservedToo = (/** @type {string} */ p) => (p === 'src/reservedplaces.js' ? read(p).replace("'hollow',", "'hollow', 'testmeadow',") : read(p));
    const made = generate(FIXTURE, reservedToo, exists);
    const row = JSON.parse(made.creates[PACK]).worlds.find((/** @type {{ id: string }} */ r) => r.id === FIXTURE.id);
    expect(row.walksKey).toBe(FIXTURE.id);
    expect(made.edits['test/worldmanifest.test.js']).not.toContain(`walks: DEVSWITCH('${FIXTURE.id}')`);
  });
});

describe('scripts/newworld.mjs: the golden fixture world', () => {
  const golden = JSON.parse(read(GOLDEN_FILE));
  it('creates the same six files as the golden file', () => {
    expect(Object.keys(result.creates).sort()).toEqual(Object.keys(golden.creates).sort());
    for (const [p, text] of Object.entries(result.creates)) expect(text, p).toBe(golden.creates[p]);
  });
  it('adds the same lines to each table as the golden file, and removes none', () => {
    expect(Object.keys(result.edits).sort()).toEqual(Object.keys(golden.added).sort());
    for (const [p, text] of Object.entries(result.edits)) {
      const d = addedLines(read(p), text);
      expect(d.lost, `${p}: lines removed`).toBe(0);
      expect(d.out, p).toEqual(golden.added[p]);
    }
  });
  it('writes JavaScript that parses, and tables that keep their shape (the manifest stays sorted and laid out as manifest-from-today.mjs writes it)', () => {
    const dir = mkdtempSync(join(tmpdir(), 'newworld-'));
    apply(result, dir);
    for (const p of [...Object.keys(result.creates).filter((p) => p.endsWith('.js')), 'src/world/areas.js', 'src/devworlds.js']) {
      const copy = join(dir, 'check', p.replace(/\//g, '_').replace(/\.js$/, '.mjs'));
      mkdirSync(dirname(copy), { recursive: true });
      writeFileSync(copy, readFileSync(join(dir, p), 'utf8'));
      expect(() => execFileSync(process.execPath, ['--check', copy], { stdio: 'pipe' }), p).not.toThrow();
    }
    expect(result.creates[PACK]).toBe(manifestText(JSON.parse(result.creates[PACK]).worlds));
    const ids = loadWorlds((p) => result.creates[p] ?? read(p), (d) => [...readdirSync(join(ROOT, d)), `${FIXTURE.id}.json`]).worlds.map((r) => r.id);
    expect(ids).toEqual([...ids].sort());
    expect(ids).toContain(FIXTURE.id);
    expect(JSON.parse(result.edits['features/editions.json']).entries.some((/** @type {{ id: string }} */ e) => e.id === `world-${FIXTURE.id}`)).toBe(true);
  });
  it('is never a save change: no walks key, no story record, no catalog row', () => {
    const row = JSON.parse(result.creates[PACK]).worlds.find((/** @type {{ id: string }} */ r) => r.id === FIXTURE.id);
    expect(row).toMatchObject({ budget: 'staged', flag: null, gate: null, map: null, storyPlace: false, storyRecord: null, walksKey: null });
    for (const p of Object.keys(result.edits)) expect(p, 'the generator must not touch the save').not.toMatch(/prog|placestory|supabase/);
  });
});

describe('scripts/newworld.mjs: refusals', () => {
  it('refuses an apostrophe or a line break in the name, but not an apostrophe in the desc', () => {
    for (const name of ["Burdock's Wood", 'two\nlines', 'two\rlines']) expect(() => generate({ id: 'goodid', name }, read, exists), name).toThrow(/no quotes/);
    expect(() => generate({ ...FIXTURE, desc: "a hedgehog's wood" }, read, exists)).not.toThrow();
  });
  it('refuses an id that is already a ?switch: the old flag would start the new world', () => {
    for (const id of ['jobs', 'grow', 'tunnels', 'jobdev']) expect(() => generate({ id, name: 'X' }, read, exists), id).toThrow(/already a \?switch/);
  });
  it('names the plan\'s bounds <ID>_BOUNDS, which the Winter Lights test reads, so a resized place is checked as drawn', () => {
    expect(result.creates[`src/world/${FIXTURE.id}plan.js`]).toContain('export const TESTMEADOW_BOUNDS = ');
  });
  it('writes a world a walk can start in: places of interest for the gnome, and only errands it can finish', () => {
    expect(result.creates[`src/world/${FIXTURE.id}plan.js`]).toMatch(/_POIS = Object\.freeze\(\[\[0, 0\], \[0, 14\]\]/);
    const world = result.creates[`src/world/${FIXTURE.id}.js`];
    expect(world).toContain('pois: P.TESTMEADOW_POIS.map(');
    expect(world).toContain("goalTypes: Object.freeze(['critter', 'photo', 'treasure', 'friend'])");
  });
  it('writes a typed build(), so a new world passes typecheck:nia as generated', () => {
    expect(result.creates[`src/world/${FIXTURE.id}.js`]).toContain("export function build(/** @type {import('three').Scene} */ scene) {");
  });
  it('refuses a world that exists, a bad id and a quote in the name', () => {
    expect(() => generate({ id: 'snowville', name: 'Snowville' }, read, exists)).toThrow(/already a world/);
    expect(() => generate({ id: 'Bad Id', name: 'x' }, read, exists)).toThrow(/lowercase/);
    expect(() => generate({ id: 'goodid', name: 'say "hi"' }, read, exists)).toThrow(/no quotes/);
  });
  it('stops with a message, writing nothing, when a table has lost its anchor', () => {
    const broken = (/** @type {string} */ p) => (p === 'src/devworlds.js' ? '// nothing here\n' : read(p));
    expect(() => generate(FIXTURE, broken, exists)).toThrow(/src\/devworlds\.js: cannot find/);
  });
});

describe('scripts/newworld.mjs --promote: the golden fixture world', () => {
  const tree = fixtureOwnMap(read);
  // promote() runs in beforeAll, not while this block is collected: an overlap then fails these tests, not the whole file
  /** @type {ReturnType<typeof promote>} */ let out;
  beforeAll(() => { out = promote(FIXTURE_OPTS, tree.read, tree.exists, tree.list); });
  const golden = JSON.parse(read('test/fixtures/newworld-promote-golden.json'));
  const row = () => JSON.parse(out.edits[PACK]).worlds.find((/** @type {{ id: string }} */ r) => r.id === FIXTURE.id);
  it('makes the same changes as the golden file: lines added whole, lines changed in place counted', () => {
    expect(out.creates).toEqual({});
    expect(Object.keys(out.edits).sort()).toEqual([...Object.keys(golden.added), ...Object.keys(golden.inplace)].sort());
    for (const [p, text] of Object.entries(out.edits)) {
      const d = addedLines(tree.read(p), text);
      if (golden.added[p]) {
        expect(d.lost, `${p}: lines removed`).toBe(0);
        expect(d.out, p).toEqual(golden.added[p]);
      } else {
        expect(d.lost, `${p}: lines changed`).toBe(golden.inplace[p]);
        expect(d.out.join('\n'), p).toContain(FIXTURE.id);
      }
    }
  });
  it('writes the manifest row of a real place', () => {
    expect(row()).toMatchObject({ gate: 'tele', map: { node: FIXTURE.id, table: 'GATE_PLACES' }, nameKey: `CATALOG.areas.${FIXTURE.id}.name`, region: 'suburban', storyRecord: FIXTURE.id, walksKey: FIXTURE.id, jobs: null });
    expect(out.edits['src/progcatalogue.js']).toContain("testmeadow: { name: 'Test Meadow', price: 0, requires: { area: 'farm', walks: 2 }, gate: 'tele' },");
  });
  it('a road gate is a street place with a price', () => {
    const road = promote({ ...FIXTURE_OPTS, gate: 'road:park:2:75' }, tree.read, tree.exists, tree.list);
    expect(road.edits['src/progcatalogue.js']).toContain("testmeadow: { name: 'Test Meadow', price: 75, requires: { area: 'park', walks: 2 } },");
    expect(JSON.parse(road.edits[PACK]).worlds.find((/** @type {{ id: string }} */ r) => r.id === FIXTURE.id)).toMatchObject({ gate: null, map: { table: 'STREET_PLACES' } });
  });
  it('a real world placed near the fixture spot: the file still loads, and the fixture leaves that place out of its own layout', () => {
    const near = (/** @type {string} */ p) => (p === 'src/worldmap.js' ? read(p).replace('export const LAYOUT = Object.freeze({', 'export const LAYOUT = Object.freeze({\n  pretend: [100, 150],') : read(p));
    const t = fixtureOwnMap(near);
    const made = promote(FIXTURE_OPTS, t.read, t.exists, t.list);
    const p = 'src/worldmap.js';
    expect(t.read(p)).not.toContain('pretend');
    const d = addedLines(t.read(p), made.edits[p]);
    expect(d.lost, `${p}: lines changed`).toBe(golden.inplace[p]);
    expect(d.out.join('\n'), p).toContain(`${FIXTURE.id}: [100, 90],`);
  });
  it('never touches the save', () => {
    for (const p of Object.keys(out.edits)) expect(p).not.toMatch(/progsanitize|progfields|saveformat|save-keys|placestory\/save|jobsave|reservedplaces|supabase/);
  });
  it('writes JavaScript that parses', () => {
    const dir = mkdtempSync(join(tmpdir(), 'newworld-'));
    for (const [p, text] of Object.entries(out.edits).filter(([p]) => p.endsWith('.js'))) {
      const copy = join(dir, p.replace(/\//g, '_').replace(/\.js$/, '.mjs'));
      writeFileSync(copy, text);
      expect(() => execFileSync(process.execPath, ['--check', copy], { stdio: 'pipe' }), p).not.toThrow();
    }
  });
});

describe('scripts/newworld.mjs --promote: refusals', () => {
  const tree = fixtureOwnMap(read);
  const run = (/** @type {Partial<typeof FIXTURE_OPTS> | Record<string, string>} */ over) => () => promote({ ...FIXTURE_OPTS, ...over }, tree.read, tree.exists, tree.list);
  it('only a dev-switch world whose id the save has reserved', () => {
    expect(run({ id: 'nowhere' })).toThrow(/not a world yet/);
    expect(run({ id: 'snowville' })).toThrow(/already a place/);
    expect(() => promote(FIXTURE_OPTS, (p) => (p === 'src/reservedplaces.js' ? read(p) : tree.read(p)), tree.exists, tree.list)).toThrow(/not reserved in the save/);
    expect(RESERVED_PLACE_IDS).not.toContain(FIXTURE.id);
  });
  it('a gate, host, region or spot that cannot be', () => {
    expect(run({ gate: 'door:farm' })).toThrow(/--gate/);
    expect(run({ gate: 'tele:nowhere:2' })).toThrow(/not a place/);
    expect(run({ region: 'sky' })).toThrow(/cannot find/);
    expect(run({ map: '1130,530' })).toThrow(/overlaps 'park'/);
    expect(run({ map: '10,10' })).toThrow(/inside/);
    expect(run({ map: 'there' })).toThrow(/x,y/);
    expect(parseGate('road:park:2:75')).toEqual({ kind: 'road', host: 'park', walks: 2, price: 75 });
  });
  it('a region or gate host with pattern characters', () => {
    for (const region of ['sub.*', '(urban)', 'urban|shore', "x', members: ["]) expect(run({ region }), region).toThrow(/--region/);
    for (const gate of ['tele:.*:2', 'tele:fa(rm:2', 'road:park|farm:2:75']) expect(run({ gate }), gate).toThrow(/--gate/);
  });
  it('knows the world map\'s real size', () => {
    expect(run({ map: `${WORLD.w - PLACE_R + 1},330` })).toThrow(`inside the ${WORLD.w} x ${WORLD.h} map`);
    expect(run({ map: `120,${PLACE_R - 1}` })).toThrow(`keep it ${PLACE_R} inside`);
  });
  it('the generator keeps a reserved id\'s walk count in its row, and asks for no gap there', () => {
    // a made-up reserved id, not a real world: greatwall's own row is on the map now, so the generator refuses it as already a world
    const reservedMeadow = (/** @type {string} */ p) => (p === 'src/reservedplaces.js' ? read(p).replace("'hollow',", "'hollow', 'testmeadow',") : read(p));
    const made = generate({ id: 'testmeadow', name: 'Test meadow' }, reservedMeadow, exists);
    expect(JSON.parse(made.creates[PACK]).worlds.find((/** @type {{ id: string }} */ r) => r.id === 'testmeadow')).toMatchObject({ walksKey: 'testmeadow' });
    expect(made.edits['test/worldmanifest.test.js']).not.toContain("walks: DEVSWITCH('testmeadow')");
  });
});

describe('the wild region is the five clan lands only (docs/new-world.md)', () => {
  const CLANS = ['woods', 'river', 'moor', 'pines', 'gorge'];
  it('no other world is filed there, in the manifest or in src/regions.js', () => {
    const rows = loadWorlds().worlds.filter((/** @type {{ region: string | null }} */ r) => r.region === 'wild').map((/** @type {{ id: string }} */ r) => r.id);
    const members = REGIONS.filter((r) => r.id === 'wild').flatMap((r) => r.members);
    for (const id of [...rows, ...members]) expect(CLANS, `'${id}' is not a clan land: give it another region`).toContain(id);
  });
  it('--promote refuses to file a world there, and writes nothing', () => {
    // a temp copy of every file a promotion of the fixture world reads, so only the refusal stands between it and a write
    const tree = fixtureOwnMap(read);
    const files = [...Object.keys(promote(FIXTURE_OPTS, tree.read, tree.exists, tree.list).edits), 'src/reservedplaces.js', `src/world/${FIXTURE.id}plan.js`];
    const dir = mkdtempSync(join(tmpdir(), 'newworld-wild-'));
    apply({ edits: Object.fromEntries(files.map((p) => [p, tree.read(p)])), creates: {} }, dir);
    const { id, map, gate } = FIXTURE_OPTS;
    const run = spawnSync(process.execPath, [join(ROOT, 'scripts/newworld.mjs'), '--promote', id, '--region', 'wild', '--map', map, '--gate', gate, '--root', dir], { encoding: 'utf8' });
    expect(run.stderr).toMatch(/--region 'wild': it is the five clan lands only/);
    expect(run.status).toBe(1);
    for (const p of files) expect(readFileSync(join(dir, p), 'utf8'), p).toBe(tree.read(p));
  });
});

/** A temp --root holding the files a command reads: each read is traced by running the same call in process on `view`, so the spawned command sees what the test sees. */
function tempRootFor(/** @type {(p: string) => string} */ view, /** @type {(p: string) => boolean} */ exists, /** @type {(r: (p: string) => string, e: (p: string) => boolean) => void} */ run) {
  const dir = mkdtempSync(join(tmpdir(), 'newworld-argv-'));
  /** @type {Map<string, string>} */ const seen = new Map();
  const reads = (/** @type {string} */ p) => { const t = view(p); seen.set(p, t); return t; };
  /** @type {Set<string>} */ const found = new Set();
  const finds = (/** @type {string} */ p) => { const e = exists(p); if (e) found.add(p); return e; };
  run(reads, finds);
  for (const [p, t] of seen) { mkdirSync(dirname(join(dir, p)), { recursive: true }); writeFileSync(join(dir, p), t); }
  for (const p of found) if (!seen.has(p)) { mkdirSync(dirname(join(dir, p)), { recursive: true }); writeFileSync(join(dir, p), ''); }
  return dir;
}
/** Every file under `dir` with its text: a command that refuses must leave this exactly as it was. */
function snapshot(/** @type {string} */ dir) {
  return Object.fromEntries(readdirSync(dir, { recursive: true }).map(String).filter((p) => statSync(join(dir, p)).isFile()).map((p) => [p, readFileSync(join(dir, p), 'utf8')]));
}
const cli = (/** @type {string[]} */ args) => spawnSync(process.execPath, [join(ROOT, 'scripts/newworld.mjs'), ...args], { encoding: 'utf8' });

describe('scripts/newworld.mjs: the command line refuses what it does not know, before it reads or writes', () => {
  const FIX_ARGS = ['--id', FIXTURE.id, '--name', FIXTURE.name, '--desc', FIXTURE.desc];
  const PROMOTE_ARGS = ['--promote', FIXTURE_OPTS.id, '--region', FIXTURE_OPTS.region, '--map', FIXTURE_OPTS.map, '--gate', FIXTURE_OPTS.gate, '--icon', FIXTURE_OPTS.icon, '--land', FIXTURE_OPTS.land];
  const newRoot = () => tempRootFor(read, exists, (r, e) => generate(FIXTURE, r, e));
  const tree = fixtureTree(read, exists);
  const promoteRoot = () => tempRootFor(tree.read, tree.exists, (r, e) => promote(FIXTURE_OPTS, r, e, tree.list));

  it('refuses an unknown, mistyped or value-less option, a --flag=value form and a stray word: the option is named and no file changes', () => {
    /** @type {{ opt: string, root: () => string, args: (d: string) => string[] }[]} */
    const cases = [
      { opt: '--dry-run', root: promoteRoot, args: (d) => [...PROMOTE_ARGS, '--dry-run', '--root', d] },
      { opt: '--dyr', root: newRoot, args: (d) => [...FIX_ARGS, '--dyr', '--root', d] },
      { opt: '--frobnicate', root: newRoot, args: (d) => [...FIX_ARGS, '--frobnicate', '--root', d] },
      { opt: '--id=testmeadow', root: newRoot, args: (d) => ['--id=testmeadow', '--name', FIXTURE.name, '--root', d] },
      { opt: 'extra', root: newRoot, args: (d) => [...FIX_ARGS, 'extra', '--root', d] },
      // --dry is in these, so a regression could list the files but never write them
      { opt: '--root', root: newRoot, args: () => [...FIX_ARGS, '--dry', '--root'] },
      { opt: '--name', root: newRoot, args: (d) => ['--id', FIXTURE.id, '--name', '--root', d, '--dry'] },
      { opt: '--map', root: promoteRoot, args: (d) => [...PROMOTE_ARGS.slice(0, 4), '--map', '--gate', FIXTURE_OPTS.gate, '--dry', '--root', d] },
    ];
    for (const c of cases) {
      const dir = c.root();
      const before = snapshot(dir);
      const run = cli(c.args(dir));
      expect(run.status, c.opt).toBe(2);
      expect(run.stderr, c.opt).toContain(c.opt);
      expect(snapshot(dir), `${c.opt}: a file changed`).toEqual(before);
    }
  });

  it('still runs the documented commands: --dry lists and writes nothing, --write-golden reproduces the golden file, a write creates the files', () => {
    const dir = newRoot();
    const before = snapshot(dir);
    const dry = cli([...FIX_ARGS, '--dry', '--root', dir]);
    expect(dry.status, dry.stderr).toBe(0);
    expect(dry.stdout).toContain(`create src/world/${FIXTURE.id}.js`);
    expect(snapshot(dir)).toEqual(before);
    // the golden is taken before the write: it compares the repo's own tables, which a write changes
    mkdirSync(join(dir, 'test/fixtures'), { recursive: true });
    const golden = cli(['--write-golden', ...FIX_ARGS, '--root', dir]);
    expect(golden.status, golden.stderr).toBe(0);
    expect(readFileSync(join(dir, GOLDEN_FILE), 'utf8')).toBe(read(GOLDEN_FILE));
    const written = cli([...FIX_ARGS, '--root', dir]);
    expect(written.status, written.stderr).toBe(0);
    for (const [p, t] of Object.entries(result.creates)) expect(readFileSync(join(dir, p), 'utf8'), p).toBe(t);
  });

  it('still runs a documented --promote: --dry lists the edits and writes nothing, a write makes them', () => {
    const dir = promoteRoot();
    const before = snapshot(dir);
    const dry = cli([...PROMOTE_ARGS, '--dry', '--root', dir]);
    expect(dry.status, dry.stderr).toBe(0);
    expect(dry.stdout).toContain(`edit   ${PACK}`);
    expect(snapshot(dir)).toEqual(before);
    const out = promote(FIXTURE_OPTS, tree.read, tree.exists, tree.list);
    const written = cli([...PROMOTE_ARGS, '--root', dir]);
    expect(written.status, written.stderr).toBe(0);
    for (const [p, t] of Object.entries(out.edits)) expect(readFileSync(join(dir, p), 'utf8'), p).toBe(t);
  });

  it('argProblem: a known option with its value is fine, and a stray word or a missing value is named', () => {
    expect(argProblem([...FIX_ARGS, '--dry', '--root', '/tmp/x'])).toBeNull();
    expect(argProblem(['--write-golden', ...FIX_ARGS])).toBeNull();
    expect(argProblem(['--root'])).toMatch(/'--root' needs a value/);
    expect(argProblem(['--dry-run'])).toMatch(/unknown option '--dry-run'/);
    expect(argProblem(['hollow'])).toMatch(/'hollow' is not an option/);
  });
});
