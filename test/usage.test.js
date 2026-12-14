import { describe, test, expect, vi } from 'vitest';
import { USAGE_IDS, UNCOUNTED_SHEETS, USAGE_NAME, USAGE_MAX, sanitizeUsage, bumpUsage, mergeUsage, usageRows, usageHtml } from '../src/usage.js';
import { HOME_SHEETS } from '../src/ui/dressingroom.js';
import { createProgression } from '../src/progression.js';
import { withOffWords } from './helpers/offwords.js';
import { memoryStorage } from './helpers/storage.js';

const SAVE = 'whisker-walk-save';
const fakeStorage = (initial) => memoryStorage(initial, { expose: 'map' });

describe('usage counts: the pure helpers', () => {
  test('every home sheet is counted, plus Dress up and the builder, each with a name', () => {
    expect([...USAGE_IDS].sort()).toEqual([...HOME_SHEETS.filter((id) => !UNCOUNTED_SHEETS.includes(id)), 'dressup', 'builder'].sort());
    expect(UNCOUNTED_SHEETS).toEqual(['mycats']); // a new count would be a new key in the save (the My cats page, 2026-12-08)
    for (const id of USAGE_IDS) expect(USAGE_NAME[id]).toMatch(/\S/);
    expect(USAGE_NAME.code).toBe('Gift code'); // the id stays 'code'
  });
  test('the colony row is called what the Menu door says, read when asked', () => {
    expect(USAGE_NAME.colony).toBe('My clan');
    withOffWords(() => expect(USAGE_NAME.colony).toBe('Strays I feed'));
    expect(USAGE_NAME.colony).toBe('My clan');
  });
  test('a bump adds one and stamps the visit; an unknown id changes nothing', () => {
    const a = bumpUsage({}, 'journal', 7);
    expect(a).toEqual({ journal: { n: 1, last: 7 } });
    expect(bumpUsage(a, 'journal', 9)).toEqual({ journal: { n: 2, last: 9 } });
    expect(bumpUsage(a, 'nonsense', 9)).toBe(a);
    expect(bumpUsage(a, '__proto__', 9)).toBe(a);
    expect(bumpUsage({ album: { n: USAGE_MAX, last: 1 } }, 'album', 2).album.n).toBe(USAGE_MAX);
  });
  test('outside data is cleaned: known ids, whole bounded numbers, no empty entries', () => {
    expect(sanitizeUsage(null)).toEqual({});
    expect(sanitizeUsage([1, 2])).toEqual({});
    expect(sanitizeUsage({
      journal: { n: 3.9, last: 12 }, album: { n: 0, last: 4 }, skills: { n: -2 }, colony: 'x',
      menu: { n: 1e15, last: NaN }, hack: { n: 5, last: 5 }, sync: { n: '4', last: 1 },
    })).toEqual({ journal: { n: 3, last: 12 }, menu: { n: USAGE_MAX, last: 0 } });
    expect(Object.keys(sanitizeUsage(JSON.parse('{"__proto__":{"n":4,"last":1}}')))).toEqual([]);
  });
  test('merging keeps the larger count and the later visit for each id', () => {
    expect(mergeUsage({ journal: { n: 2, last: 9 }, album: { n: 1, last: 1 } }, { journal: { n: 5, last: 3 }, skills: { n: 1, last: 2 } }))
      .toEqual({ journal: { n: 5, last: 9 }, album: { n: 1, last: 1 }, skills: { n: 1, last: 2 } });
  });
  test('rows: every id, most used first, never-opened ones last in list order', () => {
    const rows = usageRows({ album: { n: 2, last: 5 }, colony: { n: 9, last: 6 } });
    expect(rows).toHaveLength(USAGE_IDS.length);
    expect(rows.slice(0, 3).map((r) => r.id)).toEqual(['colony', 'album', 'menu']);
    expect(rows[2]).toEqual({ id: 'menu', name: 'Menu', n: 0, last: 0 });
  });
  test('the readout names every screen, shows counts and says never for the unused', () => {
    const html = usageHtml({ journal: { n: 4, last: 11 } }, { visits: 12, walks: 30 });
    expect(html).toContain('<summary>What gets used</summary>');
    expect(html).toContain('12 visits and 30 finished walks so far');
    expect(html).toContain('<tr><th scope="row">Journal</th><td>4</td><td>visit 11</td></tr>');
    expect(html).toContain('<tr class="never"><th scope="row">Album</th><td>0</td><td>never</td></tr>');
    expect(usageHtml({}, { visits: 1, walks: 1 })).toContain('1 visit and 1 finished walk so far');
    expect(usageHtml(undefined)).toContain('0 visits and 0 finished walks');
  });
});

describe('usage counts in the save', () => {
  test('a new save has none; noteUse counts, stamps the visit and is saved', () => {
    const storage = fakeStorage();
    const p = createProgression(storage);
    expect(p.state.usage).toEqual({});
    p.recordVisit();
    expect(p.noteUse('journal')).toBe(true);
    expect(p.noteUse('journal')).toBe(true);
    expect(p.noteUse('walk')).toBe(false);
    expect(p.state.usage).toEqual({ journal: { n: 2, last: 1 } });
    expect(createProgression(storage).state.usage).toEqual({ journal: { n: 2, last: 1 } });
  });
  test('a save from before usage counts loads with none', () => {
    const p = createProgression(fakeStorage({ [SAVE]: JSON.stringify({ version: 4, points: 5 }) }));
    expect(p.state.usage).toEqual({});
  });
  test('loading a cloud save never lowers a count', () => {
    const p = createProgression(fakeStorage());
    p.noteUse('album'); p.noteUse('album'); p.noteUse('skills');
    const cloud = { ...structuredClone(p.state), usage: { album: { n: 1, last: 0 }, journal: { n: 6, last: 3 } } };
    p.replaceFromPayload(cloud);
    expect(p.state.usage).toEqual({ album: { n: 2, last: 0 }, journal: { n: 6, last: 3 }, skills: { n: 1, last: 0 } });
    const old = structuredClone(p.state); delete old.usage;
    p.replaceFromPayload(old);
    expect(p.state.usage.journal.n).toBe(6);
  });
});

describe('privacy wording matches what is uploaded', () => {
  test('the readout says the counts go to the cloud only with Cloud save', () => {
    const html = usageHtml({}, { visits: 1, walks: 1 });
    expect(html).toContain('not sent anywhere unless you use Cloud save');
    expect(html).not.toContain('Nothing is sent anywhere');
  });
  test('PRIVACY.md says the counts travel with the cloud save', async () => {
    const { readFileSync } = await import('node:fs');
    const md = readFileSync(new URL('../docs/PRIVACY.md', import.meta.url), 'utf8');
    expect(md).not.toContain('The count stays on the device.');
    expect(md).toContain('the counts go with it');
    expect(md).toContain('how often each screen was opened');
  });
});

describe('the readout escapes row names', () => {
  test('a name with markup in it comes out as text', async () => {
    // USAGE_NAME is frozen: the one name read when asked (the colony row) stands in for all of them
    vi.resetModules();
    vi.doMock('../src/clanphrases.js', () => ({ phrase: () => '<b>&"' }));
    try {
      const fresh = await import('../src/usage.js');
      const html = fresh.usageHtml({});
      expect(html).toContain('<th scope="row">&lt;b&gt;&amp;&quot;</th>');
      expect(html).not.toContain('<b>');
    } finally {
      vi.doUnmock('../src/clanphrases.js');
      vi.resetModules();
    }
  });
});
