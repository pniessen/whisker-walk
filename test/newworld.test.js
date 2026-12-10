// The world generator (scripts/newworld.mjs, docs/new-world.md): a fixture world, 'testmeadow', is generated from the repo's own tables and compared with a golden file.
// The golden file holds the five files the generator creates (whole) and, for each table it edits, only the lines it adds (it removes none), so the tests do not
// break when another world is added. To change the generator on purpose, regenerate the golden file with `node scripts/newworld.mjs --write-golden --id testmeadow --name "Test Meadow" --desc "Test Meadow (a fixture world)"` and read the diff.
import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync, mkdtempSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { execFileSync } from 'node:child_process';
import { generate, apply, addedLines } from '../scripts/newworld.mjs';

const ROOT = new URL('../', import.meta.url).pathname;
const read = (/** @type {string} */ p) => readFileSync(join(ROOT, p), 'utf8');
const exists = (/** @type {string} */ p) => existsSync(join(ROOT, p));
const FIXTURE = { id: 'testmeadow', name: 'Test Meadow', desc: 'Test Meadow (a fixture world)' };
const GOLDEN_FILE = 'test/fixtures/newworld-golden.json';

const result = generate(FIXTURE, read, exists);

describe('scripts/newworld.mjs: a reserved id (src/reservedplaces.js)', () => {
  it('keeps the walk count the save already has: the row says so and no walks gap is written', () => {
    const reservedToo = (/** @type {string} */ p) => (p === 'src/reservedplaces.js' ? read(p).replace("'hollow',", "'hollow', 'testmeadow',") : read(p));
    const { edits } = generate(FIXTURE, reservedToo, exists);
    const row = JSON.parse(edits['features/worlds.json']).worlds.find((/** @type {{ id: string }} */ r) => r.id === FIXTURE.id);
    expect(row.walksKey).toBe(FIXTURE.id);
    expect(edits['test/worldmanifest.test.js']).not.toContain(`walks: DEVSWITCH('${FIXTURE.id}')`);
  });
});

describe('scripts/newworld.mjs: the golden fixture world', () => {
  const golden = JSON.parse(read(GOLDEN_FILE));
  it('creates the same five files as the golden file', () => {
    expect(Object.keys(result.creates).sort()).toEqual(Object.keys(golden.creates).sort());
    for (const [p, text] of Object.entries(result.creates)) expect(text, p).toBe(golden.creates[p]);
  });
  it('adds the same lines to each table as the golden file, and changes the hand lists in place by one id', () => {
    expect(Object.keys(result.edits).sort()).toEqual([...Object.keys(golden.added), ...Object.keys(golden.inplace)].sort());
    for (const [p, text] of Object.entries(result.edits)) {
      const d = addedLines(read(p), text);
      if (golden.added[p]) {
        expect(d.lost, `${p}: lines removed`).toBe(0);
        expect(d.out, p).toEqual(golden.added[p]);
      } else {
        expect(d.lost, `${p}: lines changed`).toBe(golden.inplace[p]);
        expect(d.out, p).toHaveLength(golden.inplace[p]);
        for (const l of d.out) expect(l, p).toContain(`'${FIXTURE.id}'`);
      }
    }
  });
  it('writes JavaScript that parses, and tables that keep their shape (the manifest stays sorted and laid out as manifest-from-today.mjs writes it)', () => {
    const dir = mkdtempSync(join(tmpdir(), 'newworld-'));
    apply(result, dir);
    for (const p of [...Object.keys(result.creates), 'src/world/areas.js', 'src/devworlds.js']) {
      const copy = join(dir, 'check', p.replace(/\//g, '_').replace(/\.js$/, '.mjs'));
      mkdirSync(dirname(copy), { recursive: true });
      writeFileSync(copy, readFileSync(join(dir, p), 'utf8'));
      expect(() => execFileSync(process.execPath, ['--check', copy], { stdio: 'pipe' }), p).not.toThrow();
    }
    const ids = JSON.parse(result.edits['features/worlds.json']).worlds.map((/** @type {{ id: string }} */ r) => r.id);
    expect(ids).toEqual([...ids].sort());
    expect(ids).toContain(FIXTURE.id);
    expect(JSON.parse(result.edits['features/editions.json']).entries.some((/** @type {{ id: string }} */ e) => e.id === `world-${FIXTURE.id}`)).toBe(true);
  });
  it('is never a save change: no walks key, no story record, no catalog row', () => {
    const row = JSON.parse(result.edits['features/worlds.json']).worlds.find((/** @type {{ id: string }} */ r) => r.id === FIXTURE.id);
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
  it('checks the new Winter Lights string against the plan\'s bounds, not an assumed size', () => {
    const t = result.edits['test/holidaylightsdecor.test.js'];
    expect(t).toContain(`const { TESTMEADOW_BOUNDS } = await import('../src/world/testmeadowplan.js');`);
    expect(t).toContain('testmeadow: TESTMEADOW_BOUNDS,');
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
