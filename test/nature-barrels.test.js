// The nature kits' barrels (natureplant.js, natureground.js, naturewater.js) re-export every module of their kit. A world that
// imports through one carries modules it never uses in its lazy stage (about 1 to 4 kB gzipped each), so a world imports the
// kit's own modules instead (natureplantwoody.js, naturegroundmat.js, ...). Only tests may use a barrel.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';

const SRC = new URL('../src/', import.meta.url);
const BARRELS = ['natureplant', 'natureground', 'naturewater'];
// Files not yet changed (#2260 changes them). Remove an entry when its file stops importing the barrel; the test also fails on a stale entry.
const NOT_YET = ['src/world/alpinefirstview.js', 'src/world/granitegiantlife.js', 'src/world/greatwallplants.js'];

/** @param {URL} dir @returns {string[]} */
function jsFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? jsFiles(new URL(`${e.name}/`, dir)) : e.name.endsWith('.js') ? [new URL(e.name, dir).pathname] : []);
}

describe('nature kit barrels', () => {
  const importers = jsFiles(SRC)
    .filter((f) => !BARRELS.some((b) => f.endsWith(`/${b}.js`)))
    .filter((f) => BARRELS.some((b) => new RegExp(`^\\s*(import|export)\\b[^;]*from\\s*['"]\\./${b}\\.js['"]`, 'm').test(readFileSync(f, 'utf8'))))
    .map((f) => 'src/' + f.split('/src/')[1]);

  it('no world imports a kit through its barrel', () => {
    expect(importers.filter((f) => !NOT_YET.includes(f))).toEqual([]);
  });
  it('the not-yet list has no stale entries', () => {
    expect(NOT_YET.filter((f) => !importers.includes(f))).toEqual([]);
  });
});
