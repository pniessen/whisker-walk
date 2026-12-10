// A ratchet for CLAUDE.md "Tests that read source as text": readSource() (helpers/readsrc.js) only neutralises
// ONE-line `/** @tag ... */` comments, so a src file a test reads must not gain multi-line annotation blocks.
// The ceilings (fixtures/readsource-jsdoc.json) are the counts on the day each file was recorded; they only go down.
import { readFileSync, readdirSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { HOME_FILES, INIT_PARTS, WALK_PARTS } from './helpers/readsrc.js';

const ROOT = new URL('../', import.meta.url);
const text = (rel) => readFileSync(new URL(rel, ROOT), 'utf8');
const jsUnder = (dir) => readdirSync(new URL(`${dir}/`, ROOT), { recursive: true })
  .map((f) => `${dir}/${String(f).replace(/\\/g, '/')}`).filter((f) => f.endsWith('.js'));

// The src files a test's text names, as readSource('src/a.js'), as a list handed to readSource, or as a path under
// src/ for a local `read` over neutralise(). A template whose whole file name is filled in (`src/world/${f}.js`)
// counts the files there whose names the test quotes; a part-filled one (`src/world/beauty${n}.js`) counts every
// file it could name.
function namedIn(source, src) {
  const out = [];
  const code = source.replace(/\bfrom\s+(['"])[^'"\n]*\1|\bimport\s*\(\s*(['"`])[^'"`\n]*\2\s*\)/g, '');
  const quoted = new Set([...code.matchAll(/(['"`])([\w-]+)\1/g)].map((m) => m[2]));
  for (const [, , raw] of code.matchAll(/(['"`])((?:\.\.\/|\.\/)*[\w./${}-]*?\.js)\1/g)) {
    const path = raw.replace(/^(\.\.\/|\.\/)+/, '').replace(/^(?!src\/)/, 'src/');
    if (!path.includes('${')) { if (src.has(path)) out.push(path); continue; }
    const whole = /^(.*\/)\$\{[^}]*\}\.js$/.exec(path);
    if (whole) { out.push(...[...quoted].map((n) => `${whole[1]}${n}.js`).filter((f) => src.has(f))); continue; }
    const parts = path.split(/\$\{[^}]*\}/).map((p) => p.replace(/[.\\]/g, '\\$&'));
    const re = new RegExp(`^${parts.join('[^/]*')}$`);
    out.push(...[...src].filter((f) => re.test(f)));
  }
  return out;
}

function readFiles() {
  const src = new Set(jsUnder('src'));
  const files = new Set([
    ...HOME_FILES.map((f) => `src/ui/${f}.js`),
    ...INIT_PARTS,
    ...[...WALK_PARTS, 'walkconsts'].map((f) => `src/game/${f}.js`),
  ]);
  for (const test of jsUnder('test')) {
    if (test === 'test/pinjsdoc.test.js') continue;
    const source = text(test);
    if (!source.includes('readsrc')) continue;
    for (const f of namedIn(source, src)) files.add(f);
  }
  return [...files].sort();
}

// Multi-line `/** ... */` blocks that carry a tag (`{@link x}` in prose is not one).
const multiLineTagged = (source) => (source.match(/\/\*\*(?:[^*]|\*(?!\/))*\*\//g) ?? [])
  .filter((c) => c.includes('\n') && /(?<![{\w])@[a-z]+/i.test(c)).length;

describe('files read as text keep their annotations on one line', () => {
  const ceilings = JSON.parse(text('test/fixtures/readsource-jsdoc.json'));
  const files = readFiles();

  it('finds the files the tests read', () => {
    expect(files.length).toBeGreaterThan(150);
    for (const f of ['src/main.js', 'src/game/walk.js', 'src/game/clanfight.js', 'src/game/clanfightstage.js', 'src/worldwalk/index.js']) expect(files).toContain(f);
  });

  it('counts a multi-line tagged block, and only that', () => {
    expect(multiLineTagged('/**\n * @param {number} a\n */\nfunction f(a) {}\n')).toBe(1);
    expect(multiLineTagged('/** @param {number} a */\n/**\n * Prose, see {@link f}.\n */\n// @type\n')).toBe(0);
  });

  it('no read file has more multi-line blocks than recorded', () => {
    const over = files.map((f) => [f, multiLineTagged(text(f)), ceilings[f] ?? 0]).filter(([, n, max]) => n > max)
      .map(([f, n, max]) => `${f}: ${n} multi-line JSDoc blocks (ceiling ${max}). Write the annotation on one line: /** @param {Name} c */, with a long type as a one-line /** @typedef {...} Name */ and prose as // comments.`);
    expect(over).toEqual([]);
  });
});
