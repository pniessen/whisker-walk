// The Postcard Album (?postcards=1): a passport stamp opens into a postcard. Off, the passport is what it always was.
import { describe, it, expect, afterEach } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { CATALOG } from '../src/progression.js';
import { placeName } from '../src/edition.js';
import { escapeHtml } from '../src/escapehtml.js';
import { ICON, STREET_ICON } from '../src/ui/territorymap.js';
import { renderPassportHtml } from '../src/passport.js';
import * as cards from '../src/postcards.js';
import { POSTCARD_ROWS, POSTCARD_LINES } from '../src/postcardwords.js';
import { postcardsOn, setPostcards } from '../src/postcardsflag.js';
import { phrase } from '../src/clanphrases.js';
import { withOffWords } from './helpers/offwords.js';

const kitFor = (state) => ({ icons: { ...ICON, ...STREET_ICON }, name: (id) => placeName(id, state.edition, CATALOG), esc: escapeHtml });
const off = (state) => renderPassportHtml(state, kitFor(state));
const on = (state) => renderPassportHtml(state, { ...kitFor(state), cards });
// Every place the game shows the passport for (regions.js is the game's own list; flags that are default-off are not in it).
const REGIONS = await (async () => {
  const was = globalThis.location;
  globalThis.location = { search: '' };
  try { return (await import('../src/regions.js?postcards')).REGIONS; } finally { globalThis.location = was; }
})();
const ids = REGIONS.flatMap((r) => r.members);
const wordsOf = (s) => s.trim().split(/\s+/).length;

afterEach(() => setPostcards(null));

describe('the switch', () => {
  it('is off by default and on only with ?postcards=1', () => {
    expect(postcardsOn()).toBe(false);
    const was = globalThis.location;
    try {
      for (const [search, want] of [['?postcards=1', true], ['?postcards=0', false], ['?postcards', false], ['', false]]) {
        globalThis.location = { search };
        expect(postcardsOn(), search).toBe(want);
      }
    } finally { globalThis.location = was; }
  });
  it('off: the passport has no card and no <details>, with or without a stamp', () => {
    const state = { edition: 'canon', walks: { park: 1, docks: 2 } };
    expect(off(state)).not.toMatch(/details|postcard/);
    expect(off({ edition: 'canon', walks: {} })).not.toMatch(/details|postcard/);
    expect(renderPassportHtml(state, { ...kitFor(state), cards: null })).toBe(off(state));
    expect(off(state)).toContain('<div class="journal-card spotted passport-stamp">');
  });
  it('the walk-end line says "stamp and postcard" only with the switch on', () => {
    expect(phrase('passport.stamp', 'X')).toBe('A new stamp: X');
    expect(phrase('passport.stampcard', 'X')).toBe('A new stamp and postcard: X');
  });
});

describe('the card', () => {
  it('each walked place opens into a <details> card with its picture and look note; unwalked places make none', () => {
    const state = { edition: 'canon', walks: { park: 1, farm: 0, docks: 5 } };
    const html = on(state);
    expect(html.match(/<details /g)).toHaveLength(2);
    expect(html.match(/<summary>/g)).toHaveLength(2);
    expect(html).toContain('/places/thumb/park.webp');
    expect(html).toContain('/places/thumb/docks.webp');
    expect(html).not.toContain('/places/thumb/farm.webp');
    expect(html).toContain(escapeHtml(POSTCARD_ROWS.park.look));
    expect(html).not.toMatch(/\bon[a-z]+=/i);
  });
  it('hostile walks make no card', () => {
    const walks = { __proto__: { park: 9 }, park: -1, farm: NaN, docks: '3', woods: Infinity, moon: [1], reef: { valueOf: () => 4 }, 'x"><img src=x onerror=alert(1)>': 4, constructor: 7 };
    const html = on({ edition: 'canon', walks });
    expect(html).not.toContain('<details');
    expect(html).not.toContain('<img');
    expect(html).toContain('passport-empty');
    expect(on({ edition: 'canon', walks: 'park' })).not.toContain('<details');
    expect(on({ edition: 'canon' })).not.toContain('<details');
    expect(on(null)).not.toContain('<details');
  });
  it('everything that is text is escaped, including a long hostile name', () => {
    const evil = '<img src=x onerror=alert(1)>' + 'W'.repeat(120);
    const html = cards.postcardStampHtml('park', { icon: '<b>', name: evil, esc: escapeHtml });
    expect(html).not.toContain('<img src=x');
    expect(html).not.toContain('<b><');
    expect(html).toContain('&lt;b&gt;');
    expect(html).toContain('&lt;img');
  });
  it('an id that is not a place has no row, and a place without a fact shows only its look note', () => {
    for (const bad of ['__proto__', 'constructor', 'toString', '', null, undefined, 3]) expect(cards.postcardRow(bad)).toBeNull();
    const html = cards.postcardStampHtml('not-a-place', { icon: 'x', name: 'Nowhere', esc: escapeHtml });
    expect(html).not.toContain(phrase('postcard.fact'));
    expect(html).not.toContain('postcard-look');
  });
  it('the empty state shows the blank dotted postcard; with a stamp it is gone', () => {
    expect(on({ edition: 'canon', walks: {} })).toContain('postcard-blank');
    expect(on({ edition: 'canon', walks: { park: 1 } })).not.toContain('postcard-blank');
    expect(off({ edition: 'canon', walks: {} })).not.toContain('postcard-blank');
  });
  it('writes nothing: the page reads state and leaves it as it was', () => {
    const state = { edition: 'canon', walks: { park: 1, docks: 2 } };
    const before = JSON.stringify(state);
    on(state);
    expect(JSON.stringify(state)).toBe(before);
    expect(readFileSync(new URL('../src/postcards.js', import.meta.url), 'utf8')).not.toMatch(/localStorage|setItem|sessionStorage|indexedDB/);
  });
});

describe('the words', () => {
  it('every place the passport can show has a look note, and nothing else has a row', () => {
    expect(ids.length).toBeGreaterThan(50);
    expect(ids.filter((id) => !cards.postcardRow(id))).toEqual([]);
    expect(Object.keys(POSTCARD_ROWS).filter((id) => !ids.includes(id))).toEqual([]);
  });
  it('each look note is short, plain and one sentence; no quiz, no count', () => {
    for (const [id, row] of Object.entries(POSTCARD_ROWS)) {
      expect(wordsOf(row.look), id).toBeLessThanOrEqual(14);
      expect(row.look, id).toMatch(/^Look for [^.?!]+\.$/);
      expect(row.look, id).not.toMatch(/\d|\?|how many|find all/i);
      if (row.fact !== undefined) expect(typeof row.fact, id).toBe('string');
    }
  });
  it('the facts are exactly the owner-approved table in docs/postcard-facts.md, word for word', () => {
    const md = readFileSync(new URL('../docs/postcard-facts.md', import.meta.url), 'utf8');
    const table = new Map(md.split('\n').filter((l) => /^\| [a-z]+ \|/.test(l) && !l.startsWith('| Place')).map((l) => {
      const c = l.split('|').map((x) => x.trim());
      return [c[1], c[2]];
    }));
    expect(table.size).toBe(59);
    for (const [id, fact] of table) if (POSTCARD_ROWS[id]) expect(POSTCARD_ROWS[id].fact, id).toBe(fact);
    // no draft or placeholder: a row whose place has no approved line shows no fact
    for (const [id, row] of Object.entries(POSTCARD_ROWS)) if (!table.has(id)) expect(row.fact, id).toBeUndefined();
    expect(Object.values(POSTCARD_ROWS).filter((r) => r.fact).length).toBe(Object.keys(POSTCARD_ROWS).filter((id) => table.has(id)).length);
  });
  it('a place with an approved fact shows it on the open card', () => {
    const html = cards.postcardStampHtml('docks', { icon: 'x', name: 'Docks', esc: escapeHtml });
    expect(html).toContain(escapeHtml(POSTCARD_ROWS.docks.fact));
    expect(html).toContain(phrase('postcard.fact'));
  });
  it('the labels are the same in both word sets', () => {
    const canon = Object.keys(POSTCARD_LINES).map((k) => phrase(k));
    const other = withOffWords(() => Object.keys(POSTCARD_LINES).map((k) => phrase(k)));
    expect(other).toEqual(canon);
  });
  it('every place has a baked picture, except the ones the card knows about (those get the plain card)', () => {
    const missing = ids.filter((id) => !existsSync(new URL(`../public/places/thumb/${id}.webp`, import.meta.url)));
    expect([...cards.NO_THUMB].sort()).toEqual(missing.sort());
    for (const id of cards.NO_THUMB) expect(cards.postcardStampHtml(id, { icon: 'x', name: 'N', esc: escapeHtml })).not.toContain('<img');
  });
});

describe('a secret place', () => {
  it('shows nothing before she has been there: the card exists only through a stamp', () => {
    // Every id in the passport comes from REGIONS, and a stamp needs walks >= 1: with none walked, no id of any place appears.
    const html = on({ edition: 'canon', walks: {} });
    for (const id of ids) expect(html, id).not.toContain(`/places/thumb/${id}.webp`);
    expect(html).not.toContain('<details');
  });
});
