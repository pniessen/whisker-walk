// The one feature list (features/editions.json) must stay honest. This fails when:
//   - a URL switch (?name) read in src/, or a build constant (build:__X__), has no entry in the list;
//   - an entry names a switch that no longer exists in src/;
//   - a settings key (DEFAULTS in src/settings.js) belongs to no entry, or an entry names one that is gone;
//   - a place in CATALOG.areas has no `place-*` entry (field `area`);
//   - an entry lacks a status for any edition, or a "differs" has no `why`;
//   - docs/editions.md is not what the generator writes from the list (run `npm run editions -- --md`).
//
// HOW TO ADD AN ENTRY (a new feature, place, setting or ?switch): add one line to features/editions.json:
//   {"id":"my-feature","kind":"feature","desc":"one plain sentence","switches":["?myflag"],"default":"off",
//    "settings":["mySettingKey"],"status":{"web":"flag","ios":"flag","android":"flag","board":"flag","family":"flag","swift":"missing"}}
// `switches` and `settings` only when it has them; a place also has `"area":"<id>"`. Status per edition (all six, every time):
// on | off | flag (behind a switch) | na (not applicable) | differs (needs "why":{"<edition>":"..."}) | missing (not built there yet).
// Then `npm run editions` shows the gaps, and `npm run editions -- --md` rewrites docs/editions.md.
// A world in the registry keeps its line on its own card instead (features/worlds/<id>.json, "edition"; scripts/newworld.mjs writes it): loadList reads both.
// How switches are found (and so what to keep to): scripts/editionslib.mjs.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { readSource } from './helpers/readsrc.js';
import { CATALOG } from '../src/progression.js';
import { EDITIONS, loadList, loadCoreList, listSrc, scanSwitches, settingKeys, shapeProblems, markdown } from '../scripts/editionslib.mjs';

const ROOT = new URL('../', import.meta.url).pathname;
const list = loadList(ROOT);
const found = scanSwitches(readSource, listSrc(ROOT));
const listed = new Set(list.entries.flatMap((e) => e.switches ?? []));

describe('features/editions.json', () => {
  it('names the six editions, and every entry has a status for each (and a why for "differs")', () => {
    expect(list.editions).toEqual(EDITIONS);
    expect(shapeProblems(list)).toEqual([]);
  });
  it('has a docs/editions.md that matches the list (stale: run `npm run editions -- --md`)', () => {
    expect(readFileSync(ROOT + 'docs/editions.md', 'utf8')).toBe(markdown(loadCoreList(ROOT))); // (features/editions.json; the world cards' lines are not on the page)
  });
  it('has an entry for every ?switch and build constant read in src/', () => {
    const missing = [...found].filter(([tok]) => !listed.has(tok)).map(([tok, f]) => `${tok} (${f})`);
    expect(missing, 'add each of these to features/editions.json (see the top of test/editions.test.js)').toEqual([]);
  });
  it('names no switch that no longer exists', () => {
    expect([...listed].filter((tok) => !found.has(tok))).toEqual([]);
  });
  it('covers every settings key, and names no key that is gone', () => {
    const keys = settingKeys(readSource);
    const named = new Set(list.entries.flatMap((e) => e.settings ?? []));
    expect(keys.filter((k) => !named.has(k))).toEqual([]);
    expect([...named].filter((k) => !keys.includes(k))).toEqual([]);
  });
  it('has a place entry for every area in the catalog', () => {
    const areas = new Set(list.entries.filter((e) => e.kind === 'place').map((e) => e.area));
    expect(Object.keys(CATALOG.areas).filter((a) => !areas.has(a))).toEqual([]);
    expect([...areas].filter((a) => a !== 'den' && !Object.hasOwn(CATALOG.areas, a))).toEqual([]);
  });
  it('detects switches by the three ways src/ reads the address bar (the scanner itself)', async () => {
    const { urlSwitchesIn } = await import('../scripts/editionslib.mjs');
    const s = urlSwitchesIn("/[?&]aa=1/.test(x); new URLSearchParams(location.search).get('bb'); const q = new URLSearchParams(s); q.has('cc'); settings.get('dd')");
    expect([...s].sort()).toEqual(['aa', 'bb', 'cc']);
  });
});
