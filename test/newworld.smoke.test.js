// The guard that keeps the world generator (scripts/newworld.mjs, docs/new-world.md) working as main changes. It runs generate() for a
// throwaway world against TODAY's files, in memory; then writes that world into a temporary copy of the repo and runs on it what a real
// new world would have to pass: the noImplicitAny type check and the world-manifest contract (with the other tests that look at every area).
// A red run names the file and the anchor: put the anchor back, or teach scripts/newworld.mjs the new shape.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';
import { stripVTControlCharacters } from 'node:util';
import { generate, apply } from '../scripts/newworld.mjs';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const read = (/** @type {string} */ p) => readFileSync(join(ROOT, p), 'utf8');
const exists = (/** @type {string} */ p) => existsSync(join(ROOT, p));
const WORLD = { id: 'smokeworld', name: 'Smoke World' };

// every place the generator writes into, or leans on, in a file it does not own
const ANCHORS = [
  ['src/world/areas.js', 'const loaders = {'],
  ['src/world/areas.js', 'const entryModules = {'],
  ['src/devworlds.js', 'const SWITCHES = {'],
  ['src/game/walk.js', 'devWorldShortcut()'],
  ['scripts/buildjson.mjs', 'export const STAGED_AREAS = Object.freeze(['],
  ['features/editions.json', '{"id":"den-upstairs"'],
  ['src/coop/table.js', 'export const COOP_READY'],
  ['src/world/holidayspots.js', 'export const WINTER_STRINGS = Object.freeze({'],
  ['test/worldmanifest.test.js', 'const KNOWN_GAPS = {'],
  ['test/worldmanifest.test.js', 'const DEVSWITCH = '],
];

describe('the world generator still fits today\'s files', () => {
  it('generates a throwaway world in memory (a failure names the file and the anchor it cannot find)', () => {
    expect(() => generate(WORLD, read, exists)).not.toThrow();
  });
  it.each(ANCHORS)('says which file and anchor is gone: %s, %s', (file, anchor) => {
    expect(read(file), `${file}: the anchor \`${anchor}\` is gone`).toContain(anchor);
    // one space inside the anchor, as a reformat would (features/editions.json stays valid JSON)
    const moved = (/** @type {string} */ p) => (p === file ? read(p).replaceAll(anchor, `${anchor[0]} ${anchor.slice(1)}`) : read(p));
    expect(() => generate(WORLD, moved, exists)).toThrow(`${file}: cannot find`);
  });
});

describe('a generated world passes the checks, in a temporary copy of the repo', () => {
  let dir = '';
  /** Runs a node script in the copy; resolves with what it printed and whether it passed. Not the synchronous kind: the test worker must keep answering vitest. */
  const run = (/** @type {string[]} */ args) => {
    const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(VITEST|WW_TEST|TEST$|NODE_ENV$)/.test(k)));
    return new Promise((done) => {
      execFile(process.execPath, args, { cwd: dir, env, maxBuffer: 1 << 26 }, (err, stdout, stderr) => done({ ok: !err, out: stripVTControlCharacters(`${stdout}${stderr}`) })); // CI forces colour: strip it before matching
    });
  };
  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), 'newworld-smoke-'));
    // what those checks read; a file one of them starts to import from elsewhere goes in this list (the failure's output names it)
    for (const p of ['src', 'test', 'scripts', 'features', 'public/places', 'tools/verify/bake-places-views.js', 'ios/refresh-lib.mjs', 'package.json', 'vite.config.js', 'jsconfig.json', 'jsconfig.noimplicitany.json']) {
      cpSync(join(ROOT, p), join(dir, p), { recursive: true });
    }
    symlinkSync(join(ROOT, 'node_modules'), join(dir, 'node_modules'), 'junction');
    apply(generate(WORLD, read, exists), dir);
  }, 120_000);
  afterAll(() => { if (dir) rmSync(dir, { recursive: true, force: true }); });

  it('the noImplicitAny ratchet (npm run typecheck:nia)', async () => {
    const r = await run(['scripts/typecheck.mjs', '--project', 'jsconfig.noimplicitany.json', '--baseline', 'scripts/typecheck-nia-baseline.json']);
    expect(r.ok, r.out).toBe(true);
  }, 300_000);
  it('the world-manifest contract, the new world\'s own contract, and the tests that look at every area', async () => {
    const files = ['test/worldmanifest.test.js', `test/${WORLD.id}.contract.test.js`, 'test/holidaylightsdecor.test.js', 'test/worldwalk.thumbs.test.js'];
    const r = await run(['node_modules/vitest/vitest.mjs', 'run', '--no-cache', '--maxWorkers=1', ...files]);
    expect(r.ok, r.out).toBe(true);
    expect(r.out).toContain(`Test Files  ${files.length} passed`);
  }, 300_000);
});
