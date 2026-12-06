import { describe, it, expect } from 'vitest';
import { readdirSync } from 'node:fs';
import { readSource } from './helpers/readsrc.js';
import { loadPageHints } from '../src/journal.js';
import { MOON_HINTS } from '../src/moonpages.js';
import { REEF_HINTS } from '../src/reefpages.js';
import { CRYSTAL_HINTS, WING_LIVE } from '../src/crystalpages.js';
import { setCrystalDeep } from '../src/crystalflag.js';
import { GREENHOUSE_HINTS } from '../src/greenhousepages.js';

// The Moon, the Reef, the Crystal Cave and the Greenhouse keep their journal hints in lazy word files, which the
// home screen no longer gets by downloading the whole place (test/bootprefetch.test.js). Opening the Journal
// loads the words alone (src/journalhints.js).
const TABLES = { MOON_HINTS, REEF_HINTS, CRYSTAL_HINTS, GREENHOUSE_HINTS };

describe("the Journal's hints for places that are not loaded", () => {
  it("are empty (and the Echo Deep's pages hidden) until the Journal asks, then there, and it is told once", async () => {
    for (const [name, t] of Object.entries(TABLES)) expect(Object.keys(t), name).toEqual([]);
    setCrystalDeep(true); // as in a browser
    for (const w of ['wall', 'prism', 'deep', 'tink']) expect(WING_LIVE[w], w).toBeFalsy();
    let told = 0;
    await loadPageHints(() => { told++; });
    expect(told).toBe(1);
    for (const [name, t] of Object.entries(TABLES)) expect(Object.keys(t).length, name).toBeGreaterThan(0);
    for (const w of ['wall', 'prism', 'deep', 'tink']) expect(WING_LIVE[w], `${w}: the Echo Deep's pages show in the home Journal`).toBe(true);
    await loadPageHints(() => { told++; }); // already here: no second redraw
    expect(told).toBe(1);
  });

  it('journalhints.js names every word file that fills one of those tables', () => {
    const listed = readSource('src/journalhints.js');
    const filling = readdirSync(new URL('../src/world', import.meta.url))
      .filter((f) => f.endsWith('.js') && new RegExp(`Object\\.assign\\((${Object.keys(TABLES).join('|')})\\b`).test(readSource(`src/world/${f}`)));
    expect(filling.length).toBeGreaterThan(5);
    for (const f of filling) expect(listed, f).toContain(`'./world/${f}'`);
  });

  it('the home screen asks when it draws the Journal', () => {
    expect(readSource('src/ui/homebase.js')).toMatch(/case 'journal': \{\s*const k = sheets\.kit; if \(!k\) return lateSheetHtml\([^\n]*\); const gold = goldForEdition\(\); k\.loadPageHints\(/);
  });
});
