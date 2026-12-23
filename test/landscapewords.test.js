// Landscape map, slice 5 (?landscape=1): the region names in both word sets and the "All places" list grouped by region.
import { describe, it, expect, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { regionName, REGION_LINES } from '../src/landscapewords.js';
import { REGION_IDS, PLACES, SECRET_IDS } from '../src/mapregions.js';
import { setLandscape } from '../src/landscapeflag.js';
import { listHtml, useGroupedList } from '../src/worldwalk/views.js';
import { groupedListHtml } from '../src/worldwalk/regionlist.js';
useGroupedList(groupedListHtml);
import { tourSeam } from '../src/tourflag.js';
import { tourWords } from '../src/tour/words.js';
import { inEachWordSet } from '../src/wordset.js';
import { PLACE_WORDS } from '../src/clanwords.js';

const stop = (id, o = {}) => ({ id, name: `Name ${id}`, open: true, selected: false, line: '', mapLine: '', next: false, ...o });
const model = (...stops) => ({ stops });
const sample = () => model(stop('park', { selected: true }), stop('farm'), stop('docks', { open: false }), stop('zzznew'));
const ids = (html) => [...html.matchAll(/data-(?:dr-place|wwm-show)="([^"]+)"/g)].map((m) => m[1]);

afterEach(() => { setLandscape(false); tourSeam.open = null; });

describe('region names', () => {
  it('every region has a short, plain, distinct name in each word set', () => {
    inEachWordSet(() => {
      const names = [...REGION_IDS, 'other'].map(regionName);
      for (const n of names) { expect(n.length).toBeGreaterThan(0); expect(n.length).toBeLessThanOrEqual(24); }
      expect(new Set(names).size).toBe(names.length);
      const borrowed = ['clan', ...Object.values(PLACE_WORDS ?? {})].map((w) => String(w).toLowerCase());
      for (const n of names) for (const w of borrowed) expect(n.toLowerCase()).not.toContain(w);
    });
  });
  it('an unknown id gives an empty name', () => { expect(regionName('nowhere')).toBe(''); });
  it('has one line for each region and the catch-all', () => {
    for (const id of [...REGION_IDS, 'other']) expect(REGION_LINES[`region.name.${id}`]).toBeTruthy();
  });
});

describe('the list with the switch off', () => {
  it('is the flat list: no section, no heading', () => {
    const html = listHtml(sample());
    expect(html).not.toContain('<section');
    expect(html).not.toContain('<h4');
    expect(html.match(/<ul>/g)).toHaveLength(1);
    expect(ids(html)).toEqual(['park', 'farm', 'docks', 'zzznew']);
  });
});

describe('the list with ?landscape=1', () => {
  it('does not borrow the map label class, which is absolutely positioned and blanked the panel', () => {
    setLandscape(true);
    const html = groupedListHtml(sample());
    expect(html).not.toMatch(/class="wwm-region"/);
    expect(html).toContain('class="wwm-reglist"');
  });
  it('groups by region in map order, every stop once, strays under "More places"', () => {
    setLandscape(true);
    const html = listHtml(sample());
    expect(html).toContain('<section');
    expect([...ids(html)].sort()).toEqual(['docks', 'farm', 'park', 'zzznew']);
    const heads = [...html.matchAll(/<h4 id="wwm-region-(\w+)">/g)].map((m) => m[1]);
    const want = [...REGION_IDS, 'other'].filter((r) => heads.includes(r));
    expect(heads).toEqual(want);
    expect(heads.at(-1)).toBe('other');
    expect(html.indexOf('Name zzznew')).toBeGreaterThan(html.indexOf('wwm-region-other'));
  });
  it('has no empty section, unique heading ids, and each section labelled by its heading', () => {
    setLandscape(true);
    const html = groupedListHtml(sample());
    const secs = html.split('<section').slice(1);
    for (const s of secs) {
      expect(s).toMatch(/<li>/);
      const id = /aria-labelledby="([^"]+)"/.exec(s)[1];
      expect(s).toContain(`<h4 id="${id}">`);
    }
    const hid = [...html.matchAll(/<h4 id="([^"]+)"/g)].map((m) => m[1]);
    expect(new Set(hid).size).toBe(hid.length);
  });
  it('rows are buttons in ul > li (keyboard, pad and reader friendly)', () => {
    const html = groupedListHtml(sample());
    expect(html.match(/<li><button type="button"/g)).toHaveLength(4);
    expect(html.match(/<li>/g)).toHaveLength(4);
  });
  it('list-first puts the place she stands at, and its region, first', () => {
    const m = model(stop('farm'), stop('park', { selected: true }));
    const regionHere = PLACES.park[0];
    const html = groupedListHtml(m, { first: true });
    expect(html.indexOf('wwm-lastplace')).toBeGreaterThan(-1);
    expect(html.indexOf(`wwm-region-${regionHere}"`)).toBeLessThan(html.indexOf('wwm-region-farm"') === -1 ? Infinity : html.indexOf('wwm-region-farm"') + (PLACES.farm[0] === regionHere ? Infinity : 0));
    const rows = ids(html.slice(html.indexOf('<section')));
    expect(rows[0]).toBe('park');
  });
  it('shows a shut place as shut, never as an open door', () => {
    const html = groupedListHtml(model(stop('docks', { open: false })));
    expect(html).toContain('data-wwm-show="docks"');
    expect(html).not.toContain('data-dr-place');
  });
  it('escapes names', () => {
    expect(groupedListHtml(model(stop('park', { name: '<b>x</b>' })))).not.toContain('<b>x');
  });
});

describe('the World Tour group', () => {
  it('is absent until the balloon door is installed', () => {
    expect(groupedListHtml(sample())).not.toContain('data-wwm-tour');
  });
  it('lists the tour stops with their words, in both word sets, once the door is there', () => {
    tourSeam.open = () => {};
    inEachWordSet(() => {
      const html = groupedListHtml(sample());
      expect(html).toContain('data-wwm-tour="terraces"');
      expect(html).not.toContain('data-wwm-tour="practice"');
      expect(html).toContain(tourWords().atlas);
      expect(html).toContain(tourWords().names.terraces);
    });
  });
  it('never lists a secret place on its own', () => {
    const html = groupedListHtml(sample());
    for (const id of SECRET_IDS) expect(html).not.toContain(`="${id}"`);
  });
});

describe('start-up', () => {
  const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
  it('the lazy files do not pull the grass or the plant builders', () => {
    for (const f of ['../src/landscapewords.js', '../src/worldwalk/regionlist.js', '../src/worldwalk/listrow.js']) {
      expect(read(f)).not.toMatch(/render\/grass\.js|world\/natureplant\.js/);
    }
  });
  it('nothing outside the walkable map imports the grouped list', () => {
    const entry = read('../src/main.js');
    expect(entry).not.toMatch(/landscapewords|regionlist/);
  });
});
