// One banned-word scan over every src/**/*words.js table (engineering review
// B7, 2026-11-27). Each module's exported tables are read in BOTH word sets
// (the family's 'on' and the everyday 'off', through the word-table seam);
// under 'off' every string runs through the banned-word list of
// offwords.test.js (test/helpers/offwords.js). The family's set is SUPPOSED to
// use those words, so it is only loaded and walked, not scanned.
// A failure names the file and key. Hits already known are listed in
// KNOWN_HITS below for the owner to decide; remove an entry when it is fixed.
// clanwords.js and offclanwords.js are the sets themselves (offwords.test.js
// scans the second one).
import { describe, it, expect } from 'vitest';
import { globSync } from 'node:fs';
import { bannedLeaks, withOffWords } from './helpers/offwords.js';
import { seriesMode } from '../src/wordset.js';
import { rowsIt } from './helpers/table.js';
import { LINES } from '../src/ui/freshcatwords.js';
import { phrase, addPhrases } from '../src/clanphrases.js';
import { readSource, readHome } from './helpers/readsrc.js';

const SETS_THEMSELVES = new Set(['src/clanwords.js', 'src/offclanwords.js']);
const FILES = globSync('src/**/*words.js').map((f) => f.split('\\').join('/')).filter((f) => !SETS_THEMSELVES.has(f)).sort();
const LOADERS = import.meta.glob('../src/**/*words.js');
const load = (file) => LOADERS[`../${file}`]();

// KNOWN_HITS: "file :: key" -> owner decides. Filled in from the first run.
// First run, 2026-11-27: the family's "camp" lines of tutorialwords.js WORDS. The
// everyday set overrides them through line() (offwords.test.js covers that),
// so the raw table is the only place the word stays; the owner decides.
const KNOWN_HITS = new Set([
  'src/tutorialwords.js :: WORDS.home.camp.touch',
  'src/tutorialwords.js :: WORDS.home.camp.keys',
  'src/tutorialwords.js :: WORDS.camp.follow.touch',
  'src/tutorialwords.js :: WORDS.camp.follow.keys',
  'src/tutorialwords.js :: WORDS.camp.here.touch',
  'src/tutorialwords.js :: WORDS.camp.here.keys',
  'src/tutorialwords.js :: WORDS.camp.trail.touch',
  'src/tutorialwords.js :: WORDS.camp.trail.keys',
  'src/tutorialwords.js :: WORDS.camp.pill.touch',
  'src/tutorialwords.js :: WORDS.camp.pill.keys',
]);

const scan = (mod) => {
  const out = [];
  for (const [name, table] of Object.entries(mod)) {
    if (table == null || typeof table === 'function') continue; // helper functions, not tables
    for (const leak of bannedLeaks({ [name]: table })) out.push(leak);
  }
  return out;
};
const idOf = (file, leak) => `${file} :: ${leak.split(':  ')[0].split(': "')[0]}`;

describe('every *words.js table, in both word sets', () => {
  it('finds the word files', () => {
    expect(FILES.length).toBeGreaterThan(30);
  });

  rowsIt('every table loads in the family set and shows no banned word in the everyday set', FILES, async (file) => {
    const mod = await load(file);
    expect(seriesMode()).toBe('on');
    scan(mod); // the family's set: must at least walk without throwing
    const hits = withOffWords(() => scan(mod)).filter((l) => !KNOWN_HITS.has(idOf(file, l)));
    expect(hits.map((l) => `${file} :: ${l}`)).toEqual([]);
  });

  it('every known hit still hits (an entry that no longer does should be removed)', async () => {
    const live = new Set();
    for (const file of FILES) {
      const mod = await load(file);
      for (const l of withOffWords(() => scan(mod))) live.add(idOf(file, l));
    }
    expect([...KNOWN_HITS].filter((k) => !live.has(k))).toEqual([]);
  });
});

// ---- Folded from test/freshcat.words.test.js (test diet step 5, docs/test-diet.md), whole. ----
{
// The words of Start a fresh cat: every line is used, short enough to read one at a time, the same in both word sets,
// and says nothing that belongs to the series. The two Settings buttons are plain words in the start-up door.

addPhrases(LINES);
const chunk = readSource('src/ui/freshcat.js');
const home = readHome();
const say = () => Object.fromEntries(Object.keys(LINES).map((id) => [id, phrase(id, 'A', 'B')]));

describe('Start a fresh cat: the words', () => {
  it('every line is read by the chunk, and every fresh.* id the chunk reads is a line', () => {
    const used = new Set([...chunk.matchAll(/'(fresh\.[A-Za-z.]+)'/g)].map((m) => m[1]));
    expect([...used].filter((id) => !Object.hasOwn(LINES, id))).toEqual([]);
    expect(Object.keys(LINES).filter((id) => !used.has(id))).toEqual([]);
  });
  it('each line is plain, at most 90 characters, with no placeholder left in it', () => {
    for (const [id, text] of Object.entries(say())) {
      expect(typeof text, id).toBe('string');
      expect(text.length, id).toBeGreaterThan(0);
      expect(text.length, id).toBeLessThanOrEqual(90);
      expect(text, id).not.toMatch(/undefined|null|NaN|\[object|\{/);
    }
  });
  it('is the same in the everyday set, and never says a series word', () => {
    const on = say();
    withOffWords(() => {
      const off = say();
      expect(off).toEqual(on);
      expect(bannedLeaks(off)).toEqual([]);
    });
  });
  it('tells the truth about the copy: a cat only here is kept in a copy, and a cloud cat is never deleted', () => {
    expect(phrase('fresh.local.only')).toBe('This cat is only on this device.');
    expect(phrase('fresh.local.gone')).toMatch(/copy/);
    expect(phrase('fresh.local.gone')).toMatch(/gone for good/);
    expect(phrase('fresh.cloud.kept')).toMatch(/Nothing in the cloud is deleted/);
    expect(phrase('fresh.cloud.back')).toMatch(/Load cat/);
    expect(phrase('fresh.local.save')).toMatch(/Save this cat first/);
    expect(phrase('fresh.save')).toBe('Save this cat first');
  });
  it('the Settings door uses the owner\'s own words for the two buttons', () => {
    expect(home).toContain('>Start a fresh cat</button>');
    expect(home).toContain("'Bring back my old cat'");
    expect(home).toContain("'Switch back to the other cat'");
  });
  it('the chunk never says the old cat is gone without saying a copy is kept', () => {
    for (const id of ['fresh.what', 'fresh.local.only']) expect(phrase(id)).not.toMatch(/gone/);
  });
});
}
